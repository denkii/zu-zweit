// Called by the database when one of the two did something the other should hear about.
// Whoever calls needs the password kept in zz.config; the kind "setup" only makes the sender key.
import { createClient } from 'npm:@supabase/supabase-js@2.120.1'
import { newVapid, push } from './push.ts'
import { type Lang, message } from './texts.ts'

const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method !== 'POST') return reply(405, { error: 'method' })
  const secret = req.headers.get('x-zz') ?? ''
  if (!/^[0-9a-f]{64}$/.test(secret)) return reply(403, { error: 'forbidden' })
  const { to, kind } = await req.json().catch(() => ({}))
  if (typeof to !== 'string' || typeof kind !== 'string') return reply(400, { error: 'input' })
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const { data: job, error } = await db.rpc('zz_push_job', { p_secret: secret, p_to: to })
  if (error) { console.error('zz_push_job', error); return reply(500, { error: 'failed' }) }
  if (!job) return reply(403, { error: 'forbidden' })
  let vapid = job.vapid
  if (!vapid) {
    const made = await db.rpc('zz_push_vapid', { p_secret: secret, p_vapid: await newVapid() })
    if (made.error) { console.error('zz_push_vapid', made.error); return reply(500, { error: 'failed' }) }
    vapid = made.data
  }
  const text = message(kind, job.lang as Lang, job.name)
  if (!text) return reply(200, { sent: 0 })
  const site = Deno.env.get('SUPABASE_URL')!
  const results = await Promise.all(job.devices.map((d: { endpoint: string; p256dh: string; auth: string }) => push(d, text, vapid, site, kind)))
  for (const [i, r] of results.entries()) if (r === 'gone') await db.rpc('zz_push_gone', { p_secret: secret, p_endpoint: job.devices[i].endpoint })
  return reply(200, { sent: results.filter((r) => r === 'sent').length })
})

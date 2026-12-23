// Sends one email from the admin area. The database decides who may do that and to which address it goes;
// the caller can only say "to me" or "to the other one".
import { createClient } from 'npm:@supabase/supabase-js@2.120.1'
import { card, MAX } from './card.js'
import { mailReady, send } from './send.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const reply = (status: number, code: string) => new Response(JSON.stringify({ code }), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply(405, 'method')
  const { toMe, subject, text, button } = (await req.json().catch(() => null)) ?? {}
  if (typeof toMe !== 'boolean' || typeof subject !== 'string' || typeof text !== 'string' || !text.trim() || text.length > MAX) return reply(400, 'input')
  const url = Deno.env.get('SUPABASE_URL')!, off = { auth: { persistSession: false } }
  const caller = createClient(url, req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY')!, { ...off, global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
  if (!mailReady()) return reply(503, 'not_configured')
  const { data: id, error } = await caller.rpc('zz_mail', { p_to_me: toMe, p_subject: subject })
  if (error) return reply(error.code === '42501' ? 403 : error.code === 'ZZ003' ? 429 : 400, error.code)
  const db = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, off)
  const { data: job, error: failed } = await db.rpc('zz_mail_job', { p_id: id })
  if (failed || !job) { console.error('zz_mail_job', failed); return reply(500, 'failed') }
  const ok = await send(job.email, job.subject, card({ text: text.trim(), lang: job.lang, button }), job.from)
  const done = await db.rpc('zz_mail_done', { p_id: id, p_ok: ok })
  if (done.error) console.error('zz_mail_done', done.error)
  return ok ? reply(200, 'sent') : reply(502, 'failed')
})

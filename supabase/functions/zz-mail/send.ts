// Uses Brevo when its key is set, otherwise Resend. The same settings as the other functions of this project.
const env = (k: string) => Deno.env.get(k)?.trim()
export const mailReady = () => !!(env('BREVO_API_KEY') && env('MAIL_FROM')) || !!env('RESEND_API_KEY')
export async function send(to: string, subject: string, html: string, from: string): Promise<boolean> {
  const brevo = env('BREVO_API_KEY'), address = env('MAIL_FROM'), name = from ? `${from.replace(/[<>",;\r\n]/g, '')} | Zu zweit` : 'Zu zweit'
  const [url, headers, body] = brevo && address
    ? ['https://api.brevo.com/v3/smtp/email', { 'api-key': brevo }, { sender: { name, email: address }, to: [{ email: to }], subject, htmlContent: html }]
    : ['https://api.resend.com/emails', { Authorization: `Bearer ${env('RESEND_API_KEY')}` }, { from: env('RESULT_FROM') || 'Zu zweit <onboarding@resend.dev>', to: [to], subject, html }]
  try {
    const res = await fetch(url as string, { method: 'POST', signal: AbortSignal.timeout(15000), headers: { ...(headers as Record<string, string>), 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (!res.ok) console.error('mail provider', res.status, (await res.text()).slice(0, 300))
    return res.ok
  } catch (e) { console.error('mail provider', String(e)); return false }
}

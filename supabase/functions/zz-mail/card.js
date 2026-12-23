// The look of an email. Plain JavaScript, because the admin page shows the same card as a preview.
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
export const SITE = 'https://denkii.github.io/zu-zweit/'
export const MAX = 5000
export const BUTTONS = { today: ['#/', 'App öffnen', 'Open the app'], letters: ['#/letters', 'Zu den Briefen', 'Go to the letters'] }
export function card({ text, lang, button }) {
  const [hash, de, en] = BUTTONS[button] ?? BUTTONS.today, drop = color => `<td width="64" height="64" style="width:64px;height:64px;border-radius:32px;background:${color};border:1px solid #ffffff99;font-size:0">&nbsp;</td>`
  return `<!doctype html><html lang="${lang === 'en' ? 'en' : 'de'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Zu zweit</title></head>
<body style="margin:0;background:#0c1031"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0c1031"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;border-radius:28px;overflow:hidden;background:#181d4a">
<tr><td align="center" style="padding:40px 0 34px;background:#84397f;background:linear-gradient(105deg,#1a2163 0%,#4d4f9f 46%,#c25c86 54%,#ff8f68 100%)"><table role="presentation" cellpadding="0" cellspacing="0"><tr>${drop('#2c3585')}<td width="10" style="width:10px;font-size:0">&nbsp;</td>${drop('#d9728a')}</tr></table></td></tr>
<tr><td style="padding:32px 28px 10px;color:#f3f4ff;font:18px/1.6 -apple-system,'Segoe UI',Roboto,sans-serif">${esc(text).replace(/\r?\n/g, '<br>')}</td></tr>
<tr><td style="padding:18px 28px 36px"><a href="${SITE}${hash}" style="display:inline-block;padding:14px 26px;border-radius:28px;background:#c8385a;color:#ffffff;font:600 17px/1.3 -apple-system,'Segoe UI',Roboto,sans-serif;text-decoration:none">${lang === 'en' ? en : de}</a></td></tr>
</table></td></tr></table></body></html>`
}

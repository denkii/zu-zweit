// The admin area: numbers, own questions and email. The database refuses everybody else.
import { t, lang } from '../i18n.js'
import { html, $, ask, toast, icons } from '../ui.js'
import { ago, longDay, plus } from '../day.js'
import { settle } from '../motion.js'
import { api } from '../backend.js'
import { TEMPLATES } from '../mails.js'
import { card } from '../../supabase/functions/zz-mail/card.js'

let mail = { toMe: false, subject: '', text: '', button: 'today' }, question = { text: '', day: '' }
export function admin(root, app) {
  if (!app.home.me.admin) { location.replace('#/us'); return {} }
  let data = null
  const them = () => data?.people.find(p => !p.me), target = () => mail.toMe ? data.people.find(p => p.me) : them()
  const fill = key => { const p = target(), from = data.people.find(x => x.me).name; Object.assign(mail, TEMPLATES[key][p?.lang === 'en' ? 'en' : 'de']({ to: p?.name ?? '', from, days: app.days() })) }
  const field = (name, label, control) => html`<label>${t(label)}${control}</label>`
  const show = () => {
    const rows = [['a_answers', 'answers'], ['a_photos', 'photos'], ['a_letters', 'letters'], ['a_thoughts', 'thoughts'], ['a_devices', 'devices']]
    root.innerHTML = String(html`<header class="head"><a class="round" href="#/us" aria-label="${t('a_back')}">${icons.back}</a><h1>${t('a_title')}</h1></header>
      ${!data ? html`<p class="hint">${t('loading')}</p>` : html`
      <section class="card"><h2>${t('a_mail')}</h2><form data-form="mail" novalidate>
        <fieldset><legend>${t('a_to')}</legend>${them() ? html`<label class="choice"><input type="radio" name="to" value="them" ${mail.toMe ? '' : 'checked'}><span>${them().name || t('partner')}</span></label>` : ''}<label class="choice"><input type="radio" name="to" value="me" ${mail.toMe ? 'checked' : ''}><span>${t('a_to_me')}</span></label></fieldset>
        <div class="chips" role="group" aria-label="${t('a_start')}">${Object.entries(TEMPLATES).map(([k, x]) => html`<button type="button" class="soft" data-fill="${k}">${x.name[lang]}</button>`)}</div>
        ${field('subject', 'a_subject', html`<input name="subject" maxlength="150" value="${mail.subject}" autocomplete="off">`)}
        ${field('text', 'a_text', html`<textarea name="text" rows="7" maxlength="5000">${mail.text}</textarea>`)}
        <details><summary>${t('a_preview')}</summary><iframe title="${t('a_preview')}" sandbox></iframe></details>
        <button class="main big" ${data.mails_left ? '' : 'disabled'}>${t('a_send')}</button><p class="hint">${data.mails_left ? t('a_left', { n: data.mails_left }) : t('a_enough')}</p></form></section>
      <section class="card"><h2>${t('a_ask')}</h2><form data-form="ask" novalidate>
        ${field('q', 'a_ask_text', html`<textarea name="q" rows="2" maxlength="300" placeholder="${t('a_ask_hint')}">${question.text}</textarea>`)}
        ${field('day', 'a_ask_day', html`<input type="date" name="day" min="${app.home.today}" value="${question.day || plus(app.home.today, 1)}">`)}
        <button class="main">${t('a_ask_save')}</button></form>
        ${data.asks.length ? html`<ul class="rows">${data.asks.map(a => html`<li><div><b>${a.ask}</b><small>${longDay(a.day, lang)}</small></div>${a.open ? html`<button class="round small" data-unask="${a.day}" aria-label="${t('a_ask_remove')}">${icons.close}</button>` : html`<small>${t('a_ask_done')}</small>`}</li>`)}</ul>` : ''}</section>
      <section class="card"><h2>${t('a_numbers')}</h2><table><thead><tr><td></td>${data.people.map(p => html`<th scope="col">${p.name || t(p.me ? 'you' : 'partner')}</th>`)}</tr></thead>
        <tbody>${rows.map(([label, k]) => html`<tr><th scope="row">${t(label)}</th>${data.people.map(p => html`<td>${p[k]}</td>`)}</tr>`)}</tbody></table><p class="hint">${t('a_note')}</p></section>
      <section class="card"><h2>${t('a_log')}</h2>${data.mails.length ? html`<ul class="rows">${data.mails.map(m => html`<li><div><b>${m.subject}</b><small>${t('a_to')}: ${m.to_me ? t('you') : them()?.name || t('partner')}, ${ago(m.at, lang)}</small></div><small class="${m.state === 'sent' ? '' : 'turn'}">${t(m.state === 'sent' ? 'a_state_sent' : 'a_state_failed')}</small></li>`)}</ul>` : html`<p class="hint">${t('a_log_none')}</p>`}</section>`}`)
    const more = $('details', root)
    more?.addEventListener('toggle', preview)
  }
  const preview = () => { const f = $('iframe', root); if ($('details', root)?.open) f.srcdoc = card({ text: mail.text || '…', lang: target()?.lang, button: mail.button }) }
  const load = async () => { const first = !data; data = await api.admin(); if (!them()) mail.toMe = true; if (root.isConnected) { show(); if (first) settle([...root.querySelectorAll('.card')].slice(0, 3)) } }
  root.addEventListener('input', ev => {
    const { name, value } = ev.target
    if (name === 'to') mail.toMe = value === 'me'
    if (name === 'subject' || name === 'text') mail[name] = value
    if (name === 'q') question.text = value
    if (name === 'day') question.day = value
    preview()
  })
  root.addEventListener('submit', ev => {
    ev.preventDefault()
    const f = ev.target, b = $('.main', f), empty = [...f.querySelectorAll('input:not([type=radio]), textarea')].find(x => !x.value.trim())
    if (empty) return empty.focus()
    app.attempt(async () => {
      if (f.dataset.form === 'ask') {
        try { await api.ask(f.day.value, f.q.value.trim()) } catch (e) { if (e.code === 'ZZ001') return toast(t('a_ask_late')); throw e }
        question = { text: '', day: '' }; toast(t('a_ask_saved')); app.tell(); return load()
      }
      if (!await ask(t('a_send_sure', { name: mail.toMe ? t('you') : them().name || t('partner') }), t('a_send'))) return
      b.disabled = true
      const said = await api.sendMail({ ...mail, subject: mail.subject.trim() }).finally(() => { b.disabled = false })
      toast(t(said === 'sent' ? 'a_sent' : said === 'ZZ003' ? 'a_enough' : said === 'not_configured' ? 'a_config' : said === 'offline' ? 'offline' : 'a_failed'))
      if (said === 'sent' && !mail.toMe) mail = { ...mail, subject: '', text: '' }
      await load()
    })
  })
  root.addEventListener('click', ev => app.attempt(async () => {
    const key = ev.target.closest('[data-fill]')?.dataset.fill, day = ev.target.closest('[data-unask]')?.dataset.unask
    if (key) { fill(key); $('[name=subject]', root).value = mail.subject; $('[name=text]', root).value = mail.text; preview() }
    if (day) { await api.ask(day, null); app.tell(); await load() }
  }))
  show(); app.attempt(load)
  return {}
}

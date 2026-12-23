import { t } from '../i18n.js'
import { html, $ } from '../ui.js'
import { api } from '../backend.js'
import { needsHome } from '../push.js'
import { settle } from '../motion.js'
export function login(root, enter, message = '') {
  root.innerHTML = String(html`<form class="login card"><h1>${t('in_title')}</h1><p>${t('in_text')}</p>${needsHome() ? html`<p class="tip">${t('in_home')}</p>` : ''}
      <label>${t('in_mail')}<input name="mail" type="email" autocomplete="username" required></label>
      <label>${t('in_pass')}<input name="pass" type="password" autocomplete="current-password" required></label>
      <p class="hint turn" role="alert">${message}</p><button class="main big">${t('in_go')}</button></form>`)
  settle([root.firstElementChild])
  $('form', root).addEventListener('submit', async ev => {
    ev.preventDefault()
    const f = ev.target, b = $('button', f)
    b.disabled = true
    const wrong = await api.signIn(f.mail.value.trim(), f.pass.value).catch(() => 'offline')
    b.disabled = false
    if (wrong) $('[role=alert]', f).textContent = t(wrong); else enter()
  })
}

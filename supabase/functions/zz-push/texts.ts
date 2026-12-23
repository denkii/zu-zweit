// What a phone shows. Never what somebody wrote: a locked screen is visible to everybody.
export type Lang = 'de' | 'en'
export const KINDS: Record<string, { url: string; de: string; en: string }> = {
  thought: { url: '#/', de: '{name} denkt gerade an dich.', en: '{name} is thinking of you.' },
  answer_waiting: { url: '#/', de: '{name} hat die Frage des Tages beantwortet.', en: '{name} has answered the question of the day.' },
  answer_open: { url: '#/diary', de: 'Ihr habt beide geantwortet. Schau nach, was {name} schreibt.', en: 'You have both answered. See what {name} wrote.' },
  photo_waiting: { url: '#/', de: '{name} hat das Foto des Tages geschickt.', en: '{name} has sent the photo of the day.' },
  photo_open: { url: '#/diary', de: 'Beide Fotos sind da.', en: 'Both photos are here.' },
  letter: { url: '#/letters', de: '{name} hat dir einen Brief geschrieben.', en: '{name} has written you a letter.' },
  letter_opened: { url: '#/letters', de: '{name} hat deinen Brief geöffnet.', en: '{name} has opened your letter.' },
  play: { url: '#/dates', de: '{name} hat etwas gespielt. Spiel mit!', en: '{name} has played something. Join in!' },
  date: { url: '#/dates', de: '{name} möchte ein Date mit dir. Schau nach, wann.', en: '{name} would like a date with you. See when.' },
}
export function message(kind: string, lang: Lang, name: string): Record<string, string> | null {
  const k = Object.hasOwn(KINDS, kind) ? KINDS[kind] : null
  if (!k) return null
  return { title: 'Zu zweit', body: k[lang].replace('{name}', () => name || (lang === 'de' ? 'Dein Schatz' : 'Your love')), url: k.url, kind }
}

// Starting points for an email, in the language of the person who gets it. {days} is the countdown, or null.
export const TEMPLATES = {
  thinking: { name: { de: 'Ich denk an dich', en: 'Thinking of you' },
    de: ({ to, from }) => ({ subject: 'Nur kurz: Ich denk an dich', text: `Hey ${to}\n\nIch wollte dir nur schnell sagen, dass ich gerade an dich denke.\n\n${from}`, button: 'today' }),
    en: ({ to, from }) => ({ subject: 'Just quickly: thinking of you', text: `Hey ${to}\n\nI just wanted to tell you that I am thinking of you right now.\n\n${from}`, button: 'today' }) },
  letter: { name: { de: 'Ein Brief wartet', en: 'A letter is waiting' },
    de: ({ to, from }) => ({ subject: 'Ein Brief wartet auf dich', text: `Hey ${to}\n\nIn unserer App liegt ein Brief für dich. Das Siegel ist noch ganz.\n\n${from}`, button: 'letters' }),
    en: ({ to, from }) => ({ subject: 'A letter is waiting for you', text: `Hey ${to}\n\nThere is a letter for you in our app. The seal is still unbroken.\n\n${from}`, button: 'letters' }) },
  meet: { name: { de: 'Bald sehen wir uns', en: 'We meet soon' },
    de: ({ to, from, days }) => ({ subject: days > 0 ? `Noch ${days} ${days === 1 ? 'Tag' : 'Tage'}` : 'Bald sehen wir uns', text: `Hey ${to}\n\n${days > 0 ? `Noch ${days} ${days === 1 ? 'Tag' : 'Tage'}, dann sehen wir uns.` : 'Bald sehen wir uns.'} Ich zähle mit.\n\n${from}`, button: 'today' }),
    en: ({ to, from, days }) => ({ subject: days > 0 ? `${days} ${days === 1 ? 'day' : 'days'} to go` : 'We meet soon', text: `Hey ${to}\n\n${days > 0 ? `${days} more ${days === 1 ? 'day' : 'days'} until we meet.` : 'We meet soon.'} I am counting.\n\n${from}`, button: 'today' }) },
}

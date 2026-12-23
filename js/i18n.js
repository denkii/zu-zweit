// Every visible text, in simple German and in English. {name} is the other person.
export const TEXTS = {
  de: {
    today: 'Heute', letters: 'Briefe', diary: 'Tagebuch', us: 'Wir',
    days: 'Noch {n} Tage', days_one: 'Noch {n} Tag', meet_today: 'Heute seht ihr euch!', meet_over: 'Wann seht ihr euch wieder?', meet_set: 'Datum wählen', meet_on: 'Am {date}',
    think: 'Ich denk an dich', think_sent: '{name} bekommt eine Nachricht.', think_wait: 'Gerade erst geschickt. Warte eine Minute.', thought: '{name} hat an dich gedacht, {ago}.',
    you: 'Du', partner: 'Dein Schatz', no_place: 'Kein Ort', add_place: 'Ort wählen', mood_ask: 'Wie geht es dir?', mood_none: 'Keine Stimmung',
    m_happy: 'glücklich', m_calm: 'ruhig', m_love: 'verliebt', m_tired: 'müde', m_busy: 'im Stress', m_sad: 'traurig', m_sick: 'krank', m_miss: 'voller Sehnsucht',
    question: 'Frage des Tages', answer: 'Deine Antwort', send: 'Antwort senden', change: 'Antwort ändern', other_lang: 'Auf Englisch zeigen', own_lang: 'Auf Deutsch zeigen',
    q_first: 'Du siehst die Antwort von {name}, sobald ihr beide geantwortet habt.', q_waiting: '{name} hat geantwortet. Jetzt du!', q_sent: 'Gesendet. Du siehst die Antwort von {name}, sobald sie da ist.',
    photo: 'Foto des Tages', photo_add: 'Foto wählen', photo_change: 'Anderes Foto', photo_first: 'Was siehst du gerade? Beide Fotos erscheinen zusammen.', photo_waiting: 'Von {name} ist ein Foto da. Schick deins, dann seht ihr beide.', photo_sent: 'Dein Foto ist da. Das von {name} fehlt noch.', photo_loading: 'Foto wird gesendet …', photo_bad: 'Dieses Bild lässt sich nicht öffnen. Nimm ein anderes.', photo_alt: 'Foto von {name}', photo_mine: 'Dein Foto',
    letters_new: 'Neuer Brief von {name}', letters_none: 'Noch keine Briefe. Schreib einen für einen Moment, der noch kommt.', letter_write: 'Brief schreiben', letter_when: 'Öffne, wenn …', letter_when_hint: 'du mich vermisst', letter_text: 'Dein Brief', letter_from: 'Erst ab diesem Tag (freiwillig)', letter_send: 'Brief verschliessen', letter_sent: 'Der Brief ist unterwegs.', letter_open: 'Brief öffnen', letter_early: 'Ab {date}', letter_for: 'Für dich', letter_yours: 'Von dir', letter_closed: 'Noch zu', letter_opened: 'Geöffnet {ago}', letter_delete: 'Brief löschen', letter_delete_sure: 'Diesen Brief löschen? Das lässt sich nicht rückgängig machen.', letter_ask: 'Ist der Moment da? Einmal geöffnet, bleibt der Brief offen.',
    diary_none: 'Hier sammelt sich, was ihr einander schreibt und zeigt. Die erste Frage wartet auf der Seite «Heute».', diary_more: 'Ältere Tage', diary_answer: 'Antwort schreiben',
    s_you: 'Über dich', s_name: 'Dein Name', s_lang: 'Sprache', s_place: 'Dein Ort', s_search: 'Ort suchen', s_place_note: 'Für Uhrzeit und Wetter. Der Wetterdienst Open-Meteo bekommt nur den ungefähren Ort.', s_none: 'Kein Ort gefunden.', s_meet: 'Euer nächstes Treffen', s_meet_clear: 'Datum entfernen', s_push: 'Nachrichten auf diesem Gerät', s_push_on: 'Einschalten', s_push_off: 'Ausschalten', s_push_is: 'Eingeschaltet. In den Nachrichten steht nie, was ihr geschrieben habt.', s_push_home: 'Auf dem iPhone zuerst: Teilen, dann «Zum Home-Bildschirm». Öffne die App von dort und schalte die Nachrichten ein.', s_push_no: 'Dieser Browser kann keine Nachrichten zeigen.', s_push_denied: 'Nachrichten sind blockiert. Erlaube sie in den Einstellungen deines Handys.', s_out: 'Abmelden', s_saved: 'Gespeichert',
    in_title: 'Zu zweit', in_text: 'Ein Ort nur für euch zwei.', in_mail: 'E-Mail', in_pass: 'Passwort', in_go: 'Anmelden', in_wrong: 'E-Mail oder Passwort stimmt nicht.', in_not: 'Dieses Konto gehört nicht zu diesem Paar.',
    offline: 'Keine Verbindung. Versuch es noch einmal.', retry: 'Noch einmal', cancel: 'Abbrechen', save: 'Speichern', close: 'Schliessen', loading: 'Einen Moment …', demo: 'Probe-Version: Nichts wird gespeichert.',
  },
  en: {
    today: 'Today', letters: 'Letters', diary: 'Diary', us: 'Us',
    days: '{n} days to go', days_one: '{n} day to go', meet_today: 'You meet today!', meet_over: 'When do you meet again?', meet_set: 'Choose a date', meet_on: 'On {date}',
    think: 'Thinking of you', think_sent: '{name} gets a message.', think_wait: 'You just sent one. Wait a minute.', thought: '{name} thought of you {ago}.',
    you: 'You', partner: 'Your love', no_place: 'No place', add_place: 'Choose a place', mood_ask: 'How are you?', mood_none: 'No mood',
    m_happy: 'happy', m_calm: 'calm', m_love: 'in love', m_tired: 'tired', m_busy: 'stressed', m_sad: 'sad', m_sick: 'ill', m_miss: 'longing',
    question: 'Question of the day', answer: 'Your answer', send: 'Send answer', change: 'Change answer', other_lang: 'Show in German', own_lang: 'Show in English',
    q_first: 'You see the answer from {name} once you have both answered.', q_waiting: '{name} has answered. Your turn!', q_sent: 'Sent. You see the answer from {name} as soon as it is there.',
    photo: 'Photo of the day', photo_add: 'Choose a photo', photo_change: 'Another photo', photo_first: 'What do you see right now? Both photos appear together.', photo_waiting: 'A photo from {name} is here. Send yours to see both.', photo_sent: 'Your photo is in. The one from {name} is still missing.', photo_loading: 'Sending photo …', photo_bad: 'This picture cannot be opened. Try another one.', photo_alt: 'Photo from {name}', photo_mine: 'Your photo',
    letters_new: 'New letter from {name}', letters_none: 'No letters yet. Write one for a moment that is still to come.', letter_write: 'Write a letter', letter_when: 'Open when …', letter_when_hint: 'you miss me', letter_text: 'Your letter', letter_from: 'Not before this day (optional)', letter_send: 'Seal the letter', letter_sent: 'The letter is on its way.', letter_open: 'Open letter', letter_early: 'From {date}', letter_for: 'For you', letter_yours: 'From you', letter_closed: 'Still closed', letter_opened: 'Opened {ago}', letter_delete: 'Delete letter', letter_delete_sure: 'Delete this letter? This cannot be undone.', letter_ask: 'Is this the moment? Once opened, the letter stays open.',
    diary_none: 'What you write and show each other collects here. The first question is waiting on the page “Today”.', diary_more: 'Older days', diary_answer: 'Write an answer',
    s_you: 'About you', s_name: 'Your name', s_lang: 'Language', s_place: 'Your place', s_search: 'Search for a place', s_place_note: 'For clock and weather. The weather service Open-Meteo only gets the rough place.', s_none: 'No place found.', s_meet: 'When you next meet', s_meet_clear: 'Remove date', s_push: 'Messages on this device', s_push_on: 'Turn on', s_push_off: 'Turn off', s_push_is: 'Turned on. Messages never show what you wrote.', s_push_home: 'On an iPhone first: Share, then “Add to Home Screen”. Open the app from there and turn messages on.', s_push_no: 'This browser cannot show messages.', s_push_denied: 'Messages are blocked. Allow them in the settings of your phone.', s_out: 'Sign out', s_saved: 'Saved',
    in_title: 'Zu zweit', in_text: 'A place just for you two.', in_mail: 'Email', in_pass: 'Password', in_go: 'Sign in', in_wrong: 'Email or password is wrong.', in_not: 'This account does not belong to this couple.',
    offline: 'No connection. Try again.', retry: 'Try again', cancel: 'Cancel', save: 'Save', close: 'Close', loading: 'One moment …', demo: 'Trial version: nothing is saved.',
  },
}
export let lang = globalThis.navigator?.language?.startsWith('de') ? 'de' : 'en'
export function setLang(l) { if (TEXTS[l]) lang = l; if (globalThis.document) document.documentElement.lang = lang }
export function t(key, vars = {}) {
  const text = (vars.n === 1 && TEXTS[lang][`${key}_one`]) || TEXTS[lang][key] || key
  return text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '')
}

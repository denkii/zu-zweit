// How somebody feels. The names are saved in the database (see the check on zz.members), so only ever add to them.
// Each mood has a face, a light for the glass drop, and words for both languages.
const m = (face, light, de, en) => ({ face, light, de, en })
export const GROUPS = {
  bright: { de: 'Hell', en: 'Bright', moods: {
    happy: m('😊', '#ffd166', 'glücklich', 'happy'), excited: m('🤩', '#ff9f45', 'aufgeregt', 'excited'), party: m('🥳', '#ff7ac8', 'in Feierlaune', 'ready to party'), silly: m('🤪', '#b6f05c', 'albern', 'silly'),
    proud: m('😎', '#ffb02e', 'stolz', 'proud'), moved: m('🥹', '#ffb3a7', 'gerührt', 'touched'), hopeful: m('🌱', '#7fe08a', 'voller Hoffnung', 'hopeful'), energy: m('⚡', '#ffe14d', 'voller Energie', 'full of energy') } },
  quiet: { de: 'Ruhig', en: 'Quiet', moods: {
    calm: m('😌', '#8fe3d0', 'ruhig', 'calm'), cosy: m('🧸', '#e8b07a', 'gemütlich', 'cosy'), dreamy: m('💭', '#b9a8ff', 'verträumt', 'dreamy'), tired: m('😴', '#7f8fe0', 'müde', 'tired'),
    focus: m('🎧', '#5cc8ff', 'konzentriert', 'focused'), hungry: m('🍜', '#ff9a5c', 'hungrig', 'hungry'), bored: m('🥱', '#a9b2c9', 'gelangweilt', 'bored'), travel: m('✈️', '#7fd0ff', 'unterwegs', 'on the way') } },
  heavy: { de: 'Schwer', en: 'Heavy', moods: {
    busy: m('🤯', '#ff7a59', 'im Stress', 'stressed'), sad: m('😢', '#5b8def', 'traurig', 'sad'), sick: m('🤒', '#9fcf7a', 'krank', 'sick'), worried: m('😟', '#8b9bd1', 'besorgt', 'worried'),
    angry: m('😤', '#ff5a4d', 'genervt', 'annoyed'), lonely: m('🌧️', '#6d86b8', 'einsam', 'lonely'), nervous: m('😬', '#d6c04d', 'nervös', 'nervous'), empty: m('🪫', '#8a90a6', 'Akku leer', 'battery empty') } },
  two: { de: 'Wir zwei', en: 'The two of us', moods: {
    love: m('🥰', '#ff6b8b', 'verliebt', 'in love'), miss: m('🫶', '#ff8fb0', 'voller Sehnsucht', 'missing you'), hug: m('🤗', '#ffc27a', 'brauche eine Umarmung', 'need a hug'), kiss: m('😘', '#ff5c7a', 'Kuss für dich', 'a kiss for you'),
    flirty: m('😏', '#e65cff', 'frech', 'cheeky'), call: m('📞', '#6ee08f', 'Lust zu reden', 'want to talk'), cuddle: m('🫂', '#f0a58f', 'kuschelig', 'cuddly'), us: m('💞', '#ff7aa8', 'denke an uns', 'thinking of us') } },
}
export const MOODS = Object.assign({}, ...Object.values(GROUPS).map(g => g.moods))
// What to show for a person: { face, text, note, light }, or null without a mood.
export function moodOf(p, lang) {
  if (p?.mood === 'own') return { face: p.mood_face, text: p.mood_note, note: null, light: '#ffffff' }
  const x = MOODS[p?.mood]
  return x ? { face: x.face, text: x[lang], note: p.mood_note ?? null, light: x.light } : null
}
// The first sign of what was typed, so a family emoji stays whole and a sentence does not become a face.
export const oneFace = s => { const text = s.trim(); if (!text) return ''; const first = globalThis.Intl?.Segmenter ? [...new Intl.Segmenter().segment(text)][0].segment : [...text][0]; return first.length <= 16 ? first : [...text][0] }

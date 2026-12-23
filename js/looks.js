// Everything a person may change about the look of the app. Kept in the account, so it follows to every phone.
// Whatever comes back from the server goes through clean(): unknown things fall back to the original.
const o = (de, en, more) => ({ de, en, ...more })
export const OPTIONS = {
  sky: { real: o('Echt', 'Real'), dawn: o('Morgenrot', 'Sunrise'), day: o('Blauer Tag', 'Blue day'), gold: o('Goldstunde', 'Golden hour'), dusk: o('Abendrot', 'Sunset'), night: o('Sternennacht', 'Starry night'), aurora: o('Nordlicht', 'Northern lights'), galaxy: o('Galaxie', 'Galaxy'), blossom: o('Kirschblüte', 'Cherry blossom'), lavender: o('Lavendel', 'Lavender'), ocean: o('Meer', 'Ocean'), forest: o('Wald', 'Forest'), winter: o('Winter', 'Winter'), rain: o('Regentag', 'Rainy day') },
  lamp: { warm: o('Kerze', 'Candle', { hex: '#ffd08a' }), moon: o('Mondlicht', 'Moonlight', { hex: '#e6ebff' }), rose: o('Rosa', 'Pink', { hex: '#ffb0c4' }), mint: o('Minze', 'Mint', { hex: '#a5f0cf' }), sky: o('Himmelblau', 'Sky blue', { hex: '#a8d8ff' }), lilac: o('Flieder', 'Lilac', { hex: '#d9beff' }) },
  glass: { clear: o('Klar', 'Clear'), soft: o('Weich', 'Soft'), frost: o('Milchig', 'Frosted'), solid: o('Fest', 'Solid') },
  font: { onest: o('Modern', 'Modern'), nunito: o('Rund', 'Round'), lora: o('Elegant', 'Elegant') },
  size: { s: o('Klein', 'Small'), m: o('Normal', 'Normal'), l: o('Gross', 'Large'), xl: o('Sehr gross', 'Extra large') },
  spark: { line: o('Funken', 'Sparks'), heart: o('Herzen', 'Hearts'), star: o('Sterne', 'Stars'), petal: o('Blüten', 'Petals') },
  hand: { caveat: o('Handschrift', 'Handwriting'), dancing: o('Geschwungen', 'Curved'), print: o('Druckschrift', 'Print') },
  paper: { white: o('Weiss', 'White', { hex: '#eef0fa' }), cream: o('Creme', 'Cream', { hex: '#fbf0d9' }), rose: o('Rosa', 'Pink', { hex: '#fbe3e8' }), mint: o('Minze', 'Mint', { hex: '#dff3e8' }), sky: o('Hellblau', 'Light blue', { hex: '#dcecfb' }) },
  wax: { red: o('Rot', 'Red', { hex: '#b52a4c' }), gold: o('Gold', 'Gold', { hex: '#b07a1e' }), green: o('Grün', 'Green', { hex: '#2f7a55' }), blue: o('Blau', 'Blue', { hex: '#2f5fae' }), violet: o('Violett', 'Violet', { hex: '#7440a8' }), black: o('Schwarz', 'Black', { hex: '#33364a' }) },
  sign: { heart: o('Herz', 'Heart'), star: o('Stern', 'Star'), moon: o('Mond', 'Moon'), flower: o('Blume', 'Flower'), paw: o('Pfote', 'Paw'), initial: o('Dein Buchstabe', 'Your letter') },
  count: { days: o('Tage', 'Days'), sleeps: o('Mal schlafen', 'Sleeps'), weeks: o('Wochen', 'Weeks'), off: o('Nur das Datum', 'Only the date') },
  clock: { h24: o('20:15', '20:15'), h12: o('8:15 PM', '8:15 PM') },
  temp: { c: o('°C', '°C'), f: o('°F', '°F') },
}
export const ACCENTS = { rose: o('Himbeere', 'Raspberry', { hex: '#c8385a' }), coral: o('Koralle', 'Coral', { hex: '#c2452d' }), amber: o('Bernstein', 'Amber', { hex: '#a35a00' }), green: o('Waldgrün', 'Forest green', { hex: '#1f7a4d' }), teal: o('Lagune', 'Lagoon', { hex: '#0f7480' }), blue: o('Blau', 'Blue', { hex: '#2f62d0' }), violet: o('Violett', 'Violet', { hex: '#7a45c9' }), pink: o('Magenta', 'Magenta', { hex: '#b8328f' }), slate: o('Schiefer', 'Slate', { hex: '#4a5170' }) }
export const CARDS = { question: o('Frage des Tages', 'Question of the day'), photo: o('Foto des Tages', 'Photo of the day'), since: o('Tage zusammen', 'Days together'), plan: o('Nächster Plan', 'Next plan') }
export const PLAIN = { sky: 'real', weather: true, accent: '#c8385a', lamp: 'warm', glass: 'soft', font: 'onest', size: 'm', spark: 'line', hand: 'caveat', paper: 'white', wax: 'red', sign: 'heart', count: 'days', clock: 'h24', temp: 'c', cards: ['question', 'photo', 'since'], call: '', think: '', calm: false, buzz: true, glow: true }
const p = (de, en, style) => ({ de, en, style: { sky: 'real', accent: '#c8385a', lamp: 'warm', glass: 'soft', font: 'onest', spark: 'line', hand: 'caveat', paper: 'white', ...style } })
export const PRESETS = {
  original: p('Original', 'Original', {}),
  aurora: p('Nordlicht', 'Northern lights', { sky: 'aurora', accent: '#0f7480', lamp: 'mint', spark: 'star', paper: 'mint' }),
  blossom: p('Kirschblüte', 'Cherry blossom', { sky: 'blossom', accent: '#b8328f', lamp: 'rose', font: 'nunito', spark: 'petal', hand: 'dancing', paper: 'rose' }),
  galaxy: p('Galaxie', 'Galaxy', { sky: 'galaxy', accent: '#7a45c9', lamp: 'lilac', glass: 'clear', spark: 'star' }),
  ocean: p('Am Meer', 'By the sea', { sky: 'ocean', accent: '#2f62d0', lamp: 'sky', font: 'nunito', paper: 'sky' }),
  gold: p('Goldstunde', 'Golden hour', { sky: 'gold', accent: '#c2452d', font: 'lora', hand: 'dancing', paper: 'cream' }),
  winter: p('Winterabend', 'Winter evening', { sky: 'winter', accent: '#2f62d0', lamp: 'moon', glass: 'frost', spark: 'star', paper: 'sky' }),
  love: p('Verliebt', 'In love', { sky: 'dusk', accent: '#c8385a', lamp: 'rose', font: 'lora', spark: 'heart', hand: 'dancing', paper: 'rose' }),
}
export function clean(raw) {
  const s = raw && typeof raw === 'object' ? raw : {}, out = { ...PLAIN, cards: [...PLAIN.cards] }
  for (const k in OPTIONS) if (typeof s[k] === 'string' && Object.hasOwn(OPTIONS[k], s[k])) out[k] = s[k]
  for (const k of ['weather', 'calm', 'buzz', 'glow']) if (typeof s[k] === 'boolean') out[k] = s[k]
  if (/^#[0-9a-f]{6}$/i.test(s.accent)) out.accent = s.accent.toLowerCase()
  for (const [k, max] of [['call', 30], ['think', 24]]) if (typeof s[k] === 'string') out[k] = s[k].trim().slice(0, max)
  if (Array.isArray(s.cards)) out.cards = [...new Set(s.cards)].filter(c => Object.hasOwn(CARDS, c))
  return out
}
// Only what differs from the original is saved.
export const slim = style => Object.fromEntries(Object.entries(clean(style)).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(PLAIN[k])))

export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
const hexOf = c => `#${c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`
const light = hex => { const [r, g, b] = rgb(hex).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b }
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + .05) / (y + .05) }
// Letters on a coloured button, and the colour as text on dark glass. Both stay readable with every colour somebody picks.
export const inkOn = hex => contrast('#ffffff', hex) >= 4.5 ? '#ffffff' : contrast('#12142e', hex) >= 4.5 ? '#12142e' : contrast('#ffffff', hex) > contrast('#000000', hex) ? '#ffffff' : '#000000'
export function asText(hex) { let out = hex; for (let i = 1; i <= 20 && contrast(out, '#2b2f5e') < 6; i++) out = hexOf(rgb(hex).map(v => v + (1 - v) * i / 20)); return out }

export function dress(s) {
  const root = document.documentElement
  for (const k of ['glass', 'font', 'size', 'hand', 'paper']) root.dataset[k] = s[k]
  for (const [k, v] of [['--heart', s.accent], ['--on-heart', inkOn(s.accent)], ['--heart-ink', asText(s.accent)], ['--lamp', OPTIONS.lamp[s.lamp].hex]]) root.style.setProperty(k, v)
  root.classList.toggle('less-motion', s.calm)
}

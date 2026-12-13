import type { Damage } from './skills.ts'

// Bellwater's guilds lend motifs, vocabulary and colors, never finished Skills.
export const motifs = [
  { name: 'Storm ferry', damage: ['Electric', 'Bludgeoning', 'Cold', 'Piercing'] },
  { name: 'Kiln festival', damage: ['Fire', 'Radiant', 'Slashing', 'Bludgeoning'] },
  { name: 'Moon orchard', damage: ['Acid', 'Psychic', 'Void', 'Cold'] },
  { name: 'Glass tide', damage: ['Piercing', 'Radiant', 'Cold', 'Slashing'] },
  { name: 'Witchlight', damage: ['Psychic', 'Electric', 'Fire', 'Void'] },
] as const satisfies readonly { name: string; damage: readonly Damage[] }[]

export const elements: Record<Damage, { root: string; color: string; shade: string }> = {
  Electric: { root: 'Volt', color: '#fff397', shade: '#d479ff' },
  Fire: { root: 'Cinder', color: '#ffdc73', shade: '#fc5a31' },
  Bludgeoning: { root: 'Bell', color: '#ffda91', shade: '#ba6d49' },
  Cold: { root: 'Frost', color: '#c6faff', shade: '#41a8f2' },
  Radiant: { root: 'Sun', color: '#fffccb', shade: '#ffb440' },
  Acid: { root: 'Lime', color: '#d4ff7d', shade: '#54bb54' },
  Piercing: { root: 'Thorn', color: '#acf8ca', shade: '#269f88' },
  Slashing: { root: 'Glass', color: '#e0faff', shade: '#7095ea' },
  Psychic: { root: 'Dream', color: '#ffc3ed', shade: '#db50c3' },
  Void: { root: 'Dusk', color: '#d7acff', shade: '#864edf' },
}
export const forms = [
  'Arc',
  'Bloom',
  'Chime',
  'Drift',
  'Fang',
  'Gale',
  'Hook',
  'Jolt',
  'Kiss',
  'Lance',
  'Ring',
  'Song',
]

// Original 12 × 12 silhouettes, rendered in two ink colors.
export const glyphs: Record<Damage, string> = {
  Electric: 'M6 0H11V2H9V4H7V5H10V7H8V9H6V11H4V12H3V10H4V7H1V5H3V3H5V1H6Z',
  Fire: 'M5 0H7V2H9V5H10V4H11V10H9V12H3V11H2V9H1V6H2V4H3V6H4V3H5ZM5 8V11H7V8H6V7H5Z',
  Cold: 'M5 0H7V3H9V1H11V3H9V5H12V7H9V9H11V11H9V9H7V12H5V9H3V11H1V9H3V7H0V5H3V3H1V1H3V3H5Z',
  Radiant: 'M5 0H7V3H8V4H9V5H12V7H9V8H8V9H7V12H5V9H4V8H3V7H0V5H3V4H4V3H5ZM5 5V7H7V5Z',
  Psychic:
    'M0 5H1V4H2V3H4V2H8V3H10V4H11V5H12V7H11V8H10V9H8V10H4V9H2V8H1V7H0ZM2 5V7H4V8H8V7H10V5H8V4H4V5ZM5 4H7V8H5Z',
  Acid: 'M5 0H7V2H8V4H9V6H10V10H9V11H8V12H4V11H3V10H2V6H3V4H4V2H5ZM4 6V9H5V7H6V6Z',
  Void: 'M4 0H9V1H7V3H6V7H7V8H8V9H11V10H10V11H8V12H4V11H2V9H1V3H2V1H4ZM9 3H10V4H11V5H10V6H9V5H8V4H9Z',
  Bludgeoning:
    'M3 0H5V1H6V2H7V3H8V4H10V5H11V6H12V8H11V9H9V8H8V7H6V8H5V9H4V10H3V11H2V12H0V10H1V9H2V8H3V7H4V6H5V5H3V4H2V3H1V2H2V1H3Z',
  Slashing: 'M9 0H12V3H11V5H10V6H9V7H8V8H6V9H4V10H0V9H2V8H4V7H5V6H6V5H7V4H8V2H9Z',
  Piercing: 'M6 0H12V6H11V7H9V5H8V6H7V7H6V8H5V9H4V10H3V11H2V12H0V10H1V9H2V8H3V7H4V6H5V5H6V4H7V3H5V1H6Z',
}

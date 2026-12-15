import type { Motif } from './naming.ts'
import type { Damage } from './skills.ts'

// Bellwater's guilds lend motifs, vocabulary and colors, never finished Skills.
export const motifs = [
  { name: 'Storm Ferry', damage: ['Electric', 'Bludgeoning', 'Cold', 'Piercing'] },
  { name: 'Kiln Festival', damage: ['Fire', 'Radiant', 'Slashing', 'Bludgeoning'] },
  { name: 'Moon Orchard', damage: ['Acid', 'Psychic', 'Void', 'Cold'] },
  { name: 'Glass Tide', damage: ['Piercing', 'Radiant', 'Cold', 'Slashing'] },
  { name: 'Witchlight', damage: ['Psychic', 'Electric', 'Fire', 'Void'] },
] as const satisfies readonly { name: Motif; damage: readonly Damage[] }[]

export const elements: Record<Damage, { color: string; shade: string }> = {
  Electric: { color: '#fff397', shade: '#d479ff' },
  Fire: { color: '#ffdc73', shade: '#fc5a31' },
  Bludgeoning: { color: '#ffda91', shade: '#ba6d49' },
  Cold: { color: '#c6faff', shade: '#41a8f2' },
  Radiant: { color: '#fffccb', shade: '#ffb440' },
  Acid: { color: '#d4ff7d', shade: '#54bb54' },
  Piercing: { color: '#acf8ca', shade: '#269f88' },
  Slashing: { color: '#e0faff', shade: '#7095ea' },
  Psychic: { color: '#ffc3ed', shade: '#db50c3' },
  Void: { color: '#d7acff', shade: '#864edf' },
}

export const regions = {
  bellwater: 'Riverside Plaza',
  causeway: 'Bellwater Causeway',
  meadow: 'Windmill Hills',
  forge: 'Ember Foundry',
} as const
export type Region = keyof typeof regions

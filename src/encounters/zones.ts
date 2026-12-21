// Approved 31d catalogue. Keys and layout order are part of the Journey generator.
import type { Condition } from '../rules/conditions.ts'
import type { Environment } from '../rules/effects.ts'
export const bane = (label: string, magnitude = 5, x?: string): Condition => ({
  kind: 'Bane',
  label,
  magnitude,
  ...(x ? { x } : {}),
})
export const boon = (label: string, magnitude = 5, x?: string): Condition => ({
  ...bane(label, magnitude, x),
  kind: 'Boon',
})
export const boost = (x: string, n?: number) => boon('Boost X', n, x)
export const hinder = (x: string, n?: number) => bane('Hinder X', n, x)
const pulse = (x: string) => bane('Recurring X', 5, x)

function source(name: string, layouts: string, effects: Condition[], flags = '') {
  return {
    name,
    layouts: layouts.split(' '),
    effects,
    interactable: flags.includes('I'),
    wet: flags.includes('W'),
  }
}
export const sources = {
  // Flooded Belfry
  reply: source('Answering Bronze', '2 4 3', [boost('Reaction')], 'I'),
  hush: source('Felt Baffles', '23 34 3', [boon('Hidden'), hinder('Reaction')]),
  toll: source('Mourning Rope', '2 4', [hinder('Action'), boost('Defend', 10)], 'I'),
  echo: source('Drowned Choir', '13 35 3', [pulse('Psychic'), boost('Attack', 10)], 'W'),
  bark: source('Bark Rampart', '12 45 24', [boost('Defend')]),
  pollen: source('Pollen Arch', '2 4 24', [boost('Action'), bane('Amplify Bane')]),
  sap: source('Grafted Font', '2 4', [boon('Regenerate'), hinder('Defend')], 'I'),
  briar: source('Drifting Briars', '23 34 3', [pulse('Piercing'), boon('Amplify Boon', 10)], 'W'),
  seal: source('Lintel Seal', '135 24', [boon('Reduce Bane')], 'I'),
  ink: source('Bleeding Script', '23 34 3', [boon('Amplify Boon'), bane('Amplify Bane')]),
  index: source('Inverted Rune', '13 35 3', [boost('Attack', 10), bane('Reduce Boon', 10)], 'I'),
  pool: source('Ink Reflection', '24 3', [boost('Bolster', 10), hinder('Defend')], 'W'),
  // Sunken Kiln
  jet: source('Piston Rhythm', '2 4 24', [boost('Action'), boon('Reduce Bane')]),
  mist: source('Scalding Haze', '23 34 3', [bane('Blind')]),
  valve: source('Shrieking Valve', '2 4', [bane('Blind', 10), boon('Hidden', 10)], 'I'),
  scald: source('Boiling Runoff', '24 3', [pulse('Fire'), boon('Reduce Bane', 10)], 'W'),
  pane: source('Smoked Glass', '2 4 3', [boon('Hidden')], 'I'),
  focus: source('Focusing Lens', '2 4 24', [boost('Attack'), hinder('Defend')]),
  shards: source('Glass Rain', '13 35 3', [pulse('Slashing'), boost('Reaction', 10)]),
  mirror: source('Glare Pool', '23 34 3', [boost('Defend', 10), bane('Blind')], 'W'),
  signal: source('Signal Drum', '2 4 24', [boost('Attack'), boost('Defend')], 'I'),
  gantry: source('Swinging Gantry', '13 35 3', [boost('Action'), hinder('Reaction')]),
  weight: source('Plunging Weights', '24 3', [pulse('Bludgeoning'), boost('Attack', 10)]),
  haul: source('Haul Chain', '2 4', [hinder('Defend', 10), boost('Action', 10)], 'I'),
  // Overworld
  parade: source('Drill Lines', '23 34 3', [boost('Attack'), hinder('Bolster')]),
  awning: source('Canvas Awnings', '2 4 24', [boon('Hidden')], 'I'),
  pennants: source('Signal Pennants', '135 24', [boost('Bolster', 10), boost('Reaction')], 'I'),
  gust: source('Ridge Gusts', '13 35 3', [boost('Piercing', 10), hinder('Defend')]),
  rail: source('Ferry Rails', '2 4 24', [boon('Reduce Bane')]),
  spray: source('Bow Spray', '23 34 3', [bane('Blind'), boost('Defend')]),
  sluice: source('Sluice Alarm', '24 3', [boost('Reaction')], 'I'),
  eddy: source('Leaf Eddies', '13 35 3', [boon('Amplify Boon'), hinder('Attack')]),
  hearth: source('Forge Shelter', '2 4 24', [boost('Defend')]),
  flue: source('Sparking Flue', '24 3', [pulse('Fire'), boost('Bolster', 10)], 'I'),
}
export const outdoors = {
  'Riverside Plaza': ['parade', 'awning'],
  'Windmill Hills': ['pennants', 'gust'],
  'Ferry Crossing': ['rail', 'spray'],
  'Autumn Weir': ['sluice', 'eddy'],
  'Ember Foundry': ['hearth', 'flue'],
} satisfies Record<string, SourceId[]>
// The first two in each set can carry the theme alone and are the only
// candidates for required fights. Each visit chooses one of them as its lead.
export const themes = {
  'Flooded Belfry': {
    'Haunted Bells': ['reply', 'hush', 'toll', 'echo'],
    'Rootbound Nave': ['bark', 'pollen', 'sap', 'briar'],
    'Broken Wards': ['seal', 'ink', 'index', 'pool'],
  },
  'Sunken Kiln': {
    Steamworks: ['jet', 'mist', 'valve', 'scald'],
    'Shattered Glass': ['pane', 'focus', 'shards', 'mirror'],
    'Chain Hoists': ['signal', 'gantry', 'weight', 'haul'],
  },
} satisfies Record<string, Record<string, SourceId[]>>
export type Source = ReturnType<typeof source>
export type SourceId = keyof typeof sources
export const columns = (pattern: string) => [...pattern].map(Number)
export const hazardous = (s: Source) => s.effects.some((e) => e.kind === 'Bane')
export function environment(
  id: SourceId | 'clear',
  pattern: string,
  effects?: Condition[],
  hazardName?: string
): Record<string, Environment> {
  if (id === 'clear') return {}
  const s = sources[id]
  if (!s?.layouts.includes(pattern)) throw Error('Unknown source or layout')
  return {
    [hazardName ?? s.name]: {
      zones: columns(pattern),
      interactable: s.interactable,
      effects: structuredClone(effects ?? s.effects),
    },
  }
}

// English, first setting. Inputs are already-resolved labels, never rule lookups by display name.
import type { Damage } from './skills.ts'
import { random } from './random.ts'

export const damageWords = {
  Fire: 'Cinder Ember Flame Wildfire',
  Cold: 'Frost Winter Rime Glacier',
  Electric: 'Spark Lightning Storm Thunder',
  Bludgeoning: 'Hammer Boulder Anvil Iron',
  Slashing: 'Razor Blade Crescent Saber',
  Piercing: 'Thorn Needle Quill Spine',
  Acid: 'Vitriol Caustic Corrosive Acid',
  Psychic: 'Dream Mind Mirage Reverie',
  Void: 'Dusk Abyss Umbra Hollow',
  Radiant: 'Sun Dawn Halo Prism',
} satisfies Record<Damage, string>

// For an unmodified attack, match the form to the actual Damage Tag.
const attacks: Record<Damage, string> = {
  Fire: 'Burst Flare Jet Spark',
  Cold: 'Shard Fang Chill Shiver',
  Electric: 'Bolt Shock Arc Surge',
  Bludgeoning: 'Crash Smash Strike Blow',
  Slashing: 'Cut Dance Sweep Slash',
  Piercing: 'Thrust Sting Lance Barb',
  Acid: 'Splash Spray Bite Stream',
  Psychic: 'Pulse Cry Echo Whisper',
  Void: 'Rift Tear Maw Spiral',
  Radiant: 'Beam Gleam Flash Ray',
}
const banes: Record<string, string> = {
  Blind: 'Veil Shroud Haze Eclipse',
  Immobile: 'Snare Fetters Bind Cage',
  'Hinder Attack': 'Feint Stagger Snag Disruption',
  'Hinder Defend': 'Breach Fracture Break Rend',
  'Misfortune Attack': 'Jinx Hex Omen Malison',
  'Misfortune Defend': 'Curse Blight Doom Portent',
}
const effects: Record<string, string> = {
  Move: 'Step Stride Waltz Skip',
  Recover: 'Mending Remedy Renewal Balm',
  Regenerate: 'Regrowth Lifespring Heartbeat Renewal',
  'Remove Bane': 'Cleanse Purge Ablution Purification',
  Oppose: 'Rebuttal Interruption Retort Objection',
  Defend: 'Guard Aegis Shelter Bastion',
  Hidden: 'Cloak Disguise Mantle Vanishing',
  Fortune: 'Luck Chance Blessing Wish',
  'Fortune Attack': 'Gambit Wager Jackpot',
  'Fortune Defend': 'Providence Reprieve Grace',
  'Reduce Bane': 'Warding Resistance Resilience',
  'Boost Attack': 'Fury Might Ferocity',
  'Boost Defend': 'Bulwark Resolve Fortitude',
  'Boost Health': 'Vitality Vigor Heart',
  'Boost Stamina': 'Endurance Breath Stamina',
  'Boost Initiative': 'Readiness Vigil Alertness',
  Boost: 'Inspiration Spirit Courage',
}
const motifWords = {
  'Storm Ferry': 'Skipper Sailwind Tempest Harbor',
  'Kiln Festival': 'Festival Lantern Hearth Furnace',
  'Moon Orchard': 'Orchard Petal Moonbeam Blossom',
  'Glass Tide': 'Crystal Mirror Tidal Seafoam',
  Witchlight: 'Starlit Wisp Twilight Candle',
}
export type Motif = keyof typeof motifWords

// Keep naming entropy independent of combat, map layout and neighboring entities.
export function nameRoll(seed: number, key: string) {
  let rng = seed
  for (const c of key) rng = Math.imul(rng ^ c.charCodeAt(0), 16777619)
  const state = { rng }
  return (words: string) => {
    const parts = words.split(' ')
    return parts[random(state, parts.length)]
  }
}
export function nameKey(name: string) {
  return name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '')
}
export function damageOf(tags: readonly string[]) {
  return tags.find((t) => Object.hasOwn(damageWords, t)) as Damage | undefined
}
export function skillName(
  seed: number,
  key: string,
  tags: readonly string[],
  motif: Motif,
  used: Set<string>,
  origin?: string
) {
  const pick = nameRoll(seed, key)
  const damage = damageOf(tags)
  const bane = tags.find((t) => Object.hasOwn(banes, t))
  const effect = tags.find((t) => Object.hasOwn(effects, t))
  const start = damage ? damageWords[damage] : motifWords[motif]
  const end = bane ? banes[bane] : effect ? effects[effect] : damage ? attacks[damage] : undefined
  if (!end) throw Error('No Bellwater vocabulary for ' + tags.join(', '))
  const first = pick(start),
    last = pick(end)
  // Try the preferred pair, then exhaust the small compatible lists exactly once.
  for (const a of new Set([first, ...start.split(' ')]))
    for (const b of new Set([last, ...end.split(' ')])) {
      if (a === b) continue
      const label = [origin, a, b].filter(Boolean).join(' ')
      const normalized = nameKey(label)
      if (!used.has(normalized)) {
        used.add(normalized)
        return label
      }
    }
  throw Error('Skill name pool exhausted for ' + key)
}

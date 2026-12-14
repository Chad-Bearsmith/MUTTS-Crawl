// Headless first-setting examples for encounters, rewards and the future map.
// The caller supplies real, player-visible facts. Nothing here places a feature or grants a Tag.
import { damageOf, damageWords, nameRoll } from './naming.ts'

export const landscapes = {
  river: [
    'Bell Reed Willow Heron Lantern Mist Ripple Rush Silver Kingfisher Alder Otter',
    'water ford brook bend bank bridge fall mill',
  ],
  coast: [
    'Salt Pearl Gull Coral Tide Kelp Foam Shell Anchor Brine Whale Sail',
    'port bay haven shore cove watch cliff point',
  ],
  highland: [
    'Copper Iron Granite Eagle Thunder Quartz Boulder Flint Wind Echo Slate Goat',
    'peak crest ridge crag pass mount spire hold',
  ],
  forest: [
    'Thorn Fern Moss Pine Cedar Fox Ivy Bramble Birch Oak Wren Stag',
    'wood grove glen dell vale glade hollow shade',
  ],
  marsh: [
    'Crane Frog Wisp Sedge Lily Lotus Moth Dragonfly Moon Crook Ghost Dusk',
    'fen mire mere pool marsh moss bog wick',
  ],
  grassland: [
    'Gold Amber Barley Wheat Sun Lark Clover Poppy Honey Sheep Kite Rye',
    'field meadow lea hill vale dale heath down',
  ],
  desert: [
    'Opal Glass Mirage Ash Brass Star Sand Dust Rose Scorpion Silk Saffron',
    'dune well spring rise rock gate arch rest',
  ],
  snow: [
    'Frost Snow Winter Wolf Raven Ice Fir Bear Rime Seal Pale Aurora',
    'reach drift veil crown shore bound cairn guard',
  ],
} as const
export type Landscape = keyof typeof landscapes

// With local details, restrict the region's vocabulary to what is present.
// Omit them only when sampling the setting's full vocabulary.
export function placeName(
  seed: number,
  key: string,
  landscape: Landscape,
  local?: { motifs: readonly string[]; features: readonly string[] }
) {
  const pick = nameRoll(seed, key)
  const [features, terrain] = landscapes[landscape]
  function select(pool: string, allowed?: readonly string[]) {
    const options = allowed
      ? pool
          .split(' ')
          .filter((word) => allowed.includes(word))
          .join(' ')
      : pool
    if (!options) throw Error('No matching place vocabulary for ' + key)
    return pick(options)
  }
  return select(features, local?.motifs) + select(terrain, local?.features)
}

type Site = 'Belfry' | 'Catacombs' | 'Mines' | 'Gardens' | 'Aqueduct' | 'Foundry' | 'Ruins' | 'Archive'
type Aesthetic =
  'Flooded' | 'Overgrown' | 'Hanging' | 'Sunken' | 'Frozen' | 'Gilded' | 'Shattered' | 'Moonlit'
export function dungeonName(place: string, site: Site, look?: Aesthetic) {
  return look ? 'The ' + look + ' ' + site + ' of ' + place : place + ' ' + site
}

const cues: Record<string, string> = {
  Recover: 'Mending',
  Regenerate: 'Regrowth',
  Hidden: 'Twilight',
  Move: 'Fleet',
  Defend: 'Guardian',
  'Remove Bane': 'Cleansing',
  'Boost Attack': 'Valor',
  'Boost Defend': 'Bastion',
  Fortune: 'Fortunate',
}
function signature(seed: number, key: string, tags: readonly string[]) {
  const damage = damageOf(tags)
  if (damage) return nameRoll(seed, key)(damageWords[damage])
  const cue = tags.find((t) => Object.hasOwn(cues, t))
  return cue ? cues[cue] : undefined
}

export function enemyName(
  seed: number,
  key: string,
  appearance: string,
  visibleSkill: readonly string[]
) {
  const cue = signature(seed, key, visibleSkill)
  return cue && !appearance.split(' ').includes(cue) ? cue + ' ' + appearance : appearance
}

type Item = 'Brooch' | 'Bell' | 'Boots' | 'Cloak' | 'Ring' | 'Mask'
export function equipmentName(
  seed: number,
  key: string,
  item: Item,
  tags: readonly string[],
  maker?: string
) {
  if (!tags.includes('Transferable') || !tags.includes('No Improvement'))
    throw Error('Expected equipment Tags')
  return [maker, signature(seed, key, tags), item].filter(Boolean).join(' ')
}

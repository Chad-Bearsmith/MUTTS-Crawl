// Native authoring cells in square pixels. Display slots and packed sheet sizes
// are separate. See docs/ASSETS.md for anchors.
export const nativePixels = {
  icon: [16, 16],
  tile: [16, 16],
  walker: [32, 32],
  battle: [128, 128],
  portrait: [64, 64],
  impact: [96, 96],
  battlefield: [370, 288],
  location: [480, 270],
  launcher: [48, 48],
} as const

export const travelGrid = [8, 8] as const
export const vistaGrid = [1, 4] as const
export const residentsGrid = [4, 24] as const
export const vaultGrid = [8, 11] as const
export const stepsGrid = [4, 3] as const
export const wareColumns = 4
export const wares = [
  'purse',
  'coins',
  'chest',
  'ledger',
  'ring',
  'tonic',
  'bell',
  'mantle',
  'crystal',
  'lantern',
  'crook',
  'vest',
  'compass',
  'bloom',
  'pendant',
  'bracelet',
] as const
export type Ware = (typeof wares)[number]
export const symbolColumns = 8
export const symbols = [
  'Fire',
  'Radiant',
  'Boost Defend',
  'Hidden',
  'book',
  'sound',
  'restart',
  'flag',
  'boot',
  'scroll',
  'pin',
  'shield',
  'Oppose',
  'Recover',
  'Remove Bane',
  'Fortune',
  'Bludgeoning',
  'Cold',
  'Electric',
  'Void',
  'Acid',
  'Slashing',
  'Piercing',
  'Psychic',
  'heart',
  'dice',
  'anchor',
  'Regenerate',
  'Boost',
  'Boost Attack',
  'Boost Initiative',
  'Boost Stamina',
  'Boost Health',
  'Reduce Bane',
  'Lucky',
] as const
export type Icon = (typeof symbols)[number]

export function symbolRect(id: Icon) {
  const index = symbols.indexOf(id)
  const [w, h] = nativePixels.icon
  return [(index % symbolColumns) * w, Math.floor(index / symbolColumns) * h, w, h] as const
}

// Row-major pose indices. Recolors use the same cells as the base.
export const poseColumns = 4
export const artwork = {
  rowan: { poses: [0, 1, 2], face: 0 },
  frog: { poses: [3, 4], face: 1 },
  pip: { poses: [5], face: 2 },
  cog: { poses: [6], face: 3 },
  glim: { poses: [7], face: 4 },
}

// Frame the sleeping eyes and chin directly from the native standing pose.
export const frogHead = [
  (artwork.frog.poses[0] % poseColumns) * nativePixels.battle[0] + 5,
  Math.floor(artwork.frog.poses[0] / poseColumns) * nativePixels.battle[1] + 50,
  ...nativePixels.portrait,
] as const

export function faceRect(family: keyof typeof artwork) {
  const [w, h] = nativePixels.portrait
  return [artwork[family].face * w, 0, w, h] as const
}

// Drop only transparent padding so formation, hit effects and pointers use the
// visible footprint. All poses meet the same baseline two rows above the edge.
export function poseRect(
  family: keyof typeof artwork,
  frame: number,
  size: { width: number; height: number }
) {
  const poses = artwork[family].poses
  const cell = poses[frame] ?? poses[0]
  const [w, h] = nativePixels.battle
  const x = (cell % poseColumns) * w + Math.floor((w - size.width) / 2)
  const y = Math.floor(cell / poseColumns) * h + h - 2 - size.height
  return [x, y, size.width, size.height] as const
}

// Bellwater encounter pilot. The last cell of each sheet is unused.
export const pilotGrid = [4, 3] as const
export function pilotRect(index: number, face: boolean) {
  const [width, height] = face ? nativePixels.portrait : nativePixels.battle
  return [
    (index % pilotGrid[0]) * width,
    Math.floor(index / pilotGrid[0]) * height,
    width,
    height,
  ] as const
}

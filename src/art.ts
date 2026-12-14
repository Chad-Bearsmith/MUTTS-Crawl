import iconsUrl from './assets/symbols.webp'
import actorsUrl from './assets/actors.webp'
import formsUrl from './assets/familiars.webp'
import emblemUrl from './assets/emblems.webp'
import { creatures, type ArtId } from './creatures.ts'

function sheet(url: string) {
  const image = new Image()
  image.src = url
  return image
}
const icons = sheet(iconsUrl),
  actors = sheet(actorsUrl),
  forms = sheet(formsUrl),
  emblems = sheet(emblemUrl)
export const artReady = Promise.all([actors, forms, emblems, icons].map((image) => image.decode()))

type Rect = readonly [number, number, number, number]
type Cut = { atlas: HTMLImageElement; poses: Rect[]; face: Rect; portraitAtlas?: HTMLImageElement }
const art: Record<'rowan' | (typeof creatures)[keyof typeof creatures]['family'], Cut> = {
  rowan: {
    atlas: actors,
    poses: [
      [47, 53, 389, 356],
      [539, 102, 476, 303],
      [1131, 85, 310, 322],
    ],
    face: [1073, 565, 389, 369],
  },
  frog: {
    atlas: actors,
    poses: [
      [42, 547, 428, 410],
      [536, 541, 454, 415],
    ],
    face: [10, 4, 150, 154],
    portraitAtlas: emblems,
  },
  pip: { atlas: forms, poses: [[36, 44, 326, 280]], face: [22, 407, 336, 322] },
  cog: { atlas: forms, poses: [[405, 65, 346, 246]], face: [395, 409, 360, 320] },
  glim: { atlas: forms, poses: [[775, 65, 348, 264]], face: [784, 408, 347, 330] },
}
const symbols = [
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

function cut(sheet: HTMLImageElement, [x, y, w, h]: Rect, hue = 0) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const filter = 'hue-rotate(' + hue + 'deg)'
  if (hue && 'filter' in ctx) ctx.filter = filter
  ctx.drawImage(sheet, x, y, w, h, 0, 0, w, h)
  return canvas
}

export function sprite(id: ArtId, frame: number | 'face' = 0) {
  const { family, hue } = id === 'rowan' ? { family: 'rowan' as const, hue: 0 } : creatures[id]
  const { atlas, poses, face, portraitAtlas } = art[family]
  return frame === 'face'
    ? cut(portraitAtlas ?? atlas, face, hue)
    : cut(atlas, poses[frame] ?? poses[0], hue)
}

export function emblem(id: Icon) {
  const index = symbols.indexOf(id)
  return cut(icons, [(index % 8) * 16, Math.floor(index / 8) * 16, 16, 16])
}

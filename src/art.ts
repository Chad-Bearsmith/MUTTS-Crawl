import { dress, keyOf, walkerReady } from './world/dress.ts'
import { symbolRect, poseRect, faceRect, frogHead, pilotRect, type Icon } from './pixels.ts'
import iconsUrl from './assets/symbols.webp'
import actorsUrl from './assets/actors.webp'
import portraitsUrl from './assets/portraits.webp'
import { creatures, figures, type ArtId } from './creatures.ts'
import type { Look } from './encounters/cast.ts'
import creaturesUrl from './assets/bestiary.webp'
import headsUrl from './assets/headshots.webp'
function sheet(url: string) {
  const image = new Image()
  image.src = url
  return image
}
const pilot = sheet(creaturesUrl),
  heads = sheet(headsUrl),
  icons = sheet(iconsUrl),
  actors = sheet(actorsUrl),
  portraits = sheet(portraitsUrl)
export const artReady = Promise.all([
  walkerReady,
  ...[actors, portraits, icons, pilot, heads].map((image) => image.decode()),
])

type Rect = readonly [number, number, number, number]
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
  if (frame === 'face') {
    return family === 'frog' ? cut(actors, frogHead, hue) : cut(portraits, faceRect(family), hue)
  }
  return cut(actors, poseRect(family, frame, figures[id].size), hue)
}

export function emblem(id: Icon) {
  return cut(icons, symbolRect(id))
}

const portraitsAndPoses = new Map<string, string>()
export function portraitOrPose(look: Look, face: boolean, frame = 0) {
  const { form } = look
  const key = [form.original ?? form.cell, face, frame, keyOf(look.style)].join('/')
  if (!portraitsAndPoses.has(key)) {
    const image = form.original
      ? sprite(form.original, face ? 'face' : frame)
      : cut(face ? heads : pilot, pilotRect(form.cell!, face))
    // Draw originals on the same 128px registration grid as the new forms.
    const size = face ? 64 : 128
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(
      image,
      Math.floor((size - image.width) / 2),
      face || !form.original ? 0 : size - 2 - image.height
    )
    if (look.style) dress(ctx, look.style, frame)
    portraitsAndPoses.set(key, canvas.toDataURL())
  }
  return portraitsAndPoses.get(key)!
}

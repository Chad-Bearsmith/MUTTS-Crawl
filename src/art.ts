import { symbolRect, poseRect, faceRect, frogHead, type Icon } from './pixels.ts'
import iconsUrl from './assets/symbols.webp'
import actorsUrl from './assets/actors.webp'
import portraitsUrl from './assets/portraits.webp'
import { creatures, figures, type ArtId } from './creatures.ts'

function sheet(url: string) {
  const image = new Image()
  image.src = url
  return image
}
const icons = sheet(iconsUrl),
  actors = sheet(actorsUrl),
  portraits = sheet(portraitsUrl)
export const artReady = Promise.all([actors, portraits, icons].map((image) => image.decode()))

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

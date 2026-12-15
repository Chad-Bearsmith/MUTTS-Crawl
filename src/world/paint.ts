import wildUrl from '../assets/hills.webp'
import townUrl from '../assets/village.webp'
import peopleUrl from '../assets/residents.webp'
import { at, derive, X, Y } from '../dungeon/layout.ts'
import { stepImage } from './dress.ts'
import { available, type World, type MapData } from './region.ts'
import type { Style } from './style.ts'

function image(url: string) {
  const i = new Image()
  i.src = url
  return i
}
const hills = image(wildUrl),
  town = image(townUrl),
  people = image(peopleUrl)
export function chart(ctx: CanvasRenderingContext2D, m: MapData, w: World) {
  ctx.fillStyle = '#182135'
  ctx.fillRect(0, 0, 120, 76)
  const scale = w.local ? 4 : 2
  const mark = (p: number, r: number, c: string) => {
    ctx.fillStyle = c
    ctx.fillRect(X(p) * scale - r, Y(p) * scale - r, scale + r * 2, scale + r * 2)
  }
  for (const p of m.land) mark(p, 0, '#4d7759')
  for (const p of m.water) mark(p, 0, '#3783a5')
  for (const p of m.roads) mark(p, 0, '#c99b66')
  m.sites.forEach((s, i) => {
    if (!available(w, m, i)) return
    mark(s.pos, 2, '#231c36')
    mark(
      s.pos,
      1,
      s.type === 'enemy'
        ? '#ea5355'
        : s.type === 'dungeon'
          ? '#da9ef8'
          : s.type === 'vista'
            ? '#63e0d6'
            : '#ffd266'
    )
  })
  mark(w.pos, 2, '#241631')
  mark(w.pos, 1, 'white')
}
export function draw(
  ctx: CanvasRenderingContext2D,
  m: MapData,
  w: World,
  style: Style | undefined,
  dx: number,
  dy: number,
  frame: number
) {
  const src = w.local ? town : hills
  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = '#1b3336'
  ctx.fillRect(0, 0, 370, 288)
  if (!src.naturalWidth) return
  const sx = (p: number) => 177 + dx + 16 * (X(p) - X(w.pos)),
    sy = (p: number) => 136 + dy + 16 * (Y(p) - Y(w.pos))
  const tile = (i: number, x: number, y: number) =>
    ctx.drawImage(src, (i % 8) * 16, Math.floor(i / 8) * 16, 16, 16, x, y, 16, 16)
  const cells = []
  for (let y = -11; y < 13; y++)
    for (let x = -14; x < 15; x++) {
      const p = w.pos + at(x, y),
        px = 177 + dx + 16 * x,
        py = 136 + dy + 16 * y
      const n = derive(m.seed, 'color/' + p) >>> 8
      const a = X(w.pos) + x,
        b = Y(w.pos) + y
      const outside = a < 1 || b < 1 || a >= m.width - 1 || b >= m.height - 1
      const wet = m.water.has(p) || (w.local && (w.town ? a < 2 : a >= m.width - 2))
      const road = m.roads.has(p)
      tile((wet ? 16 : road ? 8 : 0) + (n % 8), px, py)
      if (!wet && !road && (w.local ? w.town : a > 32)) {
        ctx.fillStyle = '#ffb03839'
        ctx.fillRect(px, py, 16, 16)
      }
      if (!wet && road) {
        for (const d of [-1, 1]) {
          ctx.fillStyle = '#75432d99'
          if (!m.roads.has(p + d)) ctx.fillRect(px + (d === 1 ? 14 : 0), py, 2, 16)
          if (!m.roads.has(p + 80 * d)) ctx.fillRect(px, py + (d === 1 ? 14 : 0), 16, 2)
        }
      }
      if (!wet && !road && !outside) {
        for (const d of [-1, 1])
          if (m.water.has(p + d)) {
            const bank = px + (d === 1 ? 13 : 0)
            ctx.fillStyle = '#644440'
            ctx.fillRect(bank, py, 3, 16)
            ctx.fillStyle = '#efc388'
            ctx.fillRect(bank + 1, py, 1, 16)
          }
      }
      if (wet && road) {
        ctx.fillStyle = '#493143'
        ctx.fillRect(px, py, 16, 16)
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = '#ae6646'
          ctx.fillRect(px + i * 4, py + 2, 3, 12)
          ctx.fillStyle = '#e4a461'
          ctx.fillRect(px + i * 4, py + 2, 1, 11)
        }
        ctx.fillStyle = '#ffa85d'
        ctx.fillRect(px, py, 16, 1)
        ctx.fillRect(px, py + 13, 16, 1)
      }
      if (!wet && (m.trees.has(p) || outside)) cells.push({ px, py, n, outside })
    }
  for (const { px, py, n, outside } of cells) {
    if (outside) {
      ctx.fillStyle = '#243e3a'
      ctx.fillRect(px, py, 16, 16)
      tile(24 + ((n >> 3) % 4), px - 3 - (n % 5), py - 3 - (n % 6))
      tile(26 + ((n >> 5) % 2), px + 3 + (n % 3), py + 2)
      ctx.fillStyle = '#131a3544'
      ctx.fillRect(px, py, 16, 16)
    } else {
      ctx.fillStyle = '#26332777'
      ctx.fillRect(px + 1, py + 9, 15, 5)
      tile(24 + ((n >> 3) % 8), px, py - 3)
    }
  }
  function stamp(p: number, i: number, big = false) {
    const x = sx(p),
      y = sy(p)
    ctx.fillStyle = '#20213077'
    ctx.fillRect(x - (big ? 16 : 8), y + 9, big ? 48 : 32, 7)
    for (let k = 0; k < 4; k++) {
      const cell = 32 + 4 * i + k
      if (big)
        ctx.drawImage(
          src,
          (cell % 8) * 16,
          Math.floor(cell / 8) * 16,
          16,
          16,
          x - 24 + (k % 2) * 32,
          y - 48 + (k >> 1) * 32,
          32,
          32
        )
      else tile(cell, x - 8 + (k % 2) * 16, y - 16 + (k >> 1) * 16)
    }
  }
  m.houses.forEach((p, i) => stamp(p, i + w.town * 4, true))
  m.sites.forEach((s, i) => {
    if (!available(w, m, i)) return
    const x = sx(s.pos),
      y = sy(s.pos)
    if (s.type === 'resident') {
      ctx.fillStyle = '#35244299'
      ctx.fillRect(x - 2, y + 10, 20, 5)
      if (people.naturalWidth) ctx.drawImage(people, 64, s.id * 96, 32, 32, x - 8, y - 17, 32, 32)
    } else if (s.type === 'enemy') {
      // Visible encounter pennant, never a forced fight.
      ctx.fillStyle = '#35253a'
      ctx.fillRect(x + 2, y - 8, 3, 23)
      ctx.fillRect(x + 3, y - 8, 15, 13)
      ctx.fillStyle = '#cf3744'
      ctx.fillRect(x + 4, y - 7, 13, 11)
      ctx.fillStyle = '#fff1b2'
      ctx.fillRect(x + 9, y - 6, 2, 5)
      ctx.fillRect(x + 9, y + 1, 2, 2)
    } else if (s.type === 'gate') {
      for (const v of [-14, 22]) tile(25, x + v, y)
      ctx.fillStyle = '#422239'
      ctx.fillRect(x - 4, y + 1, 24, 9)
      ctx.fillStyle = '#ffe598'
      ctx.fillRect(x + 2, y + 3, 12, 2)
      ctx.fillRect(x + 5, y + 5, 6, 2)
    } else stamp(s.pos, i)
  })
  ctx.fillStyle = '#20152d88'
  ctx.fillRect(175, 146, 20, 5)
  const hero = stepImage(w.facing, frame, style)
  if (hero) ctx.drawImage(hero, 169, 119)
}

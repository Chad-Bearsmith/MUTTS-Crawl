import { fieldWidth, fieldHeight, density } from '../pixels.ts'
import { X, Y } from '../dungeon/layout.ts'
import { available, type World, type MapData } from './region.ts'
export function chart(ctx: CanvasRenderingContext2D, m: MapData, w: World) {
  ctx.fillStyle = '#182135'
  ctx.fillRect(0, 0, 120, 76)
  const scale = 2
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
// Use the map's own colors until a new terrain and walker set is approved.
export function draw(ctx: CanvasRenderingContext2D, m: MapData, w: World, dx: number, dy: number) {
  ctx.setTransform(density, 0, 0, density, 0, 0)
  ctx.imageSmoothingEnabled = false
  const x = (p: number) => fieldWidth / 2 + dx + 16 * (X(p) - X(w.pos))
  const y = (p: number) => fieldHeight / 2 + dy + 16 * (Y(p) - Y(w.pos))
  ctx.fillStyle = '#182135'
  ctx.fillRect(0, 0, fieldWidth, fieldHeight)
  for (const p of m.land) {
    ctx.fillStyle = m.roads.has(p) ? '#c99b66' : '#4d7759'
    ctx.fillRect(x(p) - 8, y(p) - 8, 16, 16)
  }
  ctx.fillStyle = '#3783a5'
  for (const p of m.water) if (!m.land.has(p)) ctx.fillRect(x(p) - 8, y(p) - 8, 16, 16)
  ctx.font = '16px "Jersey 10",monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  m.sites.forEach((site, i) => {
    if (!available(w, m, i)) return
    ctx.fillStyle = '#231c36'
    ctx.fillRect(x(site.pos) - 8, y(site.pos) - 8, 16, 16)
    ctx.fillStyle = site.type === 'enemy' ? '#ff8080' : '#fff1cc'
    ctx.fillText(
      { town: 'T', enemy: '!', dungeon: 'D', vista: '?' }[site.type],
      x(site.pos),
      y(site.pos)
    )
  })
  ctx.fillStyle = '#241631'
  ctx.fillRect(x(w.pos) - dx - 6, y(w.pos) - dy - 6, 12, 12)
  ctx.fillStyle = 'white'
  ctx.fillRect(x(w.pos) - dx - 4, y(w.pos) - dy - 4, 8, 8)
}

import { fieldWidth, fieldHeight, density } from '../pixels.ts'
// Native pixel map. Screen position, lighting and animation have no mechanical effect.
import { type Belfry, here, progress, room } from './explore.ts'
import { X, Y, type Feature } from './layout.ts'
const labels: Record<Feature, string> = {
  exit: 'Exit',
  down: '↓',
  up: '↑',
  chest: '$',
  key: 'K',
  valve: 'V',
  secret: '',
  merchant: 'M',
  bell: 'B',
  relic: 'R',
  seal: 'S',
}
export function map(ctx: CanvasRenderingContext2D, d: Belfry) {
  const f = progress(d),
    m = here(d)
  ctx.fillStyle = '#111327'
  ctx.fillRect(0, 0, 160, 96)
  const x = (p: number) => X(p) * 2,
    y = (p: number) => Y(p) * 2
  for (const p of f.seen) {
    ctx.fillStyle = !f.drained && m.flood.has(p) ? '#2799b1' : m.bridges.has(p) ? '#b98367' : '#777199'
    ctx.fillRect(x(p), y(p), 2, 2)
  }
  for (let i = 0; i < m.sites.length; i++) {
    const s = m.sites[i]
    if (!f.seen.includes(s.pos) || s.kind === 'secret' || f.taken.includes(s.pos)) continue
    ctx.fillStyle =
      (
        {
          exit: '#6dfdd5',
          up: '#6dfdd5',
          down: '#6dfdd5',
          merchant: '#f4b4fd',
          valve: f.drained ? '#447776' : '#61bdff',
        } as Record<string, string>
      )[s.kind] ?? '#ffce5c'
    ctx.fillRect(x(s.pos) - 1, y(s.pos) - 1, 4, 4)
  }
  ctx.fillStyle = '#ff5971'
  for (const p of f.positions) if (p && f.seen.includes(p)) ctx.fillRect(x(p) - 1, y(p) - 1, 4, 4)
  ctx.fillStyle = '#241637'
  ctx.fillRect(x(d.pos) - 2, y(d.pos) - 2, 6, 6)
  ctx.fillStyle = '#fffbee'
  ctx.fillRect(x(d.pos) - 1, y(d.pos) - 1, 4, 4)
}
// Keep the exploration map readable without using battle poses as walkers.
export function paint(ctx: CanvasRenderingContext2D, d: Belfry, dx: number, dy: number) {
  ctx.setTransform(density, 0, 0, density, 0, 0)
  ctx.imageSmoothingEnabled = false
  const f = progress(d),
    m = here(d),
    seen = new Set(f.seen)
  const x = (p: number) => fieldWidth / 2 + dx + 16 * (X(p) - X(d.pos))
  const y = (p: number) => fieldHeight / 2 + dy + 16 * (Y(p) - Y(d.pos))
  ctx.fillStyle = '#111327'
  ctx.fillRect(0, 0, fieldWidth, fieldHeight)
  for (const p of seen) {
    ctx.fillStyle = !f.drained && m.flood.has(p) ? '#2799b1' : m.bridges.has(p) ? '#b98367' : '#777199'
    ctx.fillRect(x(p) - 8, y(p) - 8, 16, 16)
  }
  ctx.font = '16px "Jersey 10",monospace'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  function label(pos: number, text: string, color: string) {
    const cy = y(pos) - (pos === d.pos ? 16 : 0)
    ctx.fillStyle = '#241637'
    ctx.fillRect(x(pos) - 8, cy - 8, 16, 16)
    ctx.fillStyle = color
    ctx.fillText(text, x(pos), cy, 16)
  }
  for (const { pos, kind } of m.sites) {
    if (!seen.has(pos) || kind === 'secret' || f.taken.includes(pos)) continue
    const exit = d.complete && pos === m.end && d.level === d.depth - 1
    label(
      pos,
      exit ? 'Exit' : labels[kind],
      exit || ['up', 'down', 'exit'].includes(kind)
        ? '#6dfdd5'
        : kind === 'valve'
          ? '#61bdff'
          : kind === 'merchant'
            ? '#f4b4fd'
            : '#ffce5c'
    )
  }
  for (const pos of f.positions) if (pos && seen.has(pos)) label(pos, '!', '#ff5971')
  ctx.fillStyle = '#241637'
  ctx.fillRect(fieldWidth / 2 - 6, fieldHeight / 2 - 6, 12, 12)
  ctx.fillStyle = '#fffbee'
  ctx.fillRect(fieldWidth / 2 - 4, fieldHeight / 2 - 4, 8, 8)
}

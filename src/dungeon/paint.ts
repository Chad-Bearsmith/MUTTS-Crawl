// Native pixel map. Screen position, lighting and animation have no mechanical effect.
import { vaultGrid } from '../pixels.ts'
import vaultUrl from '../assets/vault.webp'
import kilnUrl from '../assets/kiln.webp'
import { stepImage } from '../world/dress.ts'
import { portraitOrPose } from '../art.ts'
import type { Look } from '../encounters/cast.ts'
import { type Belfry, here, progress, room } from './explore.ts'
import { at, derive, X, Y, stride, type Feature } from './layout.ts'
const sprites = new Map<string, HTMLImageElement>()
function image(url: string) {
  let img = sprites.get(url)
  if (!img) {
    img = new Image()
    img.src = url
    sprites.set(url, img)
  }
  return img
}
const vault = image(vaultUrl),
  kiln = image(kilnUrl)
const icons: Record<Feature, number> = {
  exit: 61,
  down: 51,
  up: 52,
  chest: 53,
  key: 55,
  valve: 56,
  secret: 63,
  merchant: 60,
  bell: 58,
  relic: 59,
  seal: 62,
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
export function paint(
  ctx: CanvasRenderingContext2D,
  d: Belfry,
  looks: Look[],
  dx: number,
  dy: number,
  frame: number,
  variant: boolean,
  style?: Look['style']
) {
  const sheet = d.kiln ? kiln : vault,
    walker = stepImage(d.facing, frame, style)
  const m = here(d),
    f = progress(d),
    seen = new Set(f.seen)
  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = '#121025'
  ctx.fillRect(0, 0, 370, 288)
  if (!sheet.naturalWidth || !walker) return
  function tile(i: number, x: number, y: number) {
    ctx.drawImage(
      sheet,
      (i % vaultGrid[0]) * 16,
      Math.floor(i / vaultGrid[0]) * 16,
      16,
      16,
      x,
      y,
      16,
      16
    )
  }
  const left = 177 + dx,
    top = 136 + dy
  const sx = (p: number) => left + 16 * (X(p) - X(d.pos)),
    sy = (p: number) => top + 16 * (Y(p) - Y(d.pos))
  const cells: number[] = []
  for (let y = -11; y <= 12; y++)
    for (let x = -14; x <= 14; x++) {
      const a = X(d.pos) + x,
        b = Y(d.pos) + y
      if (a < 0 || b < 0 || a >= stride) continue
      const p = at(a, b)
      cells.push(p)
      const t = derive(m.seed, 'ripple/' + p) >>> 8
      tile(16 + (t % 16), sx(p), sy(p))
    }
  ctx.fillStyle = '#0a092966'
  ctx.fillRect(0, 0, 370, 288)
  const lights: number[] = []
  for (const p of cells) {
    const x = sx(p),
      y = sy(p),
      t = derive(m.seed, 'pave/' + p) >>> 8
    if (!seen.has(p)) continue
    const bridge = m.bridges.has(p),
      wet = m.flood.has(p) && !f.drained
    const above = seen.has(p - stride),
      below = seen.has(p + stride)
    if (!above && !bridge) {
      const col = X(p) % 6
      const pillar = col === 0
      tile(40 + (t % 4), x, y - 48)
      tile(pillar ? 48 : col === 3 ? 46 + (t % 2) : 80 + (t % 8), x, y - 32)
      tile(pillar ? 49 : 32 + (t % 8), x, y - 16)
      if (pillar) {
        tile(50, x, y - 25)
        lights.push(p)
      }
    }
    if (!below && !bridge) {
      tile(32 + (t % 5), x, y + 16)
      tile(72 + (t % 8), x, y + 32)
    }
    if (wet) {
      tile(72 + (t % 8), x, y)
      continue
    }
    if (bridge) tile(m.vertical.has(p) ? 45 : 44, x, y)
    else tile(f.drained && t % 4 === 0 ? 64 + ((t >> 4) % 8) : t % 16, x, y)
    if (!above) {
      ctx.fillStyle = '#16112788'
      ctx.fillRect(x, y, 16, 5)
    }
    if (!below) {
      ctx.fillStyle = '#bea4a2'
      ctx.fillRect(x, y + 14, 16, 1)
    }
    for (const sign of [-1, 1]) {
      if (!seen.has(p + sign)) {
        const side = x + (sign === 1 ? 13 : 0)
        ctx.fillStyle = '#151628'
        ctx.fillRect(side, y, 3, 16)
        ctx.fillStyle = '#877d9b'
        ctx.fillRect(side + 1, y, 1, 16)
      }
    }
  }
  // Stepped light bands on the stonework.
  for (const p of lights) {
    for (const radius of [23, 17, 9]) {
      ctx.fillStyle = '#ffc15314'
      ctx.beginPath()
      ctx.arc(sx(p) + 8, sy(p) - 18, radius, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  if (d.moon) {
    ctx.fillStyle = '#3375d335'
    ctx.fillRect(0, 0, 370, 288)
  }
  let overhead: number | undefined
  for (const { pos, kind } of m.sites) {
    if (!seen.has(pos)) continue
    let icon = icons[kind]
    if (f.taken.includes(pos)) {
      if (kind === 'chest') icon = 54
      else continue
    }
    if (kind === 'valve' && f.drained) icon = 57
    if (kind === 'down' && !f.unlocked) icon = 62
    if (d.complete && pos === m.end && d.level === d.depth - 1) icon = 61
    const x = sx(pos),
      y = sy(pos)
    if (kind !== 'secret') {
      ctx.fillStyle = '#18112788'
      ctx.fillRect(x, y + 11, 16, 5)
    }
    if (pos === d.pos || pos === d.pos - stride) overhead = icon
    else tile(icon, x, y - 2)
  }
  function shadow(x: number, y: number) {
    ctx.fillStyle = '#110c20aa'
    ctx.fillRect(x - 3, y + 10, 22, 4)
    ctx.fillRect(x, y + 9, 16, 6)
  }
  for (const [i, p] of f.positions.entries()) {
    if (!p || !seen.has(p)) continue
    const x = sx(p),
      y = sy(p),
      look = looks[i]
    const actor = image(portraitOrPose(look, false))
    shadow(x, y)
    if (actor.naturalWidth) {
      ctx.save()
      if (look.hue) ctx.filter = 'hue-rotate(' + look.hue + 'deg)'
      ctx.drawImage(actor, x - 8, y - 18, 32, 32)
      ctx.restore()
    }
    ctx.fillStyle = '#3c1827'
    ctx.fillRect(x + 4, y - 23, 8, 5)
    ctx.fillStyle = m.spawns[i].kind === 'Skirmish' ? '#f4695d' : '#ffcf5f'
    ctx.fillRect(x + 5, y - 22, 6, 3)
  }
  shadow(177, 136)
  ctx.save()
  if (variant) ctx.filter = 'hue-rotate(168deg)'
  ctx.drawImage(walker, 169, 119)
  ctx.restore()
  // When Rowan would obscure an object, lift its marker above the walker.
  if (overhead !== undefined) {
    ctx.fillStyle = '#131023'
    ctx.fillRect(175, 95, 20, 20)
    ctx.fillRect(182, 115, 6, 2)
    ctx.fillRect(184, 117, 2, 2)
    tile(overhead, 177, 97)
  }
}

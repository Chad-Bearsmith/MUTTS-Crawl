import type { Scout } from '../encounters/Roster.tsx'
import { body } from './type.js'
import type { Journey } from '../journey/journey.ts'
import { area, challenge } from '../world/travel.ts'
import { opponent } from '../dungeon/expedition.ts'
import { here, progress, label } from '../dungeon/explore.ts'
import type { Look } from '../encounters/cast.ts'
import { terrain, worldGrid } from './valley.ts'
import { dungeonGrid, nearest, type Mark } from './navigation.ts'
import { belfryFiles, kilnFiles, hillsFiles, figures } from './masters.ts'
import * as belfry from './belfry.js'
import * as kiln from './kiln.js'
import { scenery } from './ground.ts'

import { modelOf } from '../encounters/cast.ts'
export function grid(j: Journey) {
  return j.dungeon ? dungeonGrid(j.dungeon) : worldGrid(area(j), j.world)
}
export const foot = (j: Journey) => (j.dungeon ?? j.world).foot!
export function usable(j: Journey, o: Mark) {
  const d = j.dungeon
  if (!d || o.kind === 'enemy') return true
  const s = here(d).sites[o.i],
    f = progress(d)
  return !f.taken.includes(s.pos) && !(s.kind === 'valve' && f.drained)
}
export function closest(j: Journey) {
  return nearest(grid(j), foot(j), (o) => usable(j, o))
}
export const names = (j: Journey, o: Mark) =>
  o.kind === 'enemy' ? 'Enemy' : j.dungeon ? label(j.dungeon, o.i) : area(j).sites[o.i].name
export type Hit = {
  o: Mark
  img: HTMLImageElement
  flip: boolean
  x: number
  y: number
  w: number
  h: number
}
type Context = CanvasRenderingContext2D
type Layer = [number, () => void]
export async function load(j: Journey) {
  const d = j.dungeon,
    m = d && here(d)
  const files: Record<string, string> = { ...(!d ? hillsFiles : d.kiln ? kilnFiles : belfryFiles) }
  files.player = figures[j.identity.model][0]
  const groups = new Map<number, Scout[]>()
  const tiers = new Map<number, import('../encounters/run.ts').Run['tiers']>()
  const enemies = new Map<number, Look>()
  for (const o of grid(j).marks) {
    if (o.kind === 'enemy') {
      const run = d ? opponent(j, o.i) : challenge(j, o.i)
      tiers.set(o.i, run.tiers)
      const look = run.cast.enemy0
      if (run.contract.group)
        groups.set(
          o.i,
          Object.entries(run.tiers).map(([id, tier]) => ({ look: run.cast[id], tier }))
        )
      enemies.set(o.i, look)
      files['enemy' + o.i] = figures[modelOf(look)][0]
    } else if (o.kind === 'merchant') files.merchant = figures[m!.sites[o.i].model!][0]
  }
  const images: Record<string, HTMLImageElement> = {}
  const decoded = new Map<string, HTMLImageElement>()
  await Promise.all(
    Object.entries(files).map(async ([k, url]) => {
      let img = decoded.get(url)
      if (!img) {
        img = new Image()
        decoded.set(url, img)
        img.src = url
        await img.decode()
      }
      images[k] = img
    })
  )
  return { images, enemies, groups, tiers }
}
export function painter(
  initial: Journey,
  art: Awaited<ReturnType<typeof load>>,
  fail: (error: ErrorEvent) => void,
  overworld = initial.dungeon ? undefined : area(initial)
) {
  const { images } = art
  const world = overworld && terrain(overworld).m
  const land = world && scenery(world, fail)
  const stone = (initial.dungeon?.kiln ? kiln : belfry).masonry({
    ...images,
    moon: initial.dungeon?.moon,
  })
  let field: ReturnType<typeof stone.field> | undefined
  let ox = 0,
    oy = 0
  let painted: Journey | undefined,
    previousX = -1,
    previousY = -1,
    previousLeft = false
  const hits: Hit[] = []
  const badges: { x: number; y: number; o: Mark }[] = []
  function draw(ctx: Context, j: Journey, x: number, y: number, left: boolean) {
    if (j === painted && x === previousX && y === previousY && left === previousLeft) return true
    const d = j.dungeon,
      g = overworld ? worldGrid(overworld, j.world) : grid(j),
      layers: Layer[] = []
    ctx.imageSmoothingEnabled = false
    if (world) {
      ox = Math.max(0, Math.min(world.width * 64 - 680, x - 340))
      oy = Math.max(0, Math.min(world.height * 64 - 540, y - 316))
      if (!land!.draw(ctx, ox, oy)) return false
    } else {
      ox = x - 340
      oy = y - 348
      if (
        !field ||
        field.ox > ox ||
        field.oy > oy ||
        ox + 680 > field.ox + 1536 ||
        oy + 540 > field.oy + 1280
      )
        field = stone.field(here(d!), ox - 428, oy - 370)
      stone.terrainView(ctx, field, ox, oy, g.drained, layers)
    }
    painted = j
    previousX = x
    previousY = y
    previousLeft = left
    hits.length = badges.length = 0
    function shadow(u: number, v: number, r: number) {
      ctx.fillStyle = '#160f2366'
      for (let i = -6; i <= 5; i++) {
        const w = Math.round(r * Math.sqrt(1 - ((i + 0.5) / 6) ** 2))
        ctx.fillRect(u - w, v + i, 2 * w, 1)
      }
    }
    function stamp(id: string, u: number, v: number, flip = false, o?: Mark) {
      const img = images[id],
        w = img.width,
        h = img.height
      if (o) hits.push({ x: u - (w >> 1), y: v - h, w, h, o, img, flip })
      ctx.save()
      ctx.translate(u, v)
      if (flip) ctx.scale(-1, 1)
      ctx.drawImage(img, -(w >> 1), -h)
      ctx.restore()
    }
    if (world) {
      for (const t of world.woodland) {
        const l = t.ox - ox,
          b = t.oy - oy
        if (l > 680 || l < -160 || b > 540 || b < -160) continue
        layers.push([
          t.y - 10 - oy,
          () => {
            ctx.save()
            ctx.translate(l + (t.flip ? 160 : 0), b)
            if (t.flip) ctx.scale(-1, 1)
            ctx.drawImage(images.trees, 160 * t.type, 0, 160, 160, 0, 0, 160, 160)
            ctx.restore()
          },
        ])
      }
      for (const a of world.markers) {
        if (a.ox - ox > 680 || a.oy - oy > 540 || a.ox - ox < -256 || a.oy - oy < -256) continue
        const o = g.marks.find((s) => s.i === a.i)!
        layers.push([a.y - oy, () => stamp(a.art.id, a.x - ox, a.y + 4 - oy, false, o)])
      }
    }
    const f = d && progress(d)
    for (const o of g.marks) {
      const { kind: k, i } = o,
        u = o.x - ox,
        v = o.y - oy
      if (u < -128 || u > 808 || v < -20 || v > 800 || (!d && k !== 'enemy')) continue
      const empty = d && k !== 'enemy' && f!.taken.includes(here(d).sites[i].pos)
      const id =
        k === 'enemy'
          ? 'enemy' + i
          : k === 'exit'
            ? 'town-exit'
            : k === 'down'
              ? f!.unlocked
                ? 'descent'
                : 'grate'
              : k === 'up'
                ? 'ascent'
                : k === 'secret'
                  ? empty
                    ? 'cache-empty'
                    : 'cache'
                  : k === 'valve'
                    ? f!.drained
                      ? 'wheel-turned'
                      : 'wheel'
                    : k === 'chest' && empty
                      ? 'chest-open'
                      : d?.complete && ['bell', 'seal', 'relic'].includes(k)
                        ? 'town-lift'
                        : k
      const figure = k === 'enemy' || k === 'merchant'
      shadow(u, v, figure ? 30 : Math.min(images[id].width >> 1, 64))
      layers.push([
        o.b - oy,
        () => {
          if (id === 'key' || id === 'relic') {
            stamp('plinth', u, v, false, o)
            if (!empty) stamp(id, u, v - 40, false, o)
          } else stamp(id, u, v + (figure ? 2 : 0), k === 'enemy', o)
        },
      ])
    }
    shadow(x - ox, y - oy, 32)
    layers.push([y - oy, () => stamp('player', x - ox, y - oy + 2, left)])
    layers.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw())
    // A small marker identifies an available interaction without exposing
    // inventory, undiscovered rooms or an Enemy's Skill list.
    const heroX = x - ox,
      heroY = y - oy
    for (const h of hits) {
      const group = h.o.kind === 'enemy' && art.groups.get(h.o.i)
      if (group && h.y + h.h > 0 && h.y < 540) {
        const x = h.x + (h.w >> 1)
        if (x < 0 || x >= 680) continue
        let y = Math.max(2, h.y - 26)
        // The lead can stand immediately below the player. Keep the count
        // on the far side of that sprite instead of covering the player's face.
        if (Math.abs(x - heroX) < 116 && y + 26 > heroY - 126 && y < heroY + 2) {
          const below = h.y + h.h + 2
          y = below <= 512 && below > heroY ? below : Math.max(2, heroY - 154)
        }
        badges.push({ x, y, o: h.o })
        ctx.fillStyle = '#160e20'
        ctx.fillRect(x - 52, y, 104, 26)
        ctx.fillStyle = '#ffcc7a'
        ctx.fillRect(x - 50, y + 2, 100, 22)
        ctx.fillStyle = '#302039'
        ctx.fillRect(x - 48, y + 4, 96, 18)
        ctx.fillStyle = '#ffefd1'
        const glyphs = [...(group.length + ' Enemies')].map(
          (ch) => (body as Record<string, { w: number; rows: number[] }>)[ch]
        )
        let l = x - glyphs.reduce((n, g) => n + g.w + 1, -1)
        for (const g of glyphs) {
          g.rows.forEach((row, k) => {
            for (let i = 0; i < g.w; i++)
              if (row & (1 << (g.w - i - 1))) ctx.fillRect(l + 2 * i, y + 6 + k * 2, 2, 2)
          })
          l += 2 * (g.w + 1)
        }
      }
      if (h.o.kind === 'key' && h.h === images.plinth.height) continue
      if (
        !usable(j, h.o) ||
        h.o.kind === 'enemy' ||
        h.o.kind === 'vista' ||
        h.o.kind === 'town' ||
        h.o.kind === 'dungeon'
      )
        continue
      if (!d || !progress(d).seen.includes(here(d).sites[h.o.i].pos)) continue
      const l = h.x + (h.w >> 1),
        top = h.y - 9
      for (let r = 6; r > 0; r -= 2) {
        ctx.fillStyle = r === 6 ? '#1c1026' : r === 4 ? '#ffa952' : '#fff1aa'
        for (let v = -r; v <= r; v++)
          ctx.fillRect(l - r + Math.abs(v), top + v, 2 * (r - Math.abs(v)) + 1, 1)
      }
    }
    return true
  }
  // Transparent corners must pass through to the terrain. Resolve frontmost
  // first using exactly the draw order and orientation from this frame.
  const masks = new WeakMap<HTMLImageElement, Uint8ClampedArray>()
  function hit(x: number, y: number) {
    const badge = badges.findLast((b) => Math.abs(x - b.x) < 52 && y >= b.y && y < b.y + 26)
    if (badge) return badge.o
    return hits.findLast((h) => {
      const u = x - h.x,
        v = y - h.y
      if (u < 0 || u >= h.w || v < 0 || v >= h.h) return false
      let pixels = masks.get(h.img)
      if (!pixels) {
        const a = document.createElement('canvas')
        a.width = h.w
        a.height = h.h
        const g = a.getContext('2d')!
        g.drawImage(h.img, 0, 0)
        pixels = g.getImageData(0, 0, h.w, h.h).data
        masks.set(h.img, pixels)
      }
      return pixels[(v * h.w + (h.flip ? h.w - u - 1 : u)) * 4 + 3] !== 0
    })?.o
  }
  return { draw, close: () => land?.close(), hit, point: (x: number, y: number) => [x + ox, y + oy] }
}

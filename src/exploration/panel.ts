import { cssColor, panelPalette, statusColors } from '../../scripts/sprites/palette.ts'
import { drawCompactPortrait } from '../../scripts/sprites/portrait.ts'
import { X, Y } from '../dungeon/layout.ts'
import { here, progress, room } from '../dungeon/explore.ts'
import { area } from '../world/travel.ts'
import { terrain } from './valley.ts'
import { px, py } from './navigation.ts'
import type { Journey } from '../journey/journey.ts'
import { figures } from './masters.ts'
import { body, title } from './type.js'
import type { load } from './scene.ts'

type Face = Record<string, { rows: number[]; w: number }>
export const buttons = [
  [8, 167, 124, 20],
  [9, 191, 46, 31],
  [9, 228, 46, 31],
  [85, 191, 22, 20],
  [109, 215, 22, 20],
  [85, 239, 22, 20],
  [61, 215, 22, 20],
  [85, 215, 22, 20],
]
export const actions = ['Party', 'Menu', 'North', 'East', 'South', 'West', 'Stop']
export function panel(
  c: CanvasRenderingContext2D,
  j: Journey,
  art: Awaited<ReturnType<typeof load>>,
  action: string
) {
  const d = j.dungeon,
    theme = d ? (d.kiln ? 'Sunken-Kiln' : 'Flooded-Belfry') : 'Windmill-Hills'
  const { primary, secondary, edge, jewels, backing } = panelPalette(theme)
  const gold = 0xffcc7a,
    cream = 0xffefd1,
    ink = 0x160e20
  c.imageSmoothingEnabled = false
  c.drawImage(art.images.leather, 0, 0, 280, 540)
  c.save()
  c.scale(2, 2)
  function rect(x: number, y: number, w: number, h: number, color: number) {
    c.fillStyle = cssColor(color)
    c.fillRect(x, y, w, h)
  }
  function box(x: number, y: number, w: number, h: number, line: number, fill: number) {
    rect(x + 1, y, w - 2, h, line)
    rect(x, y + 1, w, h - 2, line)
    rect(x + 1, y + 1, w - 2, h - 2, fill)
  }
  function gem(x: number, y: number, r: number, color: number) {
    for (let i = -r; i <= r; i++) {
      const w = r - Math.abs(i)
      rect(x - w, y + i, w * 2 + 1, 1, ink)
      if (w) rect(x - w + 1, y + i, w * 2 - 1, 1, color)
    }
    rect(x, y - 1, 1, 1, cream)
  }
  function text(s: string, x: number, y: number, color = cream, big = false, max = 118, align = 0.5) {
    let font: Face = big ? title : body
    const shape = (ch: string) => font[ch] ?? (body as Face)[ch] ?? (body as Face)['?']
    const width = (v: string) => [...v].reduce((n, ch) => n + shape(ch).w + 1, -1)
    if (width(s) > max) font = body
    if (width(s) > max) {
      while (s && width(s + '...') > max) s = s.slice(0, -1)
      s += '...'
    }
    const origin = Math.round(x - align * width(s))
    for (const p of [1, 0]) {
      let left = origin
      for (const ch of s) {
        const glyph = shape(ch)
        glyph.rows.forEach((bits, k) => {
          for (let i = 0; i < glyph.w; i++)
            if (bits & (1 << (glyph.w - i - 1))) rect(left + i + p, y + k + p, 1, 1, p ? ink : color)
        })
        left += glyph.w + 1
      }
    }
  }
  for (const x of [3, 134]) {
    rect(x, 1, 3, 268, ink)
    rect(x + 1, 2, 1, 266, edge[3])
    for (let y = 4; y < 267; y += 5) rect(x + 1, y, 1, 2, edge[1])
  }
  for (const y of [1, 24, 266]) {
    rect(4, y, 132, 3, ink)
    rect(4, y + 1, 132, 1, edge[4])
    for (const x of [5, 134]) gem(x, y + 1, 3, jewels[1])
  }
  text(theme.replaceAll('-', ' '), 70, 8, gold, true)
  const u = j.party.field[0]
  const [, sx, sy] = figures[j.identity.model]
  c.setTransform(1, 0, 0, 1, 0, 0)
  drawCompactPortrait(c, art.images.player, 54, theme, { x: 18, sx, sy })
  c.scale(2, 2)
  text(j.identity.name, 49, 30, cream, true, 80, 0)
  box(49, 42, 81, 8, ink, 0x4c2b43)
  rect(50, 43, Math.min(79, Math.round((79 * u.damage) / u.threshold)), 6, 0xca5458)
  text(u.damage + ' / ' + u.threshold, 90, 53, cream, false, 80)
  box(8, 64, 124, 14, ink, backing[0])
  const wealth = String(j.party.wealth)
  text(
    u.damage ? 'Wounded' : 'Not Wounded',
    12,
    67,
    u.damage ? statusColors.wounded : statusColors.healthy,
    false,
    62,
    0
  )
  text(wealth + (wealth.length > 3 ? '' : ' Wealth'), 128, 67, statusColors.wealth, false, 54, 1)
  box(8, 82, 124, 81, edge[4], backing[0])
  if (d) {
    const m = here(d),
      f = progress(d),
      known = new Set(f.seen)
    text(room(d)?.name ?? 'Passage', 70, 87)
    const dot = (p: number) => [15 + Math.floor(X(p) * 1.52), 99 + Math.floor(Y(p) * 1.14)]
    for (const p of known) {
      const [x, y] = dot(p)
      rect(x, y, 2, 2, m.flood.has(p) && !f.drained ? 0x336899 : backing[1])
    }
    for (const t of m.sites)
      if (known.has(t.pos) && !f.taken.includes(t.pos)) {
        const [x, y] = dot(t.pos)
        gem(x, y, 2, t.pos === m.end || t.pos === m.start ? 0x88ede0 : gold)
      }
    const [x, y] = dot(d.pos)
    gem(x, y, 3, cream)
    text('Floor ' + (d.level + 1) + ' / ' + d.depth, 70, 152, gold)
  } else {
    const m = area(j),
      dot = (p: number) => [10 + 2 * X(p), 85 + 2 * Y(p)]
    rect(10, 85, 120, 76, 0x62633c)
    for (const [set, color] of [
      [m.trees, 0x394933],
      [m.water, 0x22545c],
      [m.roads, 0xd1a069],
    ] as const) {
      for (const p of set) {
        const [x, y] = dot(p)
        rect(x, y, 2, 2, color)
      }
    }
    m.sites.forEach((s, i) => {
      if (j.world.cleared.includes(i)) return
      const marker = terrain(m).m.markers.find((a) => a.i === i)
      const [x, y] = marker
        ? [10 + Math.round(marker.x / 32), 85 + Math.round(marker.y / 32)]
        : dot(s.pos)
      if (s.type === 'enemy') {
        rect(x - 1, y - 2, 1, 6, ink)
        rect(x, y - 2, 4, 3, ink)
        rect(x, y - 1, 3, 1, 0xee6849)
      } else gem(x, y, s.type === 'vista' ? 2 : 3, s.type === 'town' ? 0x88ede0 : gold)
    })
    gem(10 + Math.round(px(j.world.foot!) / 32), 85 + Math.round(py(j.world.foot!) / 32), 4, cream)
  }
  buttons.forEach(([x, y, w, h], i) => {
    const p = i ? secondary : primary
    box(x, y, w, h, ink, p[0])
    box(x + 1, y + 1, w - 2, h - 2, i ? edge[2] : edge[4], p[2])
    rect(x + 3, y + 2, w - 6, 1, p[4])
    rect(x + 3, y + h - 3, w - 6, 1, p[1])
    if (i <= 2) text(i ? actions[i - 1] : action, x + w / 2, y + (i ? 12 : 5), cream, !i, w - 9)
    else if (i === 7) rect(x + 7, y + 6, 8, 8, 0xffac82)
    else {
      c.save()
      c.translate(x + w / 2, y + h / 2)
      c.rotate(((i - 3) * Math.PI) / 2)
      for (const p of [1, 0]) {
        const tone = p ? ink : gold
        for (let n = 0; n < 6; n++) rect(-n + p, n - 5 + p, 2 * n + 1, 1, tone)
        rect(-2 + p, 1 + p, 5, 4, tone)
      }
      c.restore()
    }
  })
  c.restore()
}

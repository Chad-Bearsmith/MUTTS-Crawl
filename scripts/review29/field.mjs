// Standalone walking study. All review controls stay outside the Journey.
import { journey } from '../../src/journey/journey.ts'
import { district } from '../../src/world/atlas.ts'
import { area } from '../../src/world/travel.ts'
import { tile } from '../../src/world/scale.ts'
import { load, painter } from '../../src/exploration/scene.ts'
import { worldGrid, departure } from '../../src/exploration/valley.ts'
import {
  inReach,
  px,
  py,
  step,
  pass,
  node,
  nearest,
  travelPath,
} from '../../src/exploration/navigation.ts'
import { chart } from '../../src/exploration/panel.ts'
import { body, title } from '../../src/exploration/type.js'
import { fitScreen } from '../../src/pixels.ts'
const $ = (s) => document.querySelector(s)
const canvas = $('canvas'),
  ctx = canvas.getContext('2d')
const field = document.createElement('canvas')
field.width = 680
field.height = 540
const scene = field.getContext('2d')
const ink = '#160e20',
  paper = '#ffefd1',
  gold = '#ffcc7a',
  mint = '#88ede0'
ctx.imageSmoothingEnabled = false
let seed = 17,
  crossing = -1,
  town = 0,
  overview = false
let map,
  g,
  hero,
  view,
  art,
  n,
  x,
  y,
  left = false,
  busy = false,
  held = -1,
  route = [],
  dirty = true,
  last = 0
function label(text, cx, cy, color = paper, large = false) {
  const face = large ? title : body
  const glyph = [...text].map((s) => face[s] ?? body[s] ?? body['?'])
  const w = glyph.reduce((n, a) => n + a.w + 1, -1)
  if (large && w > 124) return label(text, cx, cy, color, false)
  for (const v of [2, 0]) {
    let l = cx - w + v
    ctx.fillStyle = v ? ink : color
    for (const a of glyph) {
      a.rows.forEach((row, j) => {
        for (let i = 0; i < a.w; i++)
          if (row & (1 << (a.w - i - 1))) ctx.fillRect(l + 2 * i, cy + j * 2 + v, 2, 2)
      })
      l += (a.w + 1) * 2
    }
  }
}
function rect(x, y, w, h, c) {
  ctx.fillStyle = c
  ctx.fillRect(x, y, w, h)
}
function box(x, y, w, h, c, edge) {
  rect(x + 2, y, w - 4, h, ink)
  rect(x, y + 2, w, h - 4, ink)
  rect(x + 2, y + 2, w - 4, h - 4, edge)
  rect(x + 4, y + 4, w - 8, h - 8, c)
}
const colors = { enemy: '#ff8862', town: mint, dungeon: gold, vista: '#d3c2ff' }
function drawMap(ox, oy, l, t, w, h, scale) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(ox, oy, w * scale, h * scale)
  ctx.clip()
  ctx.drawImage(chart(map), l, t, w, h, ox, oy, w * scale, h * scale)
  function point(u, v, r, color) {
    const mx = ox + ((u >> 6) - l) * scale,
      my = oy + ((v >> 6) - t) * scale
    for (let i = -r; i <= r; i++) {
      const a = r - Math.abs(i)
      rect(mx - a, my + i, 2 * a + 1, 1, ink)
      if (a > 0) rect(mx - a + 1, my + i, 2 * a - 1, 1, color)
    }
  }
  for (const o of g.marks)
    point(o.x, o.y, o.kind === 'enemy' ? 2 : o.kind === 'vista' ? 3 : 5, colors[o.kind])
  point(x, y, 8, paper)
  ctx.restore()
}
function panel() {
  rect(680, 0, 280, 540, ink)
  ctx.drawImage(art.images.leather, 684, 4, 272, 532)
  box(690, 10, 260, 50, '#273e36', '#cca36b')
  label(district(map, tile(x >> 6, y >> 6)), 820, 25, gold, true)
  box(694, 72, 252, 164, '#455332', gold)
  drawMap(
    700,
    78,
    Math.max(0, Math.min(264, (x >> 6) - 60)),
    Math.max(0, Math.min(180, (y >> 6) - 38)),
    120,
    76,
    2
  )
  const mark = nearest(g, n)
  label(
    mark
      ? mark.kind === 'enemy'
        ? art.enemies.get(mark.i).name
        : map.sites[mark.i].name
      : 'Seed ' + seed,
    820,
    250,
    mint
  )
  const names = [
    overview ? 'Return to Field' : 'World Map',
    'Next Town',
    map.atlas.bridges.length ? 'Next Crossing' : 'Next Dungeon',
    'Next Seed',
  ]
  for (let i = 0; i < 4; i++) {
    const y = 280 + i * 52
    box(696, y, 248, 46, i ? '#394438' : '#22555a', i ? '#8e8258' : gold)
    rect(701, y + 4, 238, 2, i ? '#80865a' : '#528482')
    label(names[i], 820, y + 14, paper, true)
  }
  label('Arrows / WASD / Tap', 820, 502, gold)
}
function stop() {
  held = -1
  route = []
}
function showTown(id) {
  stop()
  town = id
  n = departure(map, { ...hero.world, town })
  x = px(n)
  y = py(n)
  left = false
  dirty = true
  overview = false
}
// Review jumps use the actual approach, with the same collision as a walk.
function nextCrossing() {
  stop()
  const spans = map.atlas.bridges
  if (spans.length) {
    crossing = (crossing + 1) % spans.length
    const [a, b] = spans[crossing]
    n = node(a - 96, b)
  } else {
    const doors = map.sites.filter((s) => s.type === 'dungeon')
    crossing = (crossing + 1) % doors.length
    const p = doors[crossing].pos
    n = node((p % map.width) * 64 + 32, Math.floor(p / map.width) * 64 + 32)
  }
  x = px(n)
  y = py(n)
  left = false
  dirty = true
  overview = false
}
function loading() {
  rect(0, 0, 960, 540, '#181525')
  label('Drawing the Map...', 480, 256, gold, true)
}
async function build() {
  if (busy) return
  busy = true
  stop()
  loading()
  await new Promise((r) => setTimeout(r, 30))
  view?.close()
  hero = journey(seed, 0)
  art = await load(hero)
  map = area(hero)
  g = worldGrid(map, hero.world)
  view = painter(
    hero,
    art,
    (e) => {
      throw e
    },
    map
  )
  crossing = -1
  showTown(0)
  busy = false
  dirty = true
}
function draw(time) {
  requestAnimationFrame(draw)
  let move = Math.min(50, time - last) * 0.36
  last = time
  if (busy || canvas.hidden || document.hidden) return
  if (overview) {
    if (!dirty) return
    rect(0, 0, 680, 540, '#191827')
    label('Eight Regions', 340, 47, gold, true)
    label('Seed ' + seed + '    /    384 x 256', 340, 90)
    box(142, 132, 396, 268, ink, gold)
    drawMap(148, 138, 0, 0, 384, 256, 1)
    ;['town', 'dungeon', 'vista', 'enemy'].forEach((v, i) =>
      label(['Town', 'Dungeon', 'Landmark', 'Enemy'][i], 130 + 140 * i, 428, colors[v])
    )
    label('Tap the map to move to the nearest town', 340, 478)
    panel()
    dirty = false
    return
  }
  while (move > 0) {
    if (x === px(n) && y === py(n)) {
      const q = held < 0 ? route.shift() : n + step[held]
      if (q === undefined || !pass(g, q)) break
      n = q
    }
    const dx = px(n) - x,
      dy = py(n) - y
    if (dx) left = dx < 0
    const k = Math.min(move, Math.abs(dx) + Math.abs(dy))
    x += Math.sign(dx) * k
    y += Math.sign(dy) * k
    move -= k
    if (Math.abs(px(n) - x) < 1e-6) x = px(n)
    if (Math.abs(py(n) - y) < 1e-6) y = py(n)
    dirty = true
  }
  if (dirty && view.draw(scene, hero, Math.round(x), Math.round(y), left)) {
    ctx.drawImage(field, 0, 0)
    panel()
    dirty = false
  }
}
function toggle() {
  stop()
  overview = !overview
  dirty = true
}
canvas.onpointerdown = (e) => {
  if (busy || canvas.hidden) return
  const b = canvas.getBoundingClientRect(),
    u = ((e.clientX - b.left) * 960) / b.width,
    v = ((e.clientY - b.top) * 540) / b.height
  if (u >= 680) {
    if (u >= 700 && u < 940 && v >= 78 && v <= 230) return toggle()
    if (u < 696 || u > 944 || v < 280 || (v - 280) % 52 > 46) return
    switch (Math.floor((v - 280) / 52)) {
      case 0:
        return toggle()
      case 1:
        return showTown((town + 1) % 16)
      case 2:
        return nextCrossing()
      case 3:
        seed++
        return build()
    }
    return
  }
  if (overview) {
    if (u >= 148 && u < 532 && v >= 138 && v < 394) {
      const distance = (o) => Math.hypot(o.x / 64 - u + 148, o.y / 64 - v + 138)
      showTown(g.marks.filter((o) => o.kind === 'town').sort((a, b) => distance(a) - distance(b))[0].i)
    }
    return
  }
  stop()
  const o = view.hit(Math.floor(u), Math.floor(v)),
    dest = node(...view.point(u, v))
  if (o || pass(g, dest)) route = travelPath(g, n, (q) => (o ? inReach(q, o) : dest === q))
}
const keys = ['arrowup', 'arrowright', 'arrowdown', 'arrowleft', 'w', 'd', 's', 'a']
onkeydown = (e) => {
  if (busy || canvas.hidden) return
  const k = e.key.toLowerCase(),
    i = keys.indexOf(k)
  if (k === 'm' || (k === 'escape' && overview)) {
    if (!e.repeat) toggle()
    return
  }
  if (i >= 0 && !overview) {
    e.preventDefault()
    route = []
    held = i % 4
  }
}
onkeyup = (e) => {
  if (keys.indexOf(e.key.toLowerCase()) % 4 === held) held = -1
}
onblur = stop
function resize() {
  const d = devicePixelRatio,
    f = fitScreen(innerWidth, innerHeight, d)
  canvas.hidden = !!f.blocked
  $('p').hidden = !canvas.hidden
  if (!canvas.hidden)
    Object.assign(canvas.style, {
      width: (960 * f.scale) / d + 'px',
      height: (540 * f.scale) / d + 'px',
      top: f.top / d + 'px',
      left: f.left / d + 'px',
    })
}
onresize = resize
resize()
requestAnimationFrame(draw)
build()

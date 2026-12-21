// Journey generation rulings in docs/GENERATION.md.
// Walk the game's collision graph, including the actual destination footprints.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { atlas } from '../../src/world/atlas.ts'
import { width, height, ty, tx } from '../../src/world/scale.ts'
import { terrain, worldGrid, departure } from '../../src/exploration/valley.ts'
import { node, inReach, step, pitch } from '../../src/exploration/navigation.ts'

assert(pitch === width * 8)
const samples = Number(process.argv[2] ?? 32)
const capacity = width * height * 64,
  queue = new Int32Array(capacity),
  seen = new Uint16Array(capacity),
  target = new Uint8Array(capacity)
const counts = { maps: 0, stops: 0, roadTiles: 0, departures: 0 }
const times = {},
  hashes = new Set()
const record = (key, value) => (times[key] ??= []).push(value)
let serial = 0
function regionSizes(m) {
  const { districts } = m.atlas,
    reached = new Uint8Array(districts.length)
  for (let r = 0; r < 8; r++) {
    const first = districts.indexOf(r)
    let end = 1
    assert(first >= 0)
    reached[first] = 1
    queue[0] = first
    for (let i = 0; i < end; i++) {
      const p = queue[i]
      for (const q of [p + width, p - width, p + 1, p - 1]) {
        if (districts[q] !== r || reached[q] || Math.abs(tx(p) - tx(q)) > 1) continue
        reached[q] = 1
        queue[end++] = q
      }
    }
    record('regionTiles', end)
  }
  assert(reached.every(Boolean), 'disconnected region')
}
function measure(m, phase, seed) {
  const start = performance.now()
  const w = { town: 0, cleared: [] },
    g = worldGrid(m, w),
    t = terrain(m)
  record('buildGridMs', performance.now() - start)
  const loc = (i) => JSON.stringify({ seed, phase, i, site: m.sites[i]?.name })
  const cells = g.cells
  counts.maps++
  target.fill(0)
  assert.equal(g.cells.length, capacity)
  const exits = Array.from({ length: 16 }, (_, town) => departure(m, { town, cleared: [] }))
  for (const o of g.marks) {
    const code = o.kind === 'town' ? o.i + 1 : o.kind === 'enemy' ? 17 : o.kind === 'dungeon' ? 18 : 19
    if (code === 17) {
      for (let x = o.x - 32; x <= o.x + 32; x += 8)
        for (let y = o.y - 16; y <= o.y; y += 8) assert(t.cells[node(x, y)], 'Wet encounter ' + loc(o.i))
    }
    for (let y = o.t - 70; y <= o.b + 70; y += 8)
      for (let x = o.l - 72; x <= o.r + 72; x += 8) {
        const p = node(x, y)
        if (cells[p] && inReach(p, o)) target[p] = code
      }
  }
  // One full flood verifies that every site, road center and departure
  // can be reached without starting a battle. Each edge works both ways.
  for (let town = 0; town < 16; town++) {
    serial++
    const from = exits[town]
    assert.equal(target[from], town + 1, 'town door ' + loc(town))
    let front = 0,
      end = 1,
      distance = 0,
      found = 0
    queue[0] = from
    seen[from] = serial
    while (front < end) {
      const last = end
      while (front < last) {
        const p = queue[front++],
          code = target[p]
        if (code && code !== town + 1) {
          const bit = code < 17 ? 1 : code === 17 ? 2 : code === 18 ? 4 : 8
          if (!(found & bit)) {
            if (!found) record(phase + '.first', distance / 45)
            record(
              phase + '.' + (['', 'town', 'enemy', '', 'dungeon'][bit] ?? 'landmark'),
              distance / 45
            )
            found |= bit
          }
        }
        for (let k = 0; k < 4; k++) {
          const q = p + step[k]
          if (cells[q] && seen[q] !== serial) {
            seen[q] = serial
            queue[end++] = q
          }
        }
      }
      distance++
      if (town !== 0 && found === 15) break
    }
    assert.equal(found & 7, 7, loc(town))
    counts.departures++
    if (town === 0) {
      for (const a of exits) assert.equal(seen[a], serial)
      for (const o of g.marks) {
        let n = 0
        for (let y = o.t - 70; y <= o.b + 70; y += 8)
          for (let x = o.l - 72; x <= o.r + 72; x += 8) {
            const p = node(x, y)
            if (seen[p] === serial && inReach(p, o)) n++
          }
        assert(n > 0, 'No route ' + loc(o.i))
        counts.stops++
      }
      for (const p of m.roads) {
        assert.equal(
          seen[node(tx(p) * 64 + 32, ty(p) * 64 + 32)],
          serial,
          'Road at ' + tx(p) + ',' + ty(p) + ' seed ' + seed + ' ' + phase
        )
        counts.roadTiles++
      }
      record(phase + '.farthest', (distance - 1) / 45)
      record(phase + '.accessible', end)
    }
  }
}
for (let seed = 0; seed < samples; seed++) {
  const a = atlas(seed),
    b = atlas(seed, 16),
    c = atlas(seed, 0, [], 1)
  const fingerprint = (m) =>
    createHash('sha256')
      .update(JSON.stringify([m.sites, m.atlas.bridges, [...m.trees], [...m.roads]]))
      .update(m.atlas.districts)
      .update(m.atlas.depth)
      .digest('hex')
  const hash = fingerprint(a)
  assert.equal(hash, fingerprint(atlas(seed)))
  assert(!hashes.has(hash))
  hashes.add(hash)
  regionSizes(a)
  for (const m of [b, c]) {
    assert.deepEqual(m.atlas, a.atlas)
    assert.deepEqual(m.roads, a.roads)
    assert.deepEqual(m.trees, a.trees)
    assert.deepEqual(
      m.sites.filter((s) => s.type !== 'dungeon'),
      a.sites.filter((s) => s.type !== 'dungeon')
    )
  }
  assert.deepEqual(a.sites, b.sites.slice(0, a.sites.length))
  for (const [m, phase] of [
    [c, 'one'],
    [a, 'two'],
    [b, 'four'],
  ])
    measure(m, phase, seed)
  if (seed % 4 === 3) console.error(seed + 1, 'maps tested at each density')
}
console.log(JSON.stringify({ samples, counts }))
for (const [key, vs] of Object.entries(times)) {
  vs.sort((a, b) => a - b)
  console.log(
    key,
    vs.length,
    ...[0, 0.5, 0.9, 1].map((q) => +vs[Math.round(q * (vs.length - 1))].toFixed(2))
  )
}

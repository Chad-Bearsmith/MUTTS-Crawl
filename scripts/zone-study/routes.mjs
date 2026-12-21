import { sample } from './sample.mjs'
// Overlay first-visit geography on the census. Flood gates affect which
// spawns can actually be reached with water up. Ignore fights en route,
// patrols, death and player pathfinding. These are scenarios, not telemetry.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { discover } from '../../src/dungeon/explore.ts'
import { derive, directions } from '../../src/dungeon/layout.ts'
import { plan, atBattle, sources, candidates, pools } from './catalog.mjs'
const dir = '.artifacts/frequency/'
const read = (name) =>
  readFileSync(dir + name + '.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((x) => JSON.parse(x))
const sites = [0, 128].flatMap((k) => read('sites-' + k))
const fights = [0, 1, 2, 3].flatMap((k) => read('fights-' + k))
const sampled = sites.filter((s) => s.id !== 'clear' && sample(s.seed))
const key = (s) => [s.origin, s.site, s.seed, s.id, s.pattern].join('/')
assert.deepEqual(sampled.map(key).sort(), fights.map(key).sort())
const matched = new Map(fights.map((f) => [key(f), f]))
assert.equal(matched.size, fights.length)
const passable = (m) => {
  const seen = new Set([m.start])
  for (const pos of seen)
    for (const d of directions) if (m.ground.has(pos + d) && !m.flood.has(pos + d)) seen.add(pos + d)
  return seen
}
const visits = Map.groupBy(
  sites.filter((s) => s.where !== 'world'),
  (s) => s.origin + '/' + s.site
)
const projected = {}
function count(name, rows) {
  const s = (projected[name] ??= {
    visits: 0,
    fights: 0,
    active: 0,
    interactive: 0,
    one: 0,
    inter: 0,
    repeat: 0,
  })
  s.visits++
  s.fights += rows.length
  const active = rows.filter((id) => id !== 'clear'),
    inter = active.filter((id) => sources[id].interactable)
  s.active += active.length
  s.interactive += inter.length
  s.one += Number(active.length > 0)
  s.inter += Number(inter.length > 0)
  s.repeat += Number(active.length > new Set(active).size)
}
for (const rows of visits.values()) {
  const { origin, site, place } = rows[0]
  const kiln = place === 'Sunken Kiln'
  const seed = site >= 12 ? derive(origin, 'entrance/' + site) : kiln ? derive(origin, 'kiln') : origin
  const moon = !kiln && derive(seed, 'moon/0') % 4 === 0
  const d = discover(seed, 0, moon, 100)
  const reach = d.maps.map(passable)
  for (const s of rows) {
    const spawn = d.maps[s.floor].spawns[s.index]
    assert.equal(s.seed, spawn.seed)
    assert.equal(s.guardian, spawn.guardian)
    s.gated = !reach[s.floor].has(spawn.pos)
    assert(!s.guardian || !s.gated)
    s.early = atBattle(s, s.gated).id
    s.dry = atBattle(s, true).id
    if (matched.has(key(s))) matched.get(key(s)).gated = s.gated
  }
  const required = rows.filter((s) => s.guardian)
  count(
    'guardians',
    required.map((s) => s.id)
  )
  count(
    'guardiansBellFirst',
    required.map((s) => (s.goal === 'bell' ? s.dry : s.id))
  )
  count(
    'allDry',
    rows.map((s) => s.dry)
  )
  count(
    'allLate',
    rows.map((s) => s.early)
  )
  count(
    'beforeWheel',
    rows.filter((s) => !s.gated).map((s) => s.id)
  )
  count(
    'allLateDepth' + d.depth,
    rows.map((s) => s.early)
  )
  for (const band of [125, 175]) {
    // Solo geometry only. Real guardian selection and floors, no assumed
    // progression, identical first-generation seeds across power bands.
    const higher = discover(seed, 0, moon, band)
    const draws = higher.maps.flatMap((m) =>
      m.spawns
        .filter((e) => e.guardian)
        .map((e) => plan(place, e.seed, { mandatory: true, opposingColumns: 1 }).id)
    )
    count('guards' + band, draws)
  }
}
const weights = {}
for (const field of Object.keys(pools)) {
  weights[field] = []
  for (const opposingColumns of [1, 2, 3, 4, 5]) {
    const list = candidates(field, { opposingColumns })
    weights[field].push(1 - list[0].weight / list.reduce((sum, x) => sum + x.weight, 0))
  }
}
for (const s of sites) if (s.where === 'world') s.early = s.dry = s.id
const save = (file, data) =>
  writeFileSync(dir + file + '.jsonl', data.map((r) => JSON.stringify(r) + '\n').join(''))
save('census', sites)
save('paired', fights)
writeFileSync(dir + 'routes.json', JSON.stringify({ projected, weights }, null, 2) + '\n')
console.table(projected)
console.log({
  sites: sites.length,
  visits: visits.size,
  gated: sites.filter((s) => s.gated).length,
  untestable: fights.filter((s) => s.gated && s.id === 'water').length,
})

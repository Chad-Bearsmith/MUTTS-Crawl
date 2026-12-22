// Review 29 • real commands through the Journey. See docs/GENERATION.md
// (generation and regeneration) and Reviews 11 and 20 (encounter locks).
import assert from 'node:assert/strict'
import { journey, advance, encode, restore, slot } from '../../src/journey/journey.ts'
import { visit, use, approach } from '../play-route.ts'
import { clearBelfry, fightGuardian } from '../belfry.ts'
import { area, challenge, nearestTown } from '../../src/world/travel.ts'
import { district } from '../../src/world/atlas.ts'
import { worldGrid } from '../../src/exploration/valley.ts'
import { pass, node, step, travelPath, inReach } from '../../src/exploration/navigation.ts'
import { trailSeed, repopulate } from '../../src/world/region.ts'
import { arrivalsFor, tx, ty } from '../../src/world/scale.ts'
import { validGroup } from '../../src/encounters/groups.ts'
import { budget } from '../../src/rules/creation.ts'
import { fixture } from '../review27/fixtures.mjs'
assert.equal(slot, 'journey-v17')
const send = (j, type) => advance(j, { type })
function resume(j) {
  const raw = encode(j)
  const copy = restore(raw)
  assert.equal(encode(copy), raw)
  assert.deepEqual(copy.world, j.world)
  assert.deepEqual(copy.dungeon, j.dungeon)
  assert.deepEqual(copy.residents, j.residents)
  return copy
}
// Use the second draft for the two clearances under the v10 Enemy rules.
let j = journey(17, 1)
assert.throws(() => restore(encode(j).replace(slot, 'journey-v29b-study')))
assert.equal(new Set(j.residents.flatMap((o) => Object.values(o))).size, 48)
assert(!j.residents.some((o) => Object.values(o).includes(j.identity.model)))
const world = area(j)
const previous = challenge(j, 68).contract
const survivor = challenge(j, 69).contract
const old = worldGrid(world, j.world)
const foe = old.marks.find((o) => o.i === 68)
const root = node(foe.x, foe.y)
assert(!pass(old, root))
const trial = visit(j, 68)
const fled = send(trial, 'flee')
assert.equal(fled.world.town, nearestTown(trial))
assert.deepEqual(challenge(resume(fled), 68).contract, previous)
j = fightGuardian(trial)
assert.deepEqual(j.world.cleared, [68])
assert(pass(worldGrid(world, j.world), root))
assert(!pass(old, root))
j = visit(resume(j), 0)
const first = visit(j, 16)
const retreat = use(first, 0)
assert.deepEqual(retreat.world.cleared, [68])
assert.equal(retreat.world.completions, 0)
assert.notEqual(visit(retreat, 16).dungeon.maps[0].seed, first.dungeon.maps[0].seed)
for (let n = 0; n < 2; n++) {
  j = clearBelfry(visit(send(j, 'townRest'), 16 + n))
  assert(j.training)
  // Replay the same legal history up to the lift. Accepting the return
  // cannot award another refill, including when resumed during the visit.
  let before = journey(j.seed, j.choice)
  for (const a of j.history.slice(0, -1)) before = advance(before, a)
  assert(before.dungeon.complete)
  assert.equal(before.world.completions, n + 1)
  j = advance(resume(before), j.history.at(-1))
  assert.equal(j.world.completions, n + 1)
  assert.equal(j.world.epochs[68], 1)
  assert.deepEqual(challenge(j, 69).contract, survivor)
  assert.notDeepEqual(challenge(j, 68).contract, previous)
  assert(!pass(worldGrid(area(j), j.world), root))
  assert.equal(area(j).sites.length, 160 + n)
  j = advance(j, { type: 'training', train: [] })
  while (j.party.pending || j.party.phase === 'improve')
    j = advance(j, j.party.pending ? { type: 'upgrade' } : { type: 'improve', skill: j.party.marks[0] })
}
j = resume(j)
const arrived = visit(j, 160)
assert(arrived.dungeon)
assert.equal(use(arrived, 0).world.completions, 2)
console.log(
  'Journey 17: fled, defeated Enemy 68, retreated, cleared Belfry and Kiln, resumed before both lifts and entered the new dungeon.'
)
// Exercise all eight districts in one continuous Journey, including towns,
// stories, returns, a distant battle and native route input. No teleporting.
let road = journey(13, 0)
const districts = new Set()
for (const id of [0, 2, 4, 6, 14, 12, 10, 8, 0]) {
  road = visit(road, id)
  assert.equal(road.world.town, id)
  assert.equal(road.place, 'town')
  const districtName = district(area(road), road.world.pos)
  districts.add(districtName)
}
assert.equal(districts.size, 8)
road = resume(road)
const walk = road.history.reduce((n, a) => n + (a.type === 'stride' ? (a.count ?? 1) : 0), 0)
console.log('Journey 13:', walk, 'steps through 8 regions and home,', encode(road).length, 'bytes')
const read = approach(advance(road, { type: 'explore', native: true }), 32)
assert.equal(encode(read), encode(advance(read, { type: 'interact', index: 32 })))
const remote = visit(read, 159)
assert.equal(send(remote, 'flee').world.town, nearestTown(remote))
assert.equal(encode(resume(remote)), encode(remote))
const g = worldGrid(area(read), read.world)
for (const o of g.marks.filter((o) => o.i === 32 || o.i === 0)) {
  let p = read.world.foot
  for (const next of travelPath(g, p, (n) => inReach(n, o))) {
    assert(step.includes(next - p) && pass(g, next))
    p = next
  }
  assert(inReach(p, o))
}
// Refill stress uses fixed BP fixtures, not claimed player progression.
const caps = [100, 125, 150, 175, 200, 225, 250, 275, 300]
const builds = caps.map((bp, k) => fixture(k, bp))
let groups = 0,
  specialists = 0,
  refills = 0
const packages = new Set()
for (let seed = 0; seed < 8; seed++) {
  let w = journey(seed, 0).world
  const seen = new Set()
  for (let n = 1; n <= 72; n++) {
    const k = Math.floor((n - 1) / 8)
    const cleared = Array.from({ length: 12 }, (_, i) => 64 + ((n - 1) % 8) * 12 + i)
    const next = repopulate({ ...w, cleared }, seed, builds[k])
    assert.equal(next.completions, n)
    assert.equal(arrivalsFor(n), Math.min(16, n >> 1))
    for (let i = 64; i < 160; i++) {
      if (!cleared.includes(i)) {
        for (const field of ['tiers', 'epochs', 'groups', 'rivals'])
          assert.equal(w[field][i], next[field][i])
        continue
      }
      const draw = trailSeed(seed, i, next.epochs[i])
      assert.equal(next.epochs[i], n)
      assert(!seen.has(draw))
      seen.add(draw)
      assert(budget(next.tiers[i]).limit <= caps[k])
      packages.add(next.tiers[i])
      if (next.groups[i]) {
        groups++
        assert(validGroup(next.tiers[i], next.groups[i]))
        assert(!next.rivals[i])
      }
      if (next.rivals[i]) specialists++
      refills++
    }
    w = next
  }
  const m = area({ world: w, seed })
  assert.equal(m.sites.length, 176)
  for (let i = 0; i < 8; i++) {
    const sites = m.sites.filter((s) => m.atlas.districts[s.pos] === i)
    for (const [type, count] of [
      ['town', 2],
      ['vista', 4],
      ['dungeon', 4],
      ['enemy', 12],
    ])
      assert.equal(sites.filter((s) => s.type === type).length, count)
  }
}
console.log({ clears: 576, refills, groups, specialists, tiers: packages.size })

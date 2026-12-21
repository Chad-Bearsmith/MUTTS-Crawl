import { journey, encode, advance } from '../../src/journey/journey.ts'
import { parseSave } from '../../src/journey/saves.ts'
import { visit, use, approach } from '../play-route.ts'
import { here, progress, gate } from '../../src/dungeon/explore.ts'
import { dungeonGrid, paths, center, step, nearest } from '../../src/exploration/navigation.ts'
import { stock } from '../../src/journey/goods.ts'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
const dir = '.artifacts/review34/'
mkdirSync(dir, { recursive: true })
function checkpoint(name, j) {
  const raw = encode(j)
  const copy = parseSave(raw)
  assert.equal(encode(copy), raw)
  assert.deepEqual(copy.dungeon, j.dungeon)
  writeFileSync(dir + name + '.json', raw)
  console.log(name, j.seed, j.dungeon?.level, raw.length)
  return copy
}
const b = visit(journey(32, 0), 16)
const k = visit(journey(6, 0), 17)
for (const [base, j] of [
  ['Belfry', b],
  ['Kiln', k],
]) {
  checkpoint(base, j)
  const beside = approach(j, 3)
  assert.equal(nearest(dungeonGrid(beside.dungeon), beside.dungeon.foot).kind, 'valve')
  checkpoint(base + '-wheel', beside)
  const m = here(j.dungeon),
    g = dungeonGrid(j.dungeon)
  const edge = new Set([...m.flood].map(center))
  const { route } = paths(g, j.dungeon.foot, (n) => step.some((s) => g.cells[n + s] === 2))
  assert(edge.size && route.length)
  let edgeState = j
  for (const next of route)
    edgeState = advance(edgeState, { type: 'walk', dir: step.indexOf(next - edgeState.dungeon.foot) })
  checkpoint(base + '-water', edgeState)
  checkpoint(base + '-vault', approach(use(j, 3), 4))
}
const guard = approach(use(use(b, 2), 3), 1)
assert.match(gate(guard.dungeon), /guardian/)
checkpoint('Belfry-guard', guard)
// Full return trip to verify trading, water and depleted Downtime survive stairs.
let j = visit(journey(0, 0), 16)
const trader = here(j.dungeon).sites[5]
assert.equal(trader.kind, 'merchant')
const wares = stock(trader.seed, 0, false, j.party)
const buy = wares.findIndex((w) => w.price <= j.party.wealth)
assert(buy >= 0)
j = advance(approach(j, 5), { type: 'useSite', index: 5, buy })
const funds = j.party.wealth
j = use(use(use(j, 3), 4), 2)
j = checkpoint('Belfry-stairs', approach(j, 1))
for (let i = 0; i < 2; i++) {
  j = advance(j, { type: 'beginCamp' })
  j = advance(j, { type: 'endCamp' })
}
j = use(j, 1)
assert.equal(j.dungeon.level, 1)
j = advance(j, { type: 'beginCamp' })
j = advance(j, { type: 'endCamp' })
assert.throws(() => advance(j, { type: 'beginCamp' }), /No Downtime/)
j = checkpoint('Belfry-return', use(j, 0))
const f = progress(j.dungeon)
assert(
  f.key &&
    f.drained &&
    f.unlocked &&
    f.sold.includes(buy) &&
    f.taken.includes(here(j.dungeon).sites[4].pos)
)
assert.equal(j.dungeon.scenes, 3)
assert.throws(() => advance(approach(j, 5), { type: 'useSite', index: 5, buy }), /Choose available/)
assert(j.party.wealth >= funds)
const left = use(j, 0)
assert.equal(left.place, 'town')
assert(!left.training && !left.world.completions)
assert.equal(left.party.wealth, j.party.wealth)
const again = visit(left, 16)
assert.notEqual(again.dungeon.maps[0].seed, j.dungeon.maps[0].seed)
assert.equal(again.dungeon.scenes, 0)
assert.equal(progress(again.dungeon).sold.length, 0)
assert(!progress(again.dungeon).drained)
console.log(
  'Returned with the purchase, stopped a fourth scene, and reached a fresh floor after retreat.'
)

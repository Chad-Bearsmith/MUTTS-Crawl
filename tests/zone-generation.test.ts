import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  journey,
  advance,
  encode,
  restore,
  regionalGenerator,
  currentGenerator,
  townStock,
} from '../src/journey/journey.ts'
import { challenge, area } from '../src/world/travel.ts'
import { repopulate } from '../src/world/region.ts'
import { opponent } from '../src/dungeon/expedition.ts'
import { battleZones } from '../src/encounters/zonePlan.ts'
import { sources } from '../src/encounters/zones.ts'
import { approach, use, visit } from '../scripts/play-route.ts'
import { earnedRemoval } from '../scripts/zone-study/earned.ts'

test('Themed visits · drain the flooded floor without redrawing its roster or another floor', () => {
  const before = visit(journey(0, 0), 16)
  const d = before.dungeon!
  assert.equal(d.family?.theme, 'Haunted Bells')
  assert.deepEqual(d.family.pool, ['reply', 'echo'])
  const wet = opponent(before, 1)
  assert(wet.combat.state.environments['Drowned Choir'])
  const dry = restore(encode(use(before, 3)))
  assert.deepEqual(dry.dungeon!.family, d.family)
  assert.deepEqual(opponent(dry, 1).combat.state.environments, {})
  assert.deepEqual(opponent(dry, 1).cast, wet.cast)
  assert.equal(d.floors[0].drained, false)
  assert.equal(dry.dungeon!.floors[1].drained, false)
  assert.deepEqual(
    dry.dungeon!.maps.map((m) => m.spawns.map((e) => e.terrain)),
    d.maps.map((m) => m.spawns.map((e) => e.terrain))
  )
  const next = visit(use(dry, 0), 16)
  assert.equal(next.dungeon!.family!.visit, 1)
  assert.deepEqual(restore(encode(next)).dungeon!.family, next.dungeon!.family)
})
test('Terrain persists through town changes, inspection and replacement of a different Enemy', () => {
  const j = journey(11, 0)
  const terrain = j.world.terrain!
  assert.equal(terrain.length, area(j).sites.length)
  const before = challenge(j, 92)
  const changed = visit(j, 1)
  assert.deepEqual(challenge(changed, 92).combat.state.environments, before.combat.state.environments)
  assert.equal(changed.world.terrain![92]!.place, 'Ember Foundry')
  const refill = repopulate({ ...j.world, cleared: [93] }, j.seed, j.party.build)
  assert.equal(refill.terrain![92], terrain[92])
  assert.notEqual(refill.terrain![93], terrain[93])
  assert.equal(refill.terrain![93]!.place, terrain[93]!.place)
  const sites = j.world.terrain!.flatMap((p, i) => (p ? [i] : []))
  for (const i of sites) {
    const p = terrain[i]!
    if (j.world.rivals[i]?.skills.some((s) => s.name === 'Scalding Vent')) {
      assert(p.id !== 'clear' && sources[p.id].effects.some((e) => e.kind === 'Bane'))
    }
  }
  const extra = { ...j.party.build, independent: Array(3).fill({}) }
  assert.deepEqual(battleZones(terrain[92]!, extra), {})
  assert.deepEqual(battleZones(terrain[92]!, j.party.build), before.combat.state.environments)
})
test('Earned Unweave · removing a shared Bane survives export without changing the next encounter', () => {
  const j = earnedRemoval()
  const index = j.battle!.next.options.findIndex(
    (o) => o.skill?.name === 'Unweave' && o.target === 'Cinder Vent'
  )
  assert(index >= 0)
  const result = advance(j, { type: 'pick', index: { index, remove: [0] } })
  const raw = encode(result)
  assert.equal(JSON.parse(raw).generator, currentGenerator)
  assert(!raw.includes('Cinder Vent'))
  const copy = restore(raw)
  const actual = copy.battle!.combat.state.environments['Cinder Vent']
  assert.deepEqual(actual.zones, [2, 4])
  assert.deepEqual(
    actual.effects.map((e) => e.label),
    ['Hinder X']
  )
  assert.equal(actual.effects[0].x, 'Action')
  assert.deepEqual(copy.battle!.log, result.battle!.log)
  assert.equal(challenge(j, 93).combat.state.environments['Sparking Flue'].effects.length, 2)
  assert.equal(encode(copy), raw)
})
test('0.8.18 regional history · preserve the original shelf, Mist battle and recorded indexes', () => {
  const j = journey(11, 0, undefined, undefined, regionalGenerator)
  assert.equal(j.world.terrain, undefined)
  assert.notEqual(townStock(j)[2].skill.name, 'Unweave')
  const d = visit(j, 16)
  const begun = advance(approach(d, 0, true), { type: 'engage', index: 0 })
  const played = advance(begun, { type: 'pick', index: 0 })
  const copy = restore(encode(played))
  assert.equal(JSON.parse(encode(copy)).generator, regionalGenerator)
  assert(copy.battle!.combat.state.environments.Mist)
  assert.equal(copy.dungeon!.family, undefined)
  assert.deepEqual(copy.battle!.next, played.battle!.next)
  assert.equal(encode(copy), encode(played))
})

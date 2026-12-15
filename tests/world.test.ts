import { test } from 'node:test'
import assert from 'node:assert/strict'
import { valley, route, near, townSeed } from '../src/world/region.ts'
import { area } from '../src/world/travel.ts'
import { pick } from '../scripts/policy.ts'
import { directions, distance } from '../src/dungeon/layout.ts'
import { discoverEntries, empty } from '../src/journey/discoveries.ts'
import { models, journey, advance, restore, encode, type Journey } from '../src/journey/journey.ts'
import { stock } from '../src/journey/goods.ts'
import { clearBelfry, enterDungeon, visitSite } from '../scripts/belfry.ts'
import { finished } from '../src/rules/combat.ts'

function approach(j: Journey, index: number) {
  const m = area(j)
  for (const p of route(m, j.world.pos, m.sites[index].pos).slice(0, -1))
    j = advance(j, { type: 'stride', dir: directions.indexOf(p - j.world.pos) })
  assert.equal(near(j.world, m), index)
  return j
}
function visit(j: Journey, index: number) {
  return advance(approach(j, index), { type: 'interact', index })
}
test('Both banks, two bridges and all destinations are reachable without fighting', () => {
  for (let i = 0; i < 256; i++) {
    const seed = Math.imul(16843009, i) >>> 0
    {
      const m = valley(seed)
      assert.deepEqual(
        m.sites
          .filter((s) => s.type === 'enemy')
          .map((s) => s.kind)
          .sort(),
        ['Elite', 'Skirmish', 'Skirmish', 'Skirmish']
      )
      const from = m.sites[0].pos
      const connected = new Set([from])
      for (const p of connected) for (const d of directions) if (m.land.has(p + d)) connected.add(p + d)
      assert.deepEqual(connected, m.land)
      for (const t of m.sites) {
        assert.ok(connected.has(t.pos), seed + ' ' + t.name)
        assert.ok(
          m.sites.every((q) => q === t || distance(t.pos, q.pos) > 2),
          seed + ' ' + t.name
        )
      }
      if (m.width === 60) assert.equal([...m.water].filter((p) => m.roads.has(p)).length, 10)
    }
  }
})
test('Retired wardrobe options cannot be set at creation or through save replay', () => {
  const original = journey(15, 1)
  assert.throws(() => journey(15, 1, { name: 'Rowan', model: 'Mariner' }))
  const data = JSON.parse(encode(original))
  data.history.push({ type: 'dress', style: { hair: 0, body: 1, dye: 2, trim: 0 } })
  assert.throws(() => restore(JSON.stringify(data)))
  const renamed = journey(15, 1, { name: 'Fern', model: 'Rowan' })
  const reach = (j: Journey) => visit(advance(advance(j, { type: 'townRest' }), { type: 'explore' }), 1)
  const x = reach(renamed)
  assert.equal(x.world.town, 1)
  assert.deepEqual(x.party, reach(original).party)
  assert.equal(restore(encode(x)).looks.player.name, 'Fern')
})
test('Travel commands validate distance and movement, never roll hidden combat, persist sights and town markets', () => {
  const j = journey(18, 0)
  const start = advance(j, { type: 'explore' })
  assert.throws(() => advance(start, { type: 'interact', index: 3 }))
  assert.throws(() => advance(start, { type: 'stride', dir: 0, count: 80 }))
  assert.throws(() => advance(start, { type: 'stride', dir: -1 }))
  assert.throws(() => advance(start, { type: 'townRest' }))
  assert.throws(() => advance(start, { type: 'enter' } as never))
  assert.throws(() => advance(start, { type: 'buy', index: 1 }))
  let x = visit(start, 4)
  x = visit(x, 4)
  assert.deepEqual(x.world.found, [0])
  x = visit(x, 1)
  assert.equal(stock(townSeed(j.seed, 1), 0, true)[2].skill.name, 'Fire Crook')
  x = advance(x, { type: 'buy', index: 1 })
  assert.throws(() => advance(x, { type: 'buy', index: 1 }))
  x = visit(advance(x, { type: 'explore' }), 0)
  assert.equal(x.world.town, 0)
  assert.deepEqual(x.sold, [4])
  assert.equal(x.attempts, 0)
  assert.deepEqual(restore(encode(x)), x)
})
test('The Kiln uses a distinct layout, resets on departure and grants Training on clear', () => {
  const j = journey(34, 0)
  let x = visit(advance(j, { type: 'explore' }), 3)
  assert.ok(x.dungeon?.kiln)
  assert.notEqual(
    x.dungeon.maps[0].seed,
    visit(advance(j, { type: 'explore' }), 2).dungeon!.maps[0].seed
  )
  assert.deepEqual(restore(encode(x)), x)
  const back = advance(x, { type: 'useSite', index: 0 })
  assert.ok(!back.training && !back.dungeon)
  assert.notEqual(
    visit(advance(back, { type: 'explore' }), 3).dungeon?.maps[0].seed,
    x.dungeon.maps[0].seed
  )
  x = clearBelfry(x)
  assert.equal(x.training, true)
  assert.equal(x.earnings, 0)
  assert.deepEqual(restore(encode(x)), x)
})
test('An optional wilderness Skirmish resolves once, stays cleared and banks earnings in either town', () => {
  let j = advance(journey(2, 0), { type: 'explore' })
  const index = area(j).sites.findIndex((s) => s.name === 'Skirmish')
  j = visit(j, index)
  assert.equal(Object.keys(j.battle!.tiers).length, 1)
  assert.ok(j.battle!.stage)
  assert.deepEqual(restore(encode(j)), j)
  while (!finished(j.battle!.combat)) {
    const os = j.battle!.next.options
    assert.ok(j.battle!.picks.length < 100)
    const o = pick(j.battle!)
    j = advance(j, { type: 'pick', index: os.indexOf(o) })
  }
  j = advance(j, { type: 'finish' })
  if (j.offer) j = advance(j, { type: 'reward', accept: false })
  assert.equal(j.place, 'world')
  assert.equal(j.earnings, 10)
  assert.ok(discoverEntries(empty, j).achievements.includes('First Victory'))
  assert.throws(() => advance(j, { type: 'interact', index }))
  for (const i of [0, 1]) {
    const back = visit(j, i)
    assert.equal(back.earnings, 0)
    assert.equal(back.party.wealth, 110)
    assert.deepEqual(back.world.cleared, [index])
    assert.deepEqual(restore(encode(back)), back)
  }
})

test('Creation keys preserve identity across combat and replay without changing the rolls', () => {
  const original = journey(3, 0)
  const index = area(original).sites.findIndex((s) => s.type === 'enemy')
  const control = visitSite(original, index)
  assert.equal(new Set(models).size, 8)
  for (const model of models) {
    const character = journey(3, 0, { name: ' Fern ', model })
    const away = visitSite(character, index)
    assert.deepEqual(away.party, original.party)
    assert.deepEqual(away.battle!.combat, control.battle!.combat)
    assert.equal(away.battle!.cast.player.name, 'Fern')
    assert.equal(away.battle!.cast.player.form.name, model)
    const saved = restore(encode(away))
    assert.deepEqual(saved, away)
    assert.deepEqual(saved.identity, { name: 'Fern', model })
  }
})

test('Wilderness and dungeon discoveries are repeatable records and grant no unlocks', () => {
  const fresh = journey(2, 0)
  const sight = visitSite(fresh, 4)
  const encounter = visitSite(
    sight,
    area(sight).sites.findIndex((s) => s.type === 'enemy')
  )
  const before = encode(encounter)
  const journal = discoverEntries(empty, encounter)
  assert.ok(journal.achievements.includes(area(sight).sites[4].name))
  assert.deepEqual(journal.creatures, [encounter.battle!.cast.enemy0.form.name])
  assert.ok(journal.tags.length)
  assert.deepEqual(discoverEntries(journal, restore(before)), journal)
  assert.equal(encode(encounter), before)
  const inside = enterDungeon(sight)
  const more = discoverEntries(journal, inside)
  assert.ok(more.rooms.length)
  assert.deepEqual(more.creatures, journal.creatures)
  assert.deepEqual(inside.party, fresh.party)
})

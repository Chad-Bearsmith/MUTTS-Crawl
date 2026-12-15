import { test } from 'node:test'
import assert from 'node:assert/strict'
import { valley, village, route, near, townSeed } from '../src/world/region.ts'
import { area } from '../src/world/travel.ts'
import { presets } from '../src/world/style.ts'
import { directions, distance } from '../src/dungeon/layout.ts'
import { journey, advance, restore, encode, scout, type Journey } from '../src/journey/journey.ts'
import { stock } from '../src/journey/goods.ts'
import { clearBelfry } from '../scripts/belfry.ts'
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
    for (const m of [valley(seed), village(seed, 0), village(seed, 1)]) {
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
test('All presets change only presentation and persist through Rest, travel, combat and replay', () => {
  const j = journey(15, 1)
  const expected = scout(j, 'Beacon')
  for (const style of Object.values(presets)) {
    let x = advance(j, { type: 'dress', style })
    x = advance(x, { type: 'townRest' })
    const battle = scout(x, 'Beacon')
    assert.deepEqual(battle.combat, expected.combat)
    assert.deepEqual(battle.cast.player.style, style)
    assert.deepEqual(battle.cast.enemy0, expected.cast.enemy0)
    x = visit(advance(x, { type: 'explore' }), 1)
    assert.equal(x.world.town, 1)
    assert.equal(x.place, 'town')
    assert.deepEqual(restore(encode(x)), x)
    assert.deepEqual(x.looks.player.style, style)
  }
  assert.throws(() => advance(j, { type: 'dress', style: { ...presets.Rowan, hair: 10 } }))
})
test('Travel commands validate distance and movement, never roll hidden combat, persist sights and town markets', () => {
  const j = journey(18, 0)
  const start = advance(j, { type: 'explore' })
  assert.throws(() => advance(start, { type: 'interact', index: 3 }))
  assert.throws(() => advance(start, { type: 'stride', dir: 0, count: 80 }))
  assert.throws(() => advance(start, { type: 'stride', dir: -1 }))
  assert.throws(() => advance(start, { type: 'townRest' }))
  assert.throws(() => advance(start, { type: 'enter' }))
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
  assert.notEqual(x.dungeon.maps[0].seed, advance(j, { type: 'enter' }).dungeon!.maps[0].seed)
  assert.deepEqual(restore(encode(x)), x)
  const back = advance(x, { type: 'useSite', index: 0 })
  assert.ok(!back.training && !back.dungeon)
  assert.notEqual(
    advance(back, { type: 'enter', kiln: true }).dungeon?.maps[0].seed,
    x.dungeon.maps[0].seed
  )
  x = clearBelfry(x)
  assert.equal(x.training, true)
  assert.equal(x.earnings, 0)
  assert.deepEqual(restore(encode(x)), x)
})
test('An optional wilderness Beacon resolves once, stays cleared and banks earnings in either town', () => {
  let j = advance(journey(2, 0), { type: 'explore' })
  const index = area(j).sites.findIndex((s) => s.name === 'Beacon')
  j = visit(j, index)
  assert.equal(Object.keys(j.battle!.tiers).length, 1)
  assert.ok(j.battle!.stage)
  assert.deepEqual(restore(encode(j)), j)
  while (!finished(j.battle!.combat)) {
    const {
      combat: c,
      next: { options: os },
    } = j.battle!
    assert.ok(j.battle!.picks.length < 100)
    const goal = c.objectives[0]
    const o =
      os.find((o) => o.cmd.type === 'deploy' && goal.kind === 'task' && o.cmd.zone === goal.zone) ??
      os.find((o) => o.cmd.type === 'task') ??
      os.find((o) => o.cmd.type === 'pass') ??
      os.find((o) => o.cmd.type === 'end') ??
      os[0]
    j = advance(j, { type: 'pick', index: os.indexOf(o) })
  }
  j = advance(j, { type: 'finish' })
  if (j.offer) j = advance(j, { type: 'reward', accept: false })
  assert.equal(j.place, 'world')
  assert.equal(j.earnings, 10)
  assert.throws(() => advance(j, { type: 'interact', index }))
  for (const i of [0, 1]) {
    const back = visit(j, i)
    assert.equal(back.earnings, 0)
    assert.equal(back.party.wealth, 110)
    assert.deepEqual(back.world.cleared, [index])
    assert.deepEqual(restore(encode(back)), back)
  }
})

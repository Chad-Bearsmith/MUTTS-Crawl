import { test } from 'node:test'
import assert from 'node:assert/strict'
import { valley, route, near, townSeed } from '../src/world/region.ts'
import { area } from '../src/world/travel.ts'
import { pick } from '../scripts/policy.ts'
import { directions, distance } from '../src/dungeon/layout.ts'
import { readBestiary, recordCreatures } from '../src/journey/bestiary.ts'
import { models, advance, restore, encode, type Journey } from '../src/journey/journey.ts'
import { valleyJourney as journey } from '../scripts/valley-fixture.ts'
import { townResidents } from '../src/journey/characters.ts'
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
        ['Skirmish', 'Skirmish', 'Skirmish', 'Skirmish']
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
test('Landmarks offer repeatable stories without a visit record, reward or save command', () => {
  const start = advance(journey(14, 0), { type: 'explore' })
  for (const [i, site] of area(start).sites.entries()) {
    if (site.type !== 'vista') continue
    const arrived = approach(start, i)
    assert.equal(distance(arrived.world.pos, site.pos), 1)
    assert.equal('found' in arrived.world, false)
    assert.deepEqual(arrived.party, start.party)
    assert.equal(arrived.battle, undefined)
    assert.deepEqual(recordCreatures([], arrived.battle), [])
    assert.deepEqual(restore(encode(arrived)), arrived)
    const read = advance(arrived, { type: 'interact', index: i })
    assert.equal(read.message, site.story)
    assert.deepEqual(read.world, arrived.world)
    assert.deepEqual(recordCreatures([], read.battle), [])
    assert.equal(encode(read), encode(arrived))
    assert.deepEqual(advance(read, { type: 'interact', index: i }), read)
    const replay = JSON.parse(encode(arrived))
    replay.history.push({ type: 'interact', index: i })
    assert.throws(() => restore(JSON.stringify(replay)))
  }
})

test('Walking past a landmark and back preserves only movement in replay', () => {
  let j = advance(journey(14, 0), { type: 'explore' })
  const m = area(j)
  const orchard = m.sites[4]
  for (const p of route(m, j.world.pos, orchard.pos + 2))
    j = advance(j, { type: 'stride', dir: directions.indexOf(p - j.world.pos) })
  const west = directions.indexOf(-1)
  const across = advance(j, { type: 'stride', dir: west, count: 4 })
  assert.equal(across.world.pos, orchard.pos - 2)
  assert.deepEqual(recordCreatures([], across.battle), [])
  assert.deepEqual(restore(encode(across)), across)
  let steps = j
  for (let i = 0; i < 4; i++) steps = advance(steps, { type: 'stride', dir: west })
  assert.deepEqual(steps, across)
  const back = advance(across, { type: 'stride', dir: directions.indexOf(1), count: 4 })
  assert.deepEqual(recordCreatures([], back.battle), [])
  assert.deepEqual(restore(encode(back)), back)
  assert.throws(() => restore(JSON.stringify({ ...JSON.parse(encode(back)), version: 'journey-v7' })))
})

test('Travel commands validate distance and movement, never roll hidden combat, leave landmarks untracked and persist town markets', () => {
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
  assert.deepEqual(recordCreatures([], x.battle), [])
  x = visit(x, 1)
  const tool = stock(townSeed(j.seed, 1), 0, true, x.party)[2].skill
  assert.ok(tool.labels.includes('Fire') && tool.labels.includes('Attack'))
  assert.match(tool.name, /^Fire /)
  x = advance(x, { type: 'buy', index: 1 })
  assert.throws(() => advance(x, { type: 'buy', index: 1 }))
  x = visit(advance(x, { type: 'explore' }), 0)
  assert.equal(x.world.town, 0)
  assert.deepEqual(x.sold, [4])
  assert.equal('attempts' in x, false)
  assert.deepEqual(restore(encode(x)), x)
})
test('The Kiln uses a distinct layout, resets on departure and grants Training on clear', () => {
  // Recorded 0.8.11 purchases and decisions use the original Journey generator.
  const j = journey(34, 0, undefined, true)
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
  x = clearBelfry(visit(advance(back, { type: 'explore' }), 3))
  assert.equal(x.training, true)
  assert.equal(x.earnings, 0)
  assert.deepEqual(restore(encode(x)), x)
})
test('An optional wilderness Skirmish resolves once, stays cleared and banks earnings in either town', () => {
  let j = advance(journey(0, 1), { type: 'explore' })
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
  assert.equal('elites' in j, false)
  assert.equal(j.wins, 1)
  assert.throws(() => advance(j, { type: 'interact', index }))
  for (const i of [0, 1]) {
    const back = visit(j, i)
    assert.equal(back.earnings, 0)
    assert.equal(back.party.wealth, 110)
    assert.deepEqual(back.world.cleared, [index])
    assert.deepEqual(restore(encode(back)), back)
  }
})

test('Town roles draw distinct models from the full roster, excluding the player', () => {
  const seen = new Set<string>()
  for (const model of models) {
    for (let seed = 0; seed < 64; seed++) {
      const towns = townResidents(seed, model)
      const cast = towns.flatMap((town) => [town.market, town.fusion, town.flaws])
      assert.equal(new Set([model, ...cast]).size, 7)
      for (const key of cast) seen.add(key)
    }
  }
  assert.deepEqual(seen, new Set(models))
})

test('Town residents persist across travel and reload. Dungeon traders use the remaining cast', () => {
  const identity = { name: 'Fern', model: 'P72' }
  const start = journey(1, 0, identity)
  const towns = start.residents
  assert.deepEqual(towns, journey(1, 2, { ...identity, name: 'Kit' }).residents)
  assert.notDeepEqual(towns, journey(2, 0, identity).residents)
  assert.equal('residents' in JSON.parse(encode(start)), false)
  const back = visitSite(visitSite(start, 1), 0)
  assert.deepEqual(restore(encode(back)).residents, towns)
  for (const entrance of [2, 3]) {
    const inside = visitSite(back, entrance)
    const traders = inside.dungeon!.maps.flatMap((map) =>
      map.sites.filter((site) => site.kind === 'merchant').map((site) => site.model)
    )
    assert.equal(traders.length, entrance === 2 ? 3 : 1)
    const used = new Set([identity.model, ...towns.flatMap((town) => Object.values(town))])
    for (const model of traders) {
      assert.ok(model && models.includes(model) && !used.has(model))
      used.add(model)
    }
    assert.deepEqual(restore(encode(inside)), inside)
    assert.deepEqual(advance(inside, { type: 'useSite', index: 0 }).residents, towns)
  }
})

test('Creation keys preserve identity across combat and replay without changing the rolls', () => {
  const original = journey(3, 0)
  const index = area(original).sites.findIndex((s) => s.type === 'enemy')
  const control = visitSite(original, index)
  assert.equal(new Set(models).size, 72)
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

test('Only encountered creature forms enter the Bestiary, once and without affecting play', () => {
  const fresh = journey(2, 0)
  const sight = visitSite(fresh, 4)
  const encounter = visitSite(
    sight,
    area(sight).sites.findIndex((s) => s.type === 'enemy')
  )
  const before = encode(encounter)
  const creatures = recordCreatures([], encounter.battle)
  assert.deepEqual(creatures, [encounter.battle!.cast.enemy0.form.name])
  assert.equal(recordCreatures(creatures, restore(before).battle), creatures)
  assert.equal(encode(encounter), before)
  const inside = enterDungeon(sight)
  assert.equal(recordCreatures(creatures, inside.battle), creatures)
  assert.ok(inside.dungeon!.floors[0].seen.length)
  assert.equal('visited' in inside.dungeon!.floors[0], false)
  assert.deepEqual(inside.party, fresh.party)
  const old = { creatures, rooms: ['A'], tags: ['B'], achievements: ['C'] }
  assert.deepEqual(readBestiary(JSON.stringify(old)), creatures)
  assert.throws(() => readBestiary('{"creatures":[42]}'))
})

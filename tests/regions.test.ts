// Review 29b · one replay format, separate seeded geography for v4 and v5.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  journey,
  advance,
  encode,
  restore,
  currentGenerator,
  valleyGenerator,
} from '../src/journey/journey.ts'
import { parseSave } from '../src/journey/saves.ts'
import { area } from '../src/world/travel.ts'
import { district } from '../src/world/atlas.ts'
import { regions, tile } from '../src/world/scale.ts'
import { townName, townSeed } from '../src/world/region.ts'
import { stock } from '../src/journey/goods.ts'
import { px, py } from '../src/exploration/navigation.ts'
import { visit } from '../scripts/play-route.ts'

test('New Journey · each of eight regions opens with both dungeon themes and gains one entrance per wave', () => {
  const j = journey(17, 0)
  assert.equal(JSON.parse(encode(j)).generator, currentGenerator)
  const m = area(j)
  assert.deepEqual([m.width, m.height, m.sites.length], [384, 256, 160])
  assert.equal(j.world.pos, m.sites[0].pos)
  const cast = j.residents.flatMap((roles) => Object.values(roles))
  assert.equal(new Set(cast).size, 48)
  assert(!cast.includes(j.identity.model))
  for (const [completions, extras] of [
    [0, 0],
    [1, 0],
    [2, 1],
    [16, 8],
    [40, 16],
  ]) {
    const next = area({ ...j, world: { ...j.world, completions } })
    assert.equal(next.sites.length, m.sites.length + extras)
    assert.deepEqual(next.sites.slice(0, m.sites.length), m.sites)
    assert.equal(next.atlas, m.atlas)
    for (const region of regions) {
      const here = next.sites.filter((s) => district(next, s.pos) === region)
      const doors = here.filter((s) => s.type === 'dungeon')
      assert.deepEqual(
        doors.slice(0, 2).map((s) => s.kiln),
        [false, true]
      )
      if (extras % 8 === 0) assert.equal(doors.length, 2 + extras / 8)
      assert.equal(here.filter((s) => s.type === 'town').length, 2)
      assert.equal(here.filter((s) => s.type === 'enemy').length, 12)
      assert.equal(here.filter((s) => s.type === 'vista').length, 4)
    }
  }
})

test('Same seed · alternating existing and regional saves preserves paths, markets and visit IDs', () => {
  const seed = 13
  const old = journey(seed, 0, undefined, undefined, valleyGenerator)
  const fresh = journey(seed, 0)
  const legacy = visit(old, 1)
  const remote = visit(fresh, 7)
  assert.equal(remote.world.town, 7)
  assert.equal(district(area(remote), remote.world.pos), 'Westering')
  assert.equal(remote.world.pos, tile(px(remote.world.foot!) >> 6, py(remote.world.foot!) >> 6))
  for (const j of [legacy, remote, legacy]) {
    const { town, regional } = j.world
    assert.equal(area(j).width, town === 1 ? 60 : 384)
    assert.equal(townName(seed, town, regional), area(j).sites[town].name)
    const item = stock(townSeed(seed, town, regional), 0, !!(town % 2), j.party)[1]
    const purchased = advance(j, { type: 'buy', index: 1 })
    assert.equal(j.party.wealth - purchased.party.wealth, item.price)
    assert.deepEqual(purchased.sold, [3 * town + 1])
    assert.throws(() => advance(purchased, { type: 'buy', index: 1 }))
    const raw = encode(purchased)
    assert.equal(JSON.parse(raw).generator, town === 1 ? valleyGenerator : currentGenerator)
    assert.deepEqual(parseSave(raw), purchased)
    assert.equal(encode(restore(raw)), raw)
    assert.throws(() => restore(raw.replace('journey-v17', 'journey-v29b-study')))
  }
})

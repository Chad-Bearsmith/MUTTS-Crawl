// Designer Reviews 19–21. A group consumes one eligible solo slot.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  formations,
  validGroup,
  worldGroup,
  placeDungeonGroup,
  rewardTier,
} from '../src/encounters/groups.ts'
import { decodeState, encodeState } from '../src/journey/direct.ts'
import { playAction, payout, journey } from '../src/journey/journey.ts'
import { budget, enemyPackages, type EnemyPackage } from '../src/rules/creation.ts'
import { canFlee } from '../src/rules/combat.ts'
import { pick } from '../scripts/policy.ts'
import { repopulate } from '../src/world/region.ts'
import { challenge, area } from '../src/world/travel.ts'
import { discover, here, progress } from '../src/dungeon/explore.ts'
import { choose, targets, exact } from '../src/encounters/targets.ts'
import { expedition } from '../src/encounters/generate.ts'

test('Groups · thresholds use the rolled slot and the unrounded midpoint in every tier', () => {
  for (const tier of enemyPackages) {
    const roll = budget(tier).limit
    const site = { seed: 8, tier }
    assert.deepEqual(formations(site, roll - 0.01), [])
    assert.deepEqual(formations({ ...site, guardian: true }, 300), [])
    assert.deepEqual(formations({ ...site, rival: {} }, 300), [])
    if (roll === 100) {
      assert.deepEqual(formations(site, 300), [])
      continue
    }
    const lengths = (power: number) => formations(site, power).map((t) => t.members.length)
    if (roll % 50 === 25) {
      assert.deepEqual(lengths(roll + 12.49), [2])
      assert.deepEqual(lengths(roll + 12.5), [2, 3, 2])
    } else assert.deepEqual(lengths(roll), [4, 2])
    for (const { members } of formations(site, 300)) {
      assert(validGroup(tier, members))
      assert(!members.some((t) => t.endsWith('Boss')))
      assert.equal(
        budget(rewardTier(Object.fromEntries(members.map((t, i) => [i, t])))).limit,
        Math.max(...members.map((t) => budget(t).limit))
      )
    }
  }
  assert(validGroup('Heroic Elite', ['Heroic Foe', 'Basic Foe']))
  assert(!validGroup('Legendary Elite', ['Legendary Foe', 'Basic Foe']))
  assert(!validGroup('Basic Boss', ['Basic Elite', 'Basic Foe']))
  assert(!validGroup('Heroic Elite', ['Heroic Foe', 'Basic Boss']))
})

test('Groups · seeded placement rates, optional sites only and one cap across all floors', () => {
  let visits = 0
  const counts = new Map<string, number>()
  for (let seed = 0; seed < 10000; seed++) {
    const site = { seed, tier: 'Heroic Elite' as const }
    const key = worldGroup(site, 187.5)?.join(',') ?? 'solo'
    counts.set(key, (counts.get(key) ?? 0) + 1)
    const sites = [
      { ...site, guardian: true },
      { ...site, rival: {} },
      site,
      { ...site, seed: seed + 2 },
    ]
    const draws = [...sites].map((s) => ({ ...s, group: undefined as EnemyPackage[] | undefined }))
    placeDungeonGroup(draws, 187.5, seed)
    assert(!draws[0].group && !draws[1].group)
    assert(draws.filter((s) => s.group).length <= 1)
    if (draws.some((s) => s.group)) visits++
  }
  assert(visits > 3100 && visits < 3600)
  assert.equal(counts.size, 5)
  for (const [key, expected] of Object.entries({
    solo: 8000,
    'Heroic Foe,Heroic Foe': 600,
    'Heroic Foe,Basic Foe': 200,
    'Heroic Foe,Heroic Foe,Heroic Foe': 800,
    'Heroic Elite,Heroic Foe': 400,
  }))
    assert(Math.abs(counts.get(key)! - expected) < 120, key)
  for (let seed = 0; seed < 50; seed++) {
    const d = discover(seed, 1, false, 175)
    const sites = d.maps.flatMap((m) => m.spawns)
    placeDungeonGroup(sites, 187.5, d.maps[0].seed)
    assert(sites.filter((s) => s.group).length <= 1)
    assert(!sites.some((s) => s.group && s.guardian))
  }
})

test('Groups · repopulation preserves surviving groups and never changes older generator saves', () => {
  const j = journey(0, 0),
    b = structuredClone(j.party.build)
  for (const skill of b.skills) skill.points = 175
  const i = area(j).sites.findIndex((s) => s.type === 'enemy')
  for (let seed = 0; seed < 300; seed++) {
    const cleared = { ...j.world, cleared: [i] }
    const world = repopulate(cleared, seed, b)
    if (!world.groups[i]) continue
    assert.equal(repopulate(cleared, seed, b, true).groups[i], undefined)
    assert.deepEqual(repopulate(world, seed, j.party.build).groups[i], world.groups[i])
    const run = challenge({ ...j, seed, world }, i)
    assert.deepEqual(Object.values(run.tiers), world.groups[i])
    assert.deepEqual(Object.values(challenge({ ...j, seed, world }, i).tiers), world.groups[i])
    assert.throws(() => expedition({ ...run.contract, legacy: 'crawl-64-v1' }, b), /Invalid group/)
    return
  }
  assert.fail('No replacement')
})

for (const seed of [36, 23]) {
  test('Earned group · direct save, partial escape and settlement ' + seed, () => {
    const start = decodeState(readFileSync('tests/fixtures/journey-' + seed + '.json', 'utf8'))
    const group = here(start.dungeon!).spawns[1].group!
    assert.equal(group.length, seed === 23 ? 4 : 2)
    let j = playAction(start, { type: 'engage', index: 1 })
    assert.deepEqual(Object.values(j.battle!.tiers), group)
    let partial = false
    while (j.battle!.next.options.length) {
      const b = j.battle!
      assert(b.picks.length < 100)
      if (!partial && canFlee(b.combat) && b.combat.state.field.some((u) => !u.allied && u.defeated)) {
        partial = true
        const fled = playAction(j, { type: 'flee' })
        assert.equal(fled.wins, start.wins)
        assert.equal(fled.party.wealth, start.party.wealth - start.earnings)
        assert.equal(fled.place, 'town')
        assert(!fled.offer)
        const resumed = decodeState(encodeState(j))
        assert.deepEqual(resumed.battle!.tiers, b.tiers)
        assert.deepEqual(resumed.battle!.picks, b.picks)
        assert.deepEqual(
          resumed.battle!.next.options.map((o) => o.cmd),
          b.next.options.map((o) => o.cmd)
        )
        j = resumed
      }
      j = playAction(j, { type: 'pick', index: b.next.options.indexOf(pick(b)) })
    }
    const done = playAction(j, { type: 'finish' })
    if (seed === 23) {
      assert(partial)
      assert.equal(j.battle!.combat.stage, 'won')
      assert.equal(done.wins, start.wins + 1)
      assert.equal(done.streak, start.streak + 1)
      assert.equal(done.party.wealth, start.party.wealth + payout(start))
      assert.equal(done.earnings, start.earnings + payout(start))
      assert.equal(progress(done.dungeon!).positions[1], 0)
    } else {
      assert.equal(j.battle!.combat.stage, 'survived')
      assert.equal(done.wins, start.wins)
      assert.equal(done.place, 'town')
      assert.equal(done.party.wealth, start.party.wealth - start.earnings)
      assert(!done.offer)
    }
  })
}

test('Review 21 · recipient sets preserve payment, damage type and deferred choices', () => {
  const mk = (ids: string[], includeSelf?: boolean, damage = 'Fire', ownAP = 1) => ({
    cmd: {
      type: 'use' as const,
      id: 'child',
      name: 'Burst',
      choice: { targets: [], includeSelf, damage, ownAP },
    },
    label: damage,
    preview: { parts: ids.map((id) => ({ id })) },
  })
  const ids = ['enemy0', 'enemy1']
  const options = [
    mk(ids, false),
    mk(ids, true),
    mk(ids, false, 'Acid'),
    mk(ids, false, 'Acid', 0),
    mk([...ids, 'child'], true),
    mk([], false),
  ]
  const { sets, deferred } = targets(options as unknown as Parameters<typeof targets>[0])
  assert.equal(sets.length, 2)
  assert.equal(exact(sets, ids)!.choices.length, 3)
  assert.equal(deferred[0], options[5])
  const self = choose(sets, ids, 'child', true, 'child')
  assert.deepEqual(self, [...ids, 'child'])
  assert.deepEqual(choose(sets, self, 'child', true, 'child'), ids)
})

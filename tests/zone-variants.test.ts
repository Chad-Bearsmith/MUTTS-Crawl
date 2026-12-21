import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nameOf, rollEffects, type Condition } from '../src/rules/conditions.ts'
import { tags, conditions } from '../src/rules/library.ts'
import { occupy, interact } from '../src/rules/effects.ts'
import { sources, outdoors, themes, hazardous, type SourceId } from '../src/encounters/zones.ts'
import { compose, effectSlots } from '../src/encounters/zoneVariants.ts'
import { battleZones, variation } from '../src/encounters/zonePlan.ts'
import {
  journey,
  encode,
  restore,
  variedZoneGenerator,
  fixedZoneGenerator,
  advance,
} from '../src/journey/journey.ts'
import { visit } from '../scripts/play-route.ts'
import { earnedRemoval } from '../scripts/zone-study/earned.ts'
import { hazard } from '../src/encounters/terrain.ts'
import { startContract } from '../src/encounters/run.ts'
import { repopulate } from '../src/world/region.ts'

const signature = (effects: Condition[]) => effects.map(nameOf).sort().join('|')
const groups: SourceId[][] = [
  ...Object.values(outdoors),
  ...Object.values(themes).flatMap((sets) => Object.values(sets)),
]
const mild = new Set(
  Object.values(themes).flatMap((sets) => Object.values(sets).flatMap((ids) => ids.slice(0, 2)))
)
const pulses = (effects: Condition[]) =>
  effects.filter((e) => ['Recurring X', 'Regenerate'].includes(e.label))

test('Every archetype has reachable, mechanically distinct rolls, unique within its local pool', () => {
  assert.deepEqual(groups.flat().sort(), Object.keys(sources).sort())
  const exact = new Set<string>()
  const tactics = new Set<string>()
  let count = 0
  for (const group of groups) {
    const local = new Set<string>()
    for (const id of group) {
      const base = sources[id]
      assert.deepEqual(
        compose(id, () => 0),
        base.effects
      )
      const [first, second] = effectSlots(id)
      const expected = new Set<string>()
      for (const i of first.keys())
        for (const j of second.keys()) {
          const effects = compose(id, (slot) => (slot === 0 ? i : j))
          const key = signature(effects)
          assert(!local.has(key), id + ' repeats ' + key)
          local.add(key)
          expected.add(key)
          tactics.add(key)
          exact.add(
            effects
              .map((e) => nameOf(e) + ' ' + e.magnitude)
              .sort()
              .join('|')
          )
          count++
          assert.equal(hazardous({ ...base, effects }), hazardous(base))
          assert.deepEqual(pulses(effects), pulses(base.effects))
          if (base.effects.length === 1) assert.deepEqual(effects[0], base.effects[0])
          assert.equal(effects.length, new Set(effects.map(nameOf)).size)
          for (const [index, e] of effects.entries()) {
            assert(conditions.some((d) => d.kind === e.kind && d.label === e.label))
            assert.equal(e.label.includes(' X'), !!e.x)
            if (e.x) assert(tags.some((t) => t.label === e.x))
            assert(!/Fatigue|Environmental|Compel|Immobile|Disable|Controlled/.test(e.label))
            assert.equal(e.magnitude, base.effects[index]?.magnitude ?? 5)
            assert.equal(e.kind, base.effects[index]?.kind ?? 'Boon')
            if (mild.has(id)) {
              assert.equal(e.magnitude, 5)
              assert.equal(pulses(effects).length, 0)
            }
            // Use an ordinary legal roll for the advertised benefit. An
            // Action penalty must never wipe out the Attack it promises.
            if (e.label === 'Boost X') {
              const fn = e.x === 'Reaction' || e.x === 'Defend' ? 'Reaction' : 'Action'
              const labels = [fn, e.x!]
              if (e.x === 'Fire' || e.x === 'Radiant' || e.x === 'Piercing') labels.push('Attack')
              assert.equal(
                rollEffects(effects, labels, labels.includes('Attack')).delta,
                e.magnitude,
                id + ' ' + key
              )
            }
          }
        }
      assert(expected.size >= 4, id)
      const drawn = new Set(
        Array.from({ length: 512 }, (_, i) => signature(variation(id, [i, 16, 0, 'sample'])))
      )
      assert.deepEqual(drawn, expected, id)
    }
  }
  assert.deepEqual([count, exact.size, tactics.size], [148, 144, 127])
})

test('One visit keeps the same effects across floors and reloads. Each fight owns a fresh copy', () => {
  const j = visit(journey(213, 0), 20)
  const repeated = j.dungeon!.maps.flatMap((m) =>
    m.spawns.map((s) => s.terrain!).filter((p) => p.id === 'hush')
  )
  assert.deepEqual(
    repeated.map((p) => p.pattern),
    ['3', '34']
  )
  assert.deepEqual(
    repeated.map((p) => p.effects!.map(nameOf)),
    [
      ['Hidden', 'Hinder Action'],
      ['Hidden', 'Hinder Action'],
    ]
  )
  assert.deepEqual(
    restore(encode(j)).dungeon!.maps.map((m) => m.spawns.map((s) => s.terrain)),
    j.dungeon!.maps.map((m) => m.spawns.map((s) => s.terrain))
  )
  const player = j.party.build
  const pair = battleZones(repeated[1], player)['Felt Baffles']
  pair.effects[0].magnitude = 0
  assert.equal(battleZones(repeated[1], player)['Felt Baffles'].effects[0].magnitude, 5)
  assert.deepEqual(repeated[0].effects, repeated[1].effects)
})

test('A shared source changes for every covered occupant, never its template or the next visit', () => {
  const j = journey(11, 0, undefined, undefined, variedZoneGenerator)
  const plan = j.world.terrain![92]!
  const field = () => battleZones(plan, j.party.build)['Sparking Flue']
  const source = field()
  assert.deepEqual(source.effects.map(nameOf), ['Recurring Fire', 'Amplify Boon'])
  interact(source, 2, source.effects[0], 11)
  for (const z of [2, 4])
    assert.deepEqual(
      occupy([], z, [source]).map((e) => e.magnitude),
      [2, 10]
    )
  assert.deepEqual(occupy([], 3, [source]), [])
  assert.deepEqual(
    field().effects.map((e) => e.magnitude),
    [5, 10]
  )
  const next = repopulate({ ...j.world, cleared: [92] }, j.seed, j.party.build)
  assert(next.zoneVariants)
  assert.equal(next.terrain![93], j.world.terrain![93])
  assert.deepEqual(
    next.terrain![92],
    repopulate({ ...j.world, cleared: [92] }, j.seed, j.party.build).terrain![92]
  )
})

test('A 0.8.19 Journey retains the fixed source, decision indices and generator on export', () => {
  const j = earnedRemoval(fixedZoneGenerator)
  const flue = j.battle!.combat.state.environments['Sparking Flue']
  assert.deepEqual(flue.effects.map(nameOf), ['Recurring Fire', 'Boost Bolster'])
  const index = j.battle!.next.options.findIndex(
    (o) => o.skill?.name === 'Unweave' && o.target === 'Sparking Flue'
  )
  const played = advance(j, { type: 'pick', index: { index, remove: [0] } })
  const raw = encode(played)
  assert.equal(JSON.parse(raw).generator, fixedZoneGenerator)
  const copy = restore(raw)
  assert.equal(encode(copy), raw)
  assert.deepEqual(copy.battle!.log, played.battle!.log)
  assert.deepEqual(copy.battle!.combat.state.environments['Sparking Flue'].effects.map(nameOf), [
    'Boost Bolster',
  ])
  assert(copy.world.terrain!.every((p) => !p?.effects))
})

test('Enemy positioning sees the change to existing regeneration and respects missing Damage', () => {
  const { combat } = startContract({ kind: 'Skirmish', seed: 11, choice: 0 })
  const enemy = combat.state.field.find((u) => u.id === 'enemy0')!
  enemy.catalog = []
  enemy.conditions = [{ label: 'Regenerate', kind: 'Boon', magnitude: 5 }]
  const rails = compose('rail', (slot) => (slot === 0 ? 0 : 2))
  combat.state.environments = { 'Ferry Rails': { zones: [2], interactable: false, effects: rails } }
  // The rail's protection against Banes is valuable in both cases.
  const healthy = hazard(combat, enemy, 2)
  enemy.damage = 5
  assert.equal(hazard(combat, enemy, 2), healthy)
  enemy.damage = 12
  assert.equal(hazard(combat, enemy, 2), healthy - 8)
  const gantry = compose('gantry', (slot) => (slot === 0 ? 0 : 1))
  combat.state.environments = { 'Swinging Gantry': { zones: [2], interactable: false, effects: gantry } }
  assert.equal(hazard(combat, enemy, 2), 8)
  enemy.conditions = []
  assert.equal(hazard(combat, enemy, 2), 0)
})

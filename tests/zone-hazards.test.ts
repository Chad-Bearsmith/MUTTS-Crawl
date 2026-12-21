import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  journey,
  advance,
  restore,
  encode,
  variedZoneGenerator,
  currentGenerator,
  hazardGenerator,
} from '../src/journey/journey.ts'
import { battleZones, definition } from '../src/encounters/zonePlan.ts'
import { hazards, hazardRoll } from '../src/encounters/zoneHazards.ts'
import { hazardous, sources, themes, outdoors, columns, type SourceId } from '../src/encounters/zones.ts'
import { nameOf } from '../src/rules/conditions.ts'
import { conditions, tags } from '../src/rules/library.ts'
import { opponent } from '../src/dungeon/expedition.ts'
import { visit, use } from '../scripts/play-route.ts'
import { earnedRemoval } from '../scripts/zone-study/earned.ts'
import { repopulate } from '../src/world/region.ts'

const dungeonThemes: SourceId[][] = Object.values(themes).flatMap((sets) => Object.values(sets))
const mild = new Set<SourceId>(dungeonThemes.flatMap((ids) => ids.slice(0, 2)))

test('Pure hazards keep their local theme, damage type, escape and guardian bounds', () => {
  const names = new Set(Object.values(sources).map((s) => s.name))
  const unique = new Set<string>()
  let variants = 0,
    layouts = 0
  for (const group of [...dungeonThemes, ...Object.values(outdoors)]) {
    const local = new Set<string>()
    for (const id of group) {
      const base = sources[id]
      const h = hazards[id]
      assert.equal(!!h, hazardous(base))
      if (!h) continue
      assert(!names.has(h.name))
      names.add(h.name)
      for (const i of h.first.keys())
        for (const j of h.second.keys()) {
          const { effects } = hazardRoll(id, (slot) => (slot === 0 ? i : j))
          const key = effects.map(nameOf).sort().join('|')
          assert(!local.has(key), key)
          local.add(key)
          unique.add(key)
          variants++
          layouts += base.layouts.length
          assert(effects.length > 0 && effects.length <= (mild.has(id) ? 1 : 2))
          assert.equal(new Set(effects.map(nameOf)).size, effects.length)
          for (const e of effects) {
            assert.equal(e.kind, 'Bane')
            assert.equal(e.magnitude, 5)
            assert(conditions.some((c) => c.label === e.label && c.kind === e.kind))
            assert(
              [
                'Blind',
                'Hinder X',
                'Reduce Boon',
                'Reduce Recover',
                'Amplify Bane',
                'Recurring X',
              ].includes(e.label)
            )
            if (e.label.endsWith(' X')) assert(tags.some((t) => t.label === e.x))
          }
          const pulse = (e: { label: string }) => e.label === 'Recurring X'
          assert.deepEqual(effects.filter(pulse), base.effects.filter(pulse))
          if (mild.has(id)) assert(!effects.some(pulse))
          for (const p of base.layouts) {
            const zones = columns(p)
            assert(
              zones.every((z) => [z - 1, z + 1].some((n) => n >= 1 && n <= 5 && !zones.includes(n)))
            )
          }
        }
    }
    assert(local.size)
  }
  assert.deepEqual([names.size, variants, unique.size, layouts], [57, 80, 61, 208])
})

test('The extra draw reaches every hazard and leaves every unaffected definition intact', () => {
  for (const id of Object.keys(sources) as SourceId[]) {
    const h = hazards[id]
    const signatures = new Set<string>()
    let n = 0
    for (let seed = 0; seed < 512; seed++) {
      const key = [seed, 16, 1, 'visit']
      const roll = definition(id, key, 'hazards')!
      if (!roll.hazardName) {
        assert.deepEqual(roll, definition(id, key, 'varied'))
        continue
      }
      n++
      assert.equal(roll.hazardName, h?.name)
      signatures.add(roll.effects.map(nameOf).sort().join('|'))
    }
    if (h) {
      assert(n > 150 && n < 260, id + ' ' + n)
      assert.equal(signatures.size, h.first.length * h.second.length)
    } else assert.equal(n, 0)
  }
})

test('A hazard keeps its definition across floors and loses its water source only on drainage', () => {
  const j = visit(journey(1, 0), 17)
  const repeated = j.dungeon!.maps.flatMap((m) =>
    m.spawns.filter((e) => e.terrain?.hazardName === 'Falling Iron').map((e) => e.terrain!)
  )
  assert(repeated.length >= 2)
  assert.notEqual(repeated[0].pattern, repeated[1].pattern)
  for (const plan of repeated) assert.deepEqual(plan.effects, repeated[0].effects)
  assert.deepEqual(
    restore(encode(j)).dungeon!.maps.map((m) => m.spawns.map((s) => s.terrain)),
    j.dungeon!.maps.map((m) => m.spawns.map((s) => s.terrain))
  )
  const wet = visit(journey(3, 0), 24)
  const run = opponent(wet, 1)
  assert(run.combat.state.environments['Drowned Thorns'])
  const dry = opponent(restore(encode(use(wet, 3))), 1)
  assert.deepEqual(dry.combat.state.environments, {})
  assert.deepEqual(dry.cast, run.cast)
})

test('Hazards preserve the previous positions, roster and safe deployment, including replacements', () => {
  const j = journey(11, 0)
  const prior = journey(11, 0, undefined, undefined, variedZoneGenerator)
  const cleared = j.world.terrain!.flatMap((p, i) => (p ? [i] : []))
  for (const refill of [false, true]) {
    const after = (state: typeof j) =>
      refill ? repopulate({ ...state.world, cleared }, state.seed, state.party.build) : state.world
    const world = after(j),
      old = after(prior)
    assert.deepEqual(world.rivals, old.rivals)
    assert.deepEqual(world.groups, old.groups)
    let changed = 0
    for (const i of cleared) {
      const p = world.terrain![i]!,
        other = old.terrain![i]!
      if (!p.hazardName) assert.deepEqual(p, other)
      else {
        changed++
        assert.equal(p.id, other.id)
        assert.equal(p.pattern, other.pattern)
        assert.equal(p.place, other.place)
        assert.deepEqual(battleZones(p, { ...j.party.build, independent: Array(4).fill({}) }), {})
      }
    }
    assert(changed > 0)
  }
})

test('Removing one of two Banes in v9/v8 and a mixed effect in v7 both preserve the recorded choice', () => {
  for (const [generator, name, remaining] of [
    [currentGenerator, 'Cinder Vent', 'Hinder Action'],
    [hazardGenerator, 'Cinder Vent', 'Hinder Action'],
    [variedZoneGenerator, 'Sparking Flue', 'Amplify Boon'],
  ] as const) {
    const j = earnedRemoval(generator)
    const index = j.battle!.next.options.findIndex(
      (o) => o.skill?.name === 'Unweave' && o.target === name
    )
    assert(index >= 0)
    const result = advance(j, { type: 'pick', index: { index, remove: [0] } })
    const raw = encode(result)
    assert.equal(JSON.parse(raw).generator, generator)
    const copy = restore(raw)
    assert.deepEqual(copy.battle!.combat.state.environments[name].effects.map(nameOf), [remaining])
    assert.deepEqual(copy.battle!.log, result.battle!.log)
    assert.equal(encode(copy), raw)
  }
})

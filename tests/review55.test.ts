import test from 'node:test'
import assert from 'node:assert/strict'
import { generateProgressiveEnemy as create } from '../src/rules/archetypes/progression.ts'
import { lineages } from '../src/rules/archetypes/lineages.ts'
import { generateEnemy, enemyPlans, enemyPlan } from '../src/rules/enemy.ts'
import { stream } from '../src/rules/construction.ts'
import { budget, enemyPackages } from '../src/rules/creation.ts'
import { funding } from '../src/rules/packages.ts'
import { checkDistinctChoices, hasDamagePlan } from '../src/rules/buildPolicy.ts'
const random = stream(0x55832)
const plans = new Map<string, number>()
while (plans.size < enemyPlans.length) {
  const seed = random.draw(2 ** 32)
  if (!plans.has(enemyPlan(seed))) plans.set(enemyPlan(seed), seed)
}
test('Review 55 • each plan keeps its signature and can pay for every tier', () => {
  assert.equal(plans.size, 64)
  assert.deepEqual(new Set(Object.keys(lineages)), new Set(plans.keys()))
  const roleCounts = new Map<string, number>()
  for (const [plan, seed] of plans) {
    const original = generateEnemy(seed)
    const strike = original.skills[0]
    const identity = original.skills[3]
    let earlier: { limit: number; kit: ReturnType<typeof create>['skills'] } | undefined
    for (const tier of enemyPackages) {
      const result = create(seed, tier)
      const { limit, expertise, skills, flaws } = budget(tier)
      const kit = result.skills.filter((p) => p.fn !== 'Flaw')
      const context = plan + ' / ' + tier
      assert.equal(kit[0].name, strike.name, context)
      assert(
        kit.some((s) => s.name === identity.name),
        context
      )
      if (earlier?.limit === limit) assert.deepEqual(result.skills, earlier.kit, context)
      earlier = { limit, kit: result.skills }
      checkDistinctChoices(result)
      assert(hasDamagePlan(result, 'enemy'), context)
      const { left } = funding(tier, result)
      assert(!left.earned && !left.general && !left.defend && left.expertise === expertise, context)
      assert.equal(kit.length, (skills + flaws) / limit)
      assert(kit.every((p) => p.points === limit && !p.remainder))
      assert.equal(new Set(result.skills.map((p) => p.name)).size, result.skills.length)
      const attacks: ReturnType<typeof create>['skills'] = kit.filter((p) => p.labels.includes('Attack'))
      assert(attacks.length <= 2)
      const damage = (i: number) => attacks[i].bindings.find((t) => t.id.startsWith('damage.'))?.id
      if (attacks.length === 2) {
        assert.equal(damage(0), damage(1), context)
        assert(
          attacks[1].fn === 'Reaction' ||
            attacks[1].bindings.some(
              (t) => t.id.startsWith('restriction.cooldown') || t.id === 'restriction.charges'
            ),
          context
        )
      }
      const labels = new Set(kit.flatMap((s) => s.labels))
      if (labels.has('On Defend')) assert(labels.has('Defend'), context)
      for (const skill of kit) {
        for (const t of skill.bindings) {
          if (
            (t.id.startsWith('boon.') && t.id.endsWith('-universal-or-category')) ||
            t.id === 'restriction.use-n-x'
          )
            assert(
              ['Stamina', 'Health'].includes(String(t.x)) || labels.has(String(t.x)),
              context + ' ' + skill.name + ' ' + t.x
            )
        }
      }
      if (tier === 'Mythic Boss')
        for (const label of [
          'Boost Initiative',
          'Boost Stamina',
          'Regenerate',
          'Remove Bane',
          'Defend',
          'Hidden',
          'Recover',
          'Oppose',
          'Move',
        ]) {
          roleCounts.set(label, (roleCounts.get(label) ?? 0) + Number(labels.has(label)))
        }
    }
  }
  for (const [label, count] of roleCounts) assert(count > 0 && count < 64, label)
})
test('Review 55 • growth is deterministic and preserves earlier recipes', () => {
  const seed = plans.get('Kiln')!
  const tier = 'Heroic Boss'
  const live = generateEnemy(seed, tier, undefined, false, true)
  const proposal = create(seed, tier)
  assert.deepEqual(create(seed, tier), proposal)
  assert.deepEqual(generateEnemy(seed, tier, undefined, false, true), live)
  assert(live.skills.some((s) => s.name === 'Press the Breach'))
  assert(!proposal.skills.some((s) => s.name === 'Press the Breach'))
  for (const legacy of [true, 'crawl-64-v1'] as const)
    assert.deepEqual(
      create(seed, tier, undefined, legacy, true),
      generateEnemy(seed, tier, undefined, legacy, true)
    )
})

import {
  journey,
  generatorOf,
  sharedBaneGenerator,
  growthGenerator,
  encode,
  restore,
} from '../src/journey/journey.ts'
import { encodeState, decodeState } from '../src/journey/direct.ts'
import { begin } from '../src/encounters/run.ts'
import { encounterKind } from '../src/encounters/scaling.ts'
import { area } from '../src/world/travel.ts'
import { visit } from '../scripts/play-route.ts'

test('Review 55 • saved v15 Journey rosters use growth at every tier and saved v14 Journeys keep promotions', () => {
  const seed = 99
  const who = stream(seed).draw(2 ** 32)
  for (const gen of [growthGenerator, sharedBaneGenerator] as const) {
    const origin = journey(32, 0, undefined, undefined, gen)
    const j = decodeState(encodeState(origin))
    assert.equal(generatorOf(j), gen)
    assert.equal(generatorOf(restore(encode(origin))), gen)
    for (const tier of enemyPackages) {
      const r = begin({ seed, choice: 0, tier, kind: encounterKind(tier) }, j.party, j.looks)
      const enemy = r.combat.state.field.find((u) => u.id === 'enemy0')!
      const b =
        gen === growthGenerator ? create(who, tier) : generateEnemy(who, tier, undefined, false, true)
      assert.deepEqual(
        enemy.catalog.map((s) => s.purchase),
        [...b.universal, ...b.skills]
      )
    }
    const index = area(j).sites.findIndex(
      (s, i) => s.type === 'enemy' && !j.world.rivals[i] && !j.world.groups[i]
    )
    const playing = visit(j, index)
    assert(playing.battle)
    const raw = encodeState(playing)
    assert.equal(encodeState(decodeState(raw)), raw)
    assert.equal(generatorOf(decodeState(raw)), gen)
  }
})
test('Review 55 • each group member uses growth and a specialist retains its own purchases', () => {
  const j = journey(32, 0, undefined, undefined, growthGenerator),
    seed = 123
  const r = begin(
    { seed, choice: 0, tier: 'Heroic Boss', kind: 'Patrol', group: ['Heroic Elite', 'Heroic Elite'] },
    j.party,
    j.looks
  )
  const rng = stream(seed)
  const plans = new Set<string>()
  for (const id of ['enemy0', 'enemy1']) {
    let who = rng.draw(2 ** 32)
    while (plans.has(enemyPlan(who))) who = rng.draw(2 ** 32)
    plans.add(enemyPlan(who))
    const b = create(who, 'Heroic Elite')
    assert.deepEqual(
      r.combat.state.field.find((u) => u.id === id)!.catalog.map((s) => s.purchase),
      [...b.universal, ...b.skills]
    )
  }
  const fixed = generateEnemy(876, 'Basic Foe', undefined, false, true)
  const solo = begin(
    { seed, choice: 0, tier: 'Basic Foe', kind: 'Skirmish' },
    j.party,
    j.looks,
    undefined,
    fixed
  )
  assert.deepEqual(
    solo.combat.state.field.find((u) => u.id === 'enemy0')!.catalog.map((s) => s.purchase),
    [...fixed.universal, ...fixed.skills]
  )
})

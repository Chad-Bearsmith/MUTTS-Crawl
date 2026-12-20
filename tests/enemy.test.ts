import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateEnemy, enemyPackages } from '../src/rules/build.ts'
import { budget } from '../src/rules/creation.ts'
import { enemyPlans, enemyPlan } from '../src/rules/enemy.ts'
import { checkDistinctChoices, hasDamagePlan } from '../src/rules/buildPolicy.ts'
import { funding } from '../src/rules/packages.ts'
import { members } from '../src/rules/combat.ts'
import { adjustment, rollEffects } from '../src/rules/conditions.ts'
import { refresh, finishScene } from '../src/rules/runtime.ts'
import { expedition } from '../src/encounters/generate.ts'
import { startContract, exportRun, importRun, play } from '../src/encounters/run.ts'

test('Review 08 · every rank funds a signature, a playable answer and matching support', () => {
  for (const tier of enemyPackages) {
    const cap = budget(tier)
    const plans = new Set()
    for (let seed = 0; seed < 2048 && (seed < 64 || plans.size < enemyPlans.length); seed++) {
      if (seed >= 64 && plans.has(enemyPlan(seed))) continue
      const b = generateEnemy(seed, tier)
      plans.add(enemyPlan(seed))
      assert.deepEqual(funding(tier, b).left, {
        expertise: cap.expertise,
        defend: 0,
        general: 0,
        earned: 0,
      })
      checkDistinctChoices(b)
      assert.ok(hasDamagePlan(b, 'enemy'))
      assert.equal(new Set(b.skills.map((s) => s.name)).size, b.skills.length)
      const attacks = b.skills.filter((s) => s.labels.includes('Attack'))
      assert.ok(attacks.length >= 1 && attacks.length <= 2)
      const [main, extra] = attacks
      assert.equal(main.fn, 'Action')
      const element = main.bindings.find((t) => t.id.startsWith('damage.'))!
      assert.ok(main.labels.includes('1') || main.labels.includes('Any'))
      assert.ok(
        main.bindings.every((t) => !t.id.startsWith('restriction.') || t.id === 'restriction.draining-n')
      )
      assert.ok(
        b.skills.some(
          (s) =>
            s.fn === 'Passive' &&
            s.labels.includes('Boost ' + main.labels[main.bindings.indexOf(element)])
        )
      )
      if (extra) {
        assert.ok(extra.bindings.some((t) => t.id === element.id))
        if (extra.labels.includes('Dynamic')) {
          for (const tag of ['Reaction', 'On Defend', 'Self-Active', 'If Success', '1 Free'])
            assert.ok(extra.labels.includes(tag))
        } else if (extra.fn === 'Reaction')
          for (const tag of ['If Targeted', 'Source Only', '1 Free'])
            assert.ok(extra.labels.includes(tag))
        else {
          assert.ok(extra.labels.includes('0') && extra.labels.includes('1'))
          assert.ok(extra.labels.some((l) => l.startsWith('Cooldown')))
          assert.ok(extra.bindings.some((t) => t.id.startsWith('bane.')))
        }
      }
      for (const p of b.skills) {
        assert.ok(!p.labels.some((l) => /Fatigue|Expertise/.test(l)))
        if (p.fn !== 'Flaw') assert.equal(p.points, cap.limit)
        else if (p.bindings.some((t) => t.id.startsWith('flaw.n-'))) assert.ok(p.magnitude! <= 5)
      }
      const [actor] = members('enemy', b, false)
      const flaws = actor.conditions.filter((c) => c.kind === 'Bane')
      for (const p of [...b.skills, ...b.universal]) {
        const mods = rollEffects(flaws, p.labels, true)
        assert.equal(mods.delta, 0)
        assert.equal(mods.misfortune.length, 0)
        assert.ok(!mods.disabled)
      }
    }
    assert.deepEqual(plans, new Set(enemyPlans))
  }
})

test('Review 08 · exploitable Flaws distinguish typed Damage, Banes and Initiative and reset growth', () => {
  const counts = new Set(),
    types = new Set()
  for (const tier of ['Basic Foe', 'Mythic Boss'] as const) {
    for (let i = 0; i < 90; i++) {
      const b = generateEnemy(i, tier)
      const [actor] = members('enemy', b, false)
      const flaws = b.skills.filter((s) => s.fn === 'Flaw')
      if (tier === 'Basic Foe') counts.add(flaws.length)
      actor.damage = 1
      refresh(actor)
      const snapshot = () => actor.conditions.filter((c) => c.kind === 'Bane').map((c) => c.magnitude)
      const baseline = snapshot()
      for (const kind of ['Damage', 'Bane'] as const)
        refresh(actor, [{ type: 'receive', kind, success: true, labels: ['Fire'] }])
      for (const p of flaws) {
        const c = actor.conditions.find((c) => c.origin === p.name)!
        types.add(c.label)
        assert.equal(
          c.magnitude,
          p.magnitude! + (p.bindings.find((t) => t.id.startsWith('flaw.n-'))?.n ?? 0)
        )
        if (c.label === 'Amplify X') {
          assert.equal(adjustment([c], 'Damage', c.x!, false), c.magnitude)
          assert.equal(adjustment([c], 'Damage', 'other', false), 0)
        } else if (c.label === 'Amplify Bane')
          assert.equal(adjustment([c], 'Bane', 'Blind', false), c.magnitude)
        else assert.equal(rollEffects([c], ['Stamina'], false, true).delta, -c.magnitude)
      }
      finishScene(actor)
      assert.deepEqual(snapshot(), baseline)
    }
  }
  assert.deepEqual(types, new Set(['Amplify X', 'Amplify Bane', 'Hinder Initiative']))
  assert.deepEqual(counts, new Set([1, 2, 3]))
})

test('Review 08 · a fresh Skirmish keeps its ordinary opponent across drafts and saves', () => {
  for (let seed = 0; seed < 10; seed++) {
    const contract = { seed, choice: 0, kind: 'Skirmish' } as const
    const e = expedition(contract).enemies[0]
    assert.deepEqual(e.build, generateEnemy(e.build.seed))
    assert.deepEqual(expedition({ ...contract, choice: 2 }).enemies, [e])
    const run = play(startContract(contract), 0)
    const encoded = exportRun(run)
    assert.deepEqual(importRun(encoded), run)
    assert.throws(() => importRun(JSON.stringify({ ...JSON.parse(encoded), version: 'encounters-v6' })))
  }
})

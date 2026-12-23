// SRD Death & Consequences, Creating Flaws and Enemy Rules. Review 39
// distinguishes personal FP prices from the designer's fixed Enemy pools.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { personalConsequence, personalPurchase, consequenceOptions } from '../src/rules/consequences.ts'
import { enemyPlan, enemyPlans, generateEnemy } from '../src/rules/enemy.ts'
import { budget, enemyPackages } from '../src/rules/creation.ts'
import { stream } from '../src/rules/construction.ts'
import { quote } from '../src/rules/library.ts'
import { funding } from '../src/rules/packages.ts'
import { checkDistinctChoices, hasDamagePlan } from '../src/rules/buildPolicy.ts'
import { generateBuild } from '../src/rules/starters.ts'
import { party, takeConsequence, relieve } from '../src/rules/party.ts'
import { active } from '../src/rules/conditions.ts'
import { refresh } from '../src/rules/runtime.ts'
import {
  journey,
  advance,
  restore,
  encode,
  currentGenerator,
  dungeonGenerator,
} from '../src/journey/journey.ts'
import { visit, use } from '../scripts/play-route.ts'
import { clearGuard } from '../scripts/belfry.ts'
import { finds } from '../src/journey/spoils.ts'
import { exampleBuild } from './workshop.ts'
test('Review 39 · each personal price follows the actual Tags and chosen Magnitude, including discounts', () => {
  const b = generateBuild(42, 0)
  const tags = [{ id: 'bane.amplify-x', x: 'Cold' }]
  const low = personalPurchase('Sensitive', tags, 5, b.skills)
  const high = personalPurchase('Sensitive', tags, 19, b.skills)
  const triggered = personalPurchase('Sensitive', [{ id: 'flaw.if-wounded' }, ...tags], 19, b.skills)
  assert.deepEqual([low.points, high.points, triggered.points], [30, 100, 90])
  assert.throws(() => personalPurchase('Sensitive', tags, 4, b.skills))
  const s = party(b, 2)
  takeConsequence(s, triggered)
  const u = s.field[0]
  for (const damage of [0, 1, 0, 5]) {
    u.damage = damage
    refresh(u)
    assert.equal(
      active(u.conditions).some((c) => c.origin === triggered.name),
      damage > 0
    )
  }
  const reduced = relieve(s, triggered.name, true)
  assert.equal(reduced.build.skills.at(-1)!.points, 85)
  assert.deepEqual(relieve(reduced, triggered.name).build, b)
})
test('Review 39 · damage evidence, mixed strengths, repeated loss and personal ownership', () => {
  const b = generateBuild(42, 0)
  const event = { first: true, type: 'Fire', recurs: true, hits: ['Fire', 'Slashing'] }
  const bands = new Set<number>()
  const onset = new Set<boolean>()
  for (let i = 0; i < 100; i++) {
    const { purchase: p, band } = personalConsequence(b, i, event)
    assert.equal(p.labels.at(-1), 'Amplify Cold')
    bands.add(band)
    onset.add(p.labels.includes('If Wounded'))
    const s = party(b, i)
    takeConsequence(s, p)
    const second = personalConsequence(s.build, i, event)
    assert.equal(second.family, 'Initiative')
    takeConsequence(s, second.purchase)
    const third = personalConsequence(s.build, i, event)
    assert.equal(third.band, 0)
    assert.equal(third.purchase.name, p.name)
    assert.deepEqual(third.purchase.bindings, p.bindings)
    assert.equal(third.purchase.magnitude, p.magnitude! + 1)
    assert.equal(third.purchase.points, p.points + 5)
    takeConsequence(s, third.purchase)
    assert.equal(s.build.skills.filter((q) => q.fn === 'Flaw').length, 2)
    assert(!s.field.slice(1).some((u) => u.conditions.some((c) => c.origin === p.name)))
  }
  assert.deepEqual([bands.size, onset.size], [3, 2])
  assert.deepEqual(
    consequenceOptions(b, { ...event, recurs: false }).map((q) => q.family),
    ['Initiative']
  )
})
test('Review 39 · 64 Enemy archetypes at every tier retain funding and their Damage plan', () => {
  const r = stream(390304)
  const seen = new Map<string, number>()
  for (let i = 0; i < 3000 && seen.size < enemyPlans.length; i++) {
    const seed = r.draw(2 ** 32)
    seen.set(enemyPlan(seed), seed)
  }
  assert.equal(seen.size, 64)
  for (const tier of enemyPackages)
    for (const seed of seen.values()) {
      const enemy = generateEnemy(seed, tier, undefined, false, true)
      checkDistinctChoices(enemy)
      assert(hasDamagePlan(enemy, 'enemy'))
      const { left } = funding(tier, enemy)
      assert.equal(left.general + left.earned, 0)
      const flaws = enemy.skills.filter((p) => p.fn === 'Flaw')
      assert.equal(
        flaws.reduce((n, p) => n + p.points, 0),
        budget(tier).flaws
      )
      for (const p of flaws) {
        assert.equal(p.points, p.magnitude! * 5 + p.bindings.reduce((n, b) => n + quote(b), 0))
        if (p.bindings.some((b) => b.id.startsWith('flaw.n-'))) assert.equal(p.magnitude, 5)
        if (p.bindings.at(-1)?.id === 'flaw-bane.hinder-x')
          assert(
            enemy.skills.some(
              (s) =>
                s.name === p.bindings.at(-1)!.x &&
                s.labels.includes('Defend') &&
                p.labels.includes('If Wounded')
            )
          )
      }
    }
})
test('Review 39 · survive a dungeon defeat, lose unsecured gear, replay and pay the correct removal price', () => {
  // The v15 guardian defeats the second starting Build on this route.
  const start = journey(1, 1)
  assert.equal(JSON.parse(encode(start)).generator, currentGenerator)
  assert.equal(
    JSON.parse(encode(restore(encode(journey(1, 0, undefined, undefined, dungeonGenerator))))).generator,
    dungeonGenerator
  )
  const j = [2, 5, 4, 3].reduce((run, i) => use(run, i), visit(start, 16))
  const left = clearGuard(j)
  const flaw = left.party.build.skills.find((p) => p.fn === 'Flaw')!
  assert(flaw)
  assert.equal(left.party.wealth, 100)
  assert(left.party.field[0].defeated)
  assert.equal(left.place, 'town')
  for (const name of finds(j)) assert(!left.party.build.skills.some((p) => p.name === name))
  assert.deepEqual(restore(encode(left)).party, left.party)
  const data = JSON.parse(encode(left))
  data.history.splice(-2)
  const pending = restore(JSON.stringify(data))
  assert.deepEqual(pending.battle!.combat.offer, flaw)
  assert(pending.battle!.combat.evidence)
  const withFunds = { ...left, party: { ...left.party, wealth: 10 * flaw.points } }
  const cured = advance(withFunds, { type: 'flaw', method: 'remove', name: flaw.name })
  assert.equal(cured.party.wealth, 0)
  assert(!cured.party.build.skills.some((p) => p.name === flaw.name))
  assert(!advance(cured, { type: 'townRest' }).party.field[0].defeated)
})
test('Review 39 · Critical Failure at Rest can cause a wound-dependent setback or hinder Initiative', () => {
  const j = visit(journey(1, 0), 16)
  j.earnings = 13
  const offered = new Set<string>()
  for (let seed = 1; seed < 2000 && offered.size < 2; seed++) {
    j.party = party(exampleBuild(14), seed)
    j.party.variedFlaws = true
    j.party.field[0].damage = j.party.field[0].threshold - 1
    const fallen = advance(advance(j, { type: 'beginCamp' }), { type: 'activity', actor: 'player' })
    if (!fallen.camp?.offer) continue
    const p = fallen.camp.offer
    offered.add(p.name)
    assert.equal(advance(fallen, { type: 'campDefeat', choice: 'death' }).place, 'dead')
    const back = advance(fallen, { type: 'campDefeat', choice: 'consequence' })
    assert.equal(back.party.wealth, 87)
    assert.deepEqual(back.party.build.skills.at(-1), p)
    assert(back.party.field[0].defeated)
    assert(!advance(back, { type: 'townRest' }).party.field[0].defeated)
  }
  assert.deepEqual([...offered].sort(), ['Fitful Sleep', 'Jangled Nerves'])
})

// SRD Death & Consequences, Static Magnitude, Flaw Tags. Crawl designer
// ruling 53 applies only to personal Consequences, once upon acceptance.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { personalBane, personalConsequence, personalPurchase } from '../src/rules/consequences.ts'
import { party, reductionPreview, takeConsequence } from '../src/rules/party.ts'
import { refresh } from '../src/rules/runtime.ts'
import { active, nameOf } from '../src/rules/conditions.ts'
import { powerValue } from '../src/encounters/scaling.ts'
import { advance, journey, removal, type Journey } from '../src/journey/journey.ts'
import { decodeState, encodeState } from '../src/journey/direct.ts'
import { visit } from '../scripts/play-route.ts'
import { exampleBuild } from './workshop.ts'
import { afterCombat, combat, setup, stepCombat } from '../src/rules/combat.ts'
const scars = { first: true, type: 'Cold', recurs: true, hits: ['Cold', 'Bludgeoning'] }
const flaws = (j: Journey) => j.party.build.skills.filter((p) => p.fn === 'Flaw')
function resume(j: Journey) {
  const raw = encodeState(j)
  const loaded = decodeState(raw)
  assert.equal(encodeState(loaded), raw)
  return loaded
}
test('53 · a repeated Bane keeps the original Flaw and restrictions until removal', () => {
  const j = journey(42, 0)
  const s = j.party
  const a = personalConsequence(s.build, 3, scars).purchase
  assert.deepEqual(a.labels, ['Flaw', 'If Wounded', 'Amplify Fire'])
  takeConsequence(s, a)
  const b = personalConsequence(s.build, 1, scars).purchase
  assert.equal(b.labels.at(-1), 'Hinder Initiative')
  takeConsequence(s, b)
  // Seed zero would generate an unconditional scar if this Bane were new.
  const again = personalConsequence(s.build, 0, scars).purchase
  assert.equal(again.name, a.name)
  assert.deepEqual(again.bindings, a.bindings)
  assert.equal(again.magnitude, 9)
  assert.equal(again.points, a.points + 5)
  takeConsequence(s, again)
  assert.throws(() => takeConsequence(s, again), /Stale/)
  assert.equal(flaws(j).length, 2)
  const u = s.field[0]
  for (const damage of [0, 1, 0]) {
    u.damage = damage
    refresh(u)
    const hits = active(u.conditions).filter((c) => nameOf(c) === 'Amplify Fire')
    assert.deepEqual(
      hits.map((c) => c.magnitude),
      damage ? [9] : []
    )
  }
  const fresh = advance({ ...j, relief: 1 }, { type: 'flaw', method: 'reward', name: a.name })
  assert.equal(fresh.relief, 0)
  assert.equal(fresh.party.wealth, s.wealth)
  assert.equal(flaws(fresh).length, 1)
  const after = personalConsequence(resume(fresh).party.build, 0, scars).purchase
  assert.deepEqual(after.labels, ['Flaw', 'Amplify Fire'])
  assert.equal(after.magnitude, 11)
  assert.equal(after.name, a.name)
})
test('53 · names are immaterial. Targets and nested Banes are distinct. Independent funding stays separate', () => {
  const j = journey(3189639355, 1)
  const s = j.party
  assert(s.build.independent.length > 0)
  const children = structuredClone(s.build.independent)
  const power = powerValue(s.build)
  const p = personalPurchase('Old injury', [{ id: 'bane.amplify-x', x: 'Fire' }], 8, s.build.skills)
  takeConsequence(s, p)
  for (const x of [
    'Cold',
    { id: 'bane.recurring-x', x: 'Fire' },
    { id: 'bane.recurring-x', x: 'Cold' },
  ]) {
    const q = personalPurchase(
      'Burn ' + flaws(j).length,
      [{ id: 'bane.amplify-x', x }],
      7,
      s.build.skills
    )
    takeConsequence(s, q)
  }
  takeConsequence(s, personalConsequence(s.build, 1).purchase)
  const repeat = personalConsequence(s.build, 3, scars).purchase
  assert.equal(repeat.name, p.name)
  assert.deepEqual(repeat.labels, p.labels)
  takeConsequence(s, repeat)
  assert.equal(new Set(flaws(j).map(personalBane)).size, 5)
  assert.equal(flaws(j).length, 5)
  assert.deepEqual(s.build.independent, children)
  assert.equal(powerValue(s.build), power)
  const cured = advance({ ...j, relief: 1 }, { type: 'flaw', name: p.name, method: 'reward' })
  assert.deepEqual(cured.party.build.independent, children)
  assert.equal(flaws(cured).length, 4)
})
test('53 · swapping Magnitudes never changes which eligible Bane repeats', () => {
  const draw = (fire: number, initiative: number) => {
    const { build } = journey(42, 0).party
    build.skills.push(
      personalPurchase('Frost Cracks', [{ id: 'bane.amplify-x', x: 'Fire' }], fire, build.skills),
      personalPurchase(
        'Jangled Nerves',
        [{ id: 'flaw-bane.hinder-initiative' }],
        initiative,
        build.skills
      )
    )
    return Array.from({ length: 64 }, (_, seed) => {
      const { purchase } = personalConsequence(build, seed, { ...scars, first: false })
      const prior = build.skills.find((p) => p.name === purchase.name)!
      assert.equal(purchase.magnitude, prior.magnitude! + 1)
      return purchase.name
    })
  }
  const names = draw(5, 22)
  assert.deepEqual(new Set(names), new Set(['Frost Cracks', 'Jangled Nerves']))
  assert.deepEqual(draw(22, 5), names)
})
test('53 · price, minimum, back-to-back repeats, paid removal and fresh rolls', () => {
  const j = journey(42, 0)
  const s = j.party
  s.wealth = 800
  const first = personalPurchase(
    'Jangled Nerves',
    [{ id: 'flaw-bane.hinder-initiative' }],
    11,
    s.build.skills
  )
  takeConsequence(s, first)
  for (let n = 1; n <= 4; n++) {
    const offer = personalConsequence(s.build, n).purchase
    takeConsequence(s, offer)
    assert.equal(flaws(j).length, 1)
    assert.equal(flaws(j)[0].magnitude, 11 + n)
    assert.equal(removal(offer.points), 600 + 50 * n)
  }
  const pay = { type: 'flaw', name: first.name, method: 'remove' } as const
  const reduce = { ...pay, method: 'reduce' } as const
  assert.throws(() => advance({ ...j, party: { ...s, wealth: 799 } }, pay), /Insufficient/)
  assert.throws(() => advance(j, { ...pay, method: 'reward' }), /No relief/)
  const removed = advance(j, pay)
  assert.equal(removed.party.wealth, 0)
  assert.equal(flaws(removed).length, 0)
  const rolled = personalConsequence(removed.party.build, 1).purchase
  assert.deepEqual(rolled, personalConsequence(journey(42, 0).party.build, 1).purchase)
  let reduced = resume(j)
  for (let m = 14; m >= 5; m--) {
    const quote = reductionPreview(reduced.party)(flaws(reduced)[0])
    reduced = advance(reduced, reduce)
    const [p] = flaws(reduced)
    assert.deepEqual(p, quote)
    assert.equal(p.magnitude, m)
    assert.equal(reduced.party.wealth, removal(p.points))
  }
  assert.throws(() => reductionPreview(reduced.party)(flaws(reduced)[0]))
  assert.throws(() => advance(reduced, reduce))
  assert.equal(advance(reduced, pay).party.wealth, 0)
  takeConsequence(reduced.party, personalConsequence(reduced.party.build, 22).purchase)
  assert.equal(flaws(reduced)[0].magnitude, 6)
})
test('53 · combat keeps one source through Death cancellation, acceptance and settlement', () => {
  const spec = setup(12)
  const prior = personalConsequence(spec.player, 4).purchase
  spec.player.skills.push(prior)
  const c = combat({ ...spec, variedFlaws: true })
  c.stage = 'defeat'
  c.offer = personalConsequence(c.player, c.seed).purchase
  const confirm = stepCombat(c, { type: 'death' })
  assert.equal(stepCombat(confirm, { type: 'confirm' }).stage, 'dead')
  const back = stepCombat(confirm, { type: 'cancel' })
  assert.deepEqual(back.offer, c.offer)
  const done = stepCombat(back, { type: 'accept' })
  assert.throws(() => stepCombat(done, { type: 'accept' }))
  assert.deepEqual(
    done.player.skills.filter((p) => p.fn === 'Flaw'),
    [c.offer]
  )
  for (let k = 0; k < 2; k++) {
    const [unit] = afterCombat(done)
    assert.deepEqual(
      unit.catalog.filter((i) => i.purchase.name === prior.name).map((i) => i.purchase),
      [c.offer]
    )
    assert.deepEqual(
      unit.conditions.filter((x) => x.origin === prior.name).map((x) => x.magnitude),
      [c.offer.magnitude]
    )
  }
  assert.equal(c.player.skills.at(-1)!.magnitude, prior.magnitude)
})
test('53 · failed Downtime Rest retains the original gate and applies the repeat once across resume', () => {
  const j = visit(journey(1, 0), 16)
  for (let seed = 1; seed < 2000; seed++) {
    const s = (j.party = party(exampleBuild(14), seed))
    s.live = true
    s.variedFlaws = true
    takeConsequence(
      s,
      personalPurchase(
        'Earlier injury',
        [{ id: 'flaw.over-n-10-wounded', n: 2 }, { id: 'bane.amplify-bane' }],
        8,
        s.build.skills
      )
    )
    takeConsequence(s, personalConsequence(s.build, 0).purchase)
    s.field[0].damage = s.field[0].threshold - 1
    const result = advance(advance(j, { type: 'beginCamp' }), { type: 'activity', actor: 'player' })
    if (result.camp?.offer?.name !== 'Earlier injury') continue
    const pending = resume(result)
    const p = pending.camp!.offer!
    assert.deepEqual(p.bindings, flaws(j)[0].bindings)
    assert.equal(p.magnitude, 9)
    const town = resume(advance(pending, { type: 'campDefeat', choice: 'consequence' }))
    assert.equal(flaws(town).length, 2)
    assert.deepEqual(flaws(town)[0], p)
    assert(town.party.field[0].defeated)
    const rested = advance(town, { type: 'townRest' })
    assert(!rested.party.field[0].defeated)
    assert.deepEqual(flaws(rested), flaws(town))
    assert.throws(() => advance(town, { type: 'campDefeat', choice: 'consequence' }))
    return
  }
  assert.fail('No repeat offer at Rest')
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { journey, advance, encode, restore } from '../src/journey/journey.ts'
import { item } from '../src/journey/goods.ts'
import { stepParty } from '../src/rules/party.ts'
import { growthOffers } from '../src/rules/growth.ts'
import { favorInnate } from '../src/rules/innate.ts'
import { generateEnemy } from '../src/rules/enemy.ts'
import { generateBuild } from '../src/rules/starters.ts'
import { clearBelfry } from '../scripts/belfry.ts'
import { visit } from '../scripts/play-route.ts'

test('Review 14 · Innate can appear at the start and gains preference as BP rises', () => {
  const rates = [75, 100, 125, 150, 175, 200].map(
    (points) =>
      Array.from({ length: 1000 }, (_, seed) => favorInnate(seed, points)).filter(Boolean).length
  )
  assert(rates[0] > 0 && rates.at(-1)! < 1000)
  assert(rates.every((r, i) => !i || r > rates[i - 1]))
  assert(rates[3] > 500)
  const anyGuard = (seed: number) =>
    generateBuild(seed).skills.some((p) => p.labels.includes('Innate') && p.labels.includes('Defend'))
  assert(Array.from({ length: 100 }, (_, i) => i).some(anyGuard))
  const tiers = ['Basic Foe', 'Basic Elite', 'Basic Boss'] as const
  const guards = tiers.map((tier) =>
    Array.from({ length: 160 }, (_, i) =>
      generateEnemy(i, tier).skills.find(
        (p) => p.labels.includes('Defend') && p.labels.includes('Innate')
      )
    )
  )
  const ns = guards.map((gs) => gs.filter(Boolean).length)
  assert(ns[0] > 0 && ns[0] < ns[1] && ns[1] < ns[2])
  for (const p of guards.flat())
    if (p) assert(!p.labels.some((l) => l.endsWith(' Free') || l.startsWith('Cooldown')))
})

test('Review 14 · a Journey can exchange 1 Free for Innate at 100 BP, or keep the BP', () => {
  const skill = { name: 'Change Tack' }
  // Recorded 0.8.11 purchases and decisions use the original Journey generator.
  const cleared = clearBelfry(visit(journey(50, 0, undefined, true), 2))
  const training = advance(cleared, { type: 'training', train: [skill] })
  const j = advance(training, { type: 'improve', skill })
  const before = item(j.party, skill)
  const { choices, exchanges, gain } = j.party.pending!
  assert.equal(before.points, 100)
  assert.equal(choices.length, 3)
  const add = choices.findIndex((t) => t.id === 'unique.innate')
  const remove = exchanges![add]!
  assert.equal(before.labels[remove], '1 Free')
  assert.throws(() => advance(j, { type: 'upgrade', add }), /exchange/)
  const selected = advance(j, { type: 'upgrade', add, remove })
  const next = item(selected.party, skill)
  assert.equal(next.total, before.total! + gain - 25)
  assert(
    next.labels.includes('Innate') &&
      next.labels.includes('Cooldown 1') &&
      !next.labels.includes('1 Free')
  )
  assert.deepEqual(restore(encode(selected)), selected)
  const kept = item(advance(j, { type: 'upgrade' }).party, skill)
  assert.equal(kept.total, before.total! + gain)
  assert.deepEqual(kept.labels, before.labels)
})

test('Review 14 · both Upgrade paths require replacement and funded Tags cannot duplicate a benefit', () => {
  const s = journey(196, 2, undefined, true).party
  const child = { name: 'Lock the Gate', independent: 'Latch' }
  const guard = item(s, child)
  const only = (id: string) => (b: { id: string }) => {
    if (b.id !== id) throw Error('unavailable')
  }
  for (const id of ['unique.innate', 'range.any']) {
    for (const seed of [1, 2, 3, 4]) {
      const menu = growthOffers(s, child, guard, seed, 2, only(id))
      assert.equal(menu.length, 1)
      assert.equal(guard.labels[menu[0].remove!], id === 'unique.innate' ? '1 Free' : '0')
      assert.deepEqual(growthOffers(s, child, guard, seed, 'funded', only(id)), [])
    }
  }
  const owner = { name: 'Lock Beam' }
  assert.deepEqual(growthOffers(s, owner, item(s, owner), 3, 2, only('range.any')), [])
  const knight = journey(9, 0, undefined, true).party
  for (const name of ['Hooked Blade', 'Hook and Tear']) {
    const p = item(knight, { name })
    for (const gain of [4, 'funded'] as const)
      assert.deepEqual(growthOffers(knight, { name }, p, 9, gain, only('unique.unopposable')), [])
  }
  const gate = item(s, { name: 'Iron Gate' })
  const menu = stepParty({ ...s, phase: 'improve', marks: [child] }, { type: 'improve', skill: child })
  assert.equal(menu.pending?.choices.length, 3)
  assert.deepEqual(item(stepParty(menu, { type: 'upgrade' }), { name: 'Iron Gate' }), gate)
})

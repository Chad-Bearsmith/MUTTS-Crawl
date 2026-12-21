import { test } from 'node:test'
import assert from 'node:assert/strict'
import { budget } from '../../src/rules/creation.ts'
import { powerValue } from '../../src/encounters/scaling.ts'
import { generateBuild } from '../../src/rules/build.ts'
import { party, stepParty } from '../../src/rules/party.ts'
import { bonus } from '../../src/journey/goods.ts'
import { table, eligible, settlement, offers } from './policy.mjs'
import { members } from './study.mjs'

// Review 11's top five. Use stripped arithmetic fixtures only to test the
// comparison. Actual combatants are separate, fully generated purchases.
function aggregate(sum, k) {
  const low = Math.floor(sum / k)
  const skills = Array.from({ length: k - 1 }, (_, i) => ({
    points: low + Number(i < sum % k),
    bindings: [],
  }))
  return powerValue({ skills, universal: [{ points: 50 }, { points: low - 50 }] })
}
test('Review 19 approval and Review 20 proposal are separate at every boundary', () => {
  assert.equal(eligible(300).length, 16)
  assert.equal(eligible(300, true).length, 20)
  for (const t of table) {
    const { minimum: m } = t
    assert.equal(m, 100 + 50 * t.rank + { ff: 25, fff: 37.5, ef: 37.5, ee: 50, ffff: 50 }[t.code])
    for (const n of [4, 5]) {
      const at = Math.ceil(n * m)
      assert(!eligible(aggregate(at - 1, n), true).includes(t))
      assert(eligible(aggregate(at, n), true).includes(t))
      if (n === 4) assert.equal(aggregate(at, n), m)
      if (n === 5 && m % 1)
        assert.deepEqual([aggregate(at - 1, n), aggregate(at, n)], [m - 0.1, m + 0.1])
    }
    assert.equal(eligible(m).includes(t), !t.proposed)
  }
})
test('Review 11 guardians and Review 07 specialists keep their assignments', () => {
  for (let rank = 0; rank < 4; rank++) {
    const tier = members(rank, 'e')[0]
    const power = 137.5 + rank * 50
    const sites = [
      { seed: 1, tier, guardian: true },
      { seed: 2, tier, rival: {} },
      { seed: 3, tier },
      { seed: 4, tier },
    ]
    assert.equal(offers(sites, 100, 100).length, 0)
    const eligible = offers(sites, power, 100, Infinity, true)
    assert.deepEqual(eligible.map((x) => x.seed).sort(), [3, 4])
    assert.deepEqual(offers(sites, power, 100, 1, true), eligible.slice(0, 1))
  }
})
test('Review 10 per-victory proposal uses strongest actual opponent, regardless of order', () => {
  const s = party(generateBuild(36, 0), 20)
  for (const { packages } of table) {
    const limit = Math.max(...packages.map((t) => budget(t).limit))
    for (const result of ['survived', 'dead', 'flee', 'partial'])
      assert.equal(settlement(result, {}, packages), undefined)
    const checked = new Set()
    for (let i = 0; i < 5000 && checked.size < 4; i++) {
      const j = { seed: i, wins: 7, streak: i % 4 }
      const r = settlement('won', j, packages)
      assert.deepEqual(r, settlement('won', j, packages.slice().reverse()))
      assert.equal(r.wealth, [10, 15, 20, 20][j.streak])
      assert.equal(r.wins, 8)
      assert.equal(r.streak, j.streak + 1)
      const { kind, tier } = r.table
      assert.equal(budget(tier).limit, limit)
      if (checked.has(kind)) continue
      checked.add(kind)
      if (kind === 'Skill' || kind === 'Independent') {
        const a = bonus(s, r.table)
        assert.equal(a.skill.points, limit)
        if (kind === 'Independent') assert.equal(a.independent.skills[0].points, limit)
        const next = stepParty(s, a)
        assert.equal(next.build.skills.length, s.build.skills.length + 1)
      }
    }
    assert.equal(checked.size, 4)
  }
})

test('Review 20 lower-tier partner uses only an eligible pair slot and preserves the reward ceiling', () => {
  for (let rank = 1; rank <= 3; rank++) {
    const power = 125 + 50 * rank
    const tier = members(rank, 'e')[0]
    const sites = Array.from({ length: 1000 }, (_, seed) => ({ seed, tier }))
    assert.equal(offers(sites, power - 0.2, 100, Infinity, true).length, 0)
    const draws = offers(sites, power, 100, Infinity, true)
    const lower = draws.filter((e) => e.formation.code === 'adjacent')
    assert(lower.length > 0 && lower.length < draws.length)
    for (const e of lower) {
      const expected = [members(rank, 'f')[0], members(rank - 1, 'f')[0]]
      assert.deepEqual(e.formation.packages, expected)
      assert.equal(
        settlement('won', { seed: e.seed, streak: 0, wins: 0 }, expected.slice().reverse()).table.tier,
        expected[0]
      )
    }
  }
})

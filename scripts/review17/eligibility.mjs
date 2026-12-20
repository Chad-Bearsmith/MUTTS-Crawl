// First 200 BP band only. Eligibility follows the original construction draw.
// No party state, results, exclusions or rerolls enter this selection.
import assert from 'node:assert/strict'
import { discover } from '../../src/dungeon/explore.ts'
import { stream } from '../../src/rules/construction.ts'
import { opponentTier } from '../../src/encounters/scaling.ts'
import { enemyPlans, enemyPlan } from '../../src/rules/enemy.ts'
const random = stream(0x170001)
const tiers = new Map()
let changed = 0,
  stairs = 0
for (let i = 0; i < 2048; i++) {
  const { maps } = discover(random.draw(2 ** 32), i, i % 2 === 1, 200)
  const guards = maps.flatMap((m) => m.spawns.filter((s) => s.guardian))
  assert(guards.length >= 1 && guards.length <= 3)
  assert(maps.at(-1).spawns.includes(guards.at(-1)))
  for (const g of guards) {
    const { seed } = g
    const final = g === guards.at(-1)
    let tier = g.tier
    if (final) {
      assert.equal(g.tier, opponentTier(seed, 200, 'final'))
      tier = stream((seed ^ 0x41acd8b2) >>> 0).draw(3) === 0 ? 'Heroic Boss' : 'Heroic Elite'
      changed += Number(tier !== g.tier)
    } else if (guards.length === 2) {
      assert.equal(g.tier, 'Heroic Elite')
      tier = opponentTier(seed, 200, 'guard', 2)
      assert(['Heroic Foe', 'Basic Boss'].includes(tier))
      stairs++
    }
    if (!final) continue
    const plan = enemyPlan(stream(seed).draw(2 ** 32))
    if (!tiers.has(tier)) tiers.set(tier, [])
    tiers.get(tier).push(plan)
  }
}
assert.equal(tiers.size, 2)
for (const [tier, names] of tiers) {
  assert.deepEqual(new Set(names), new Set(enemyPlans))
  console.log(tier, names.length, new Set(names).size)
}
console.log({ changed, stairs })

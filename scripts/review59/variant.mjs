import { generateDefendedEnemy } from '../../src/rules/archetypes/defenses.ts'
import { enemyPlan } from '../../src/rules/enemy.ts'
import { stream } from '../../src/rules/construction.ts'
import { checkDistinctChoices, hasDamagePlan } from '../../src/rules/buildPolicy.ts'
import { funding } from '../../src/rules/packages.ts'
import { budget } from '../../src/rules/creation.ts'
import assert from 'node:assert/strict'

export function candidate(seed, tier, arm) {
  const b = generateDefendedEnemy(seed, tier, arm)
  checkDistinctChoices(b)
  assert(hasDamagePlan(b, 'enemy'))
  const { left } = funding(tier, b)
  assert(!left.general && !left.earned && !left.defend && left.expertise === budget(tier).expertise)
  return b
}
export function revise(m, arm) {
  const { spec, site } = m
  if (site.rival) return false
  const random = stream(spec.seed)
  const plans = new Set()
  let changed = false
  for (const [i, e] of spec.enemies.entries()) {
    let s = random.draw(2 ** 32)
    while (plans.has(enemyPlan(s))) s = random.draw(2 ** 32)
    plans.add(enemyPlan(s))
    const next = candidate(s, spec.tiers[i], arm)
    assert.deepEqual(e.build.skills[0], next.skills[0])
    if (JSON.stringify(e.build) !== JSON.stringify(next)) changed = true
    e.build = next
  }
  return changed
}

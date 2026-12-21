// Hold the opposing Build fixed. Use different seeds from the full matrix.
import assert from 'node:assert/strict'
import { duel } from '../review165/fresh.mjs'
import { draft, assembleStarter, plans } from '../../src/rules/starters.ts'
import { generateEnemy, enemyPlan, enemyPlans } from '../../src/rules/enemy.ts'
import { priorGenerator } from '../../src/rules/archetypes/variation.ts'
import { stream } from '../../src/rules/construction.ts'

const role = process.argv[2],
  player = plans.includes(role)
assert(player || enemyPlans.includes(role))
const r = stream(0x22d1ae)
const samples = []
while (samples.length < 128) {
  const seed = r.draw(2 ** 32)
  if (player) {
    const c = draft(seed).find((c) => c.plan === role)
    if (c) samples.push([seed, c])
  } else if (enemyPlan(seed) === role) samples.push([seed])
}
const wins = [0, 0]
for (const [i, [seed, c]] of samples.entries()) {
  const fixed = r.draw(2 ** 32),
    key = r.draw(2 ** 32)
  const opponent = player ? generateEnemy(fixed) : assembleStarter(draft(fixed)[i % 3], fixed)
  for (const [j, old] of [true, false].entries()) {
    const p = player ? assembleStarter(c, seed, old) : opponent
    const e = player
      ? opponent
      : generateEnemy(seed, 'Basic Foe', undefined, old ? priorGenerator : false)
    wins[j] += duel(p, e, key, i % 2).won
  }
}
console.log(JSON.stringify({ role, draws: samples.length, wins }))

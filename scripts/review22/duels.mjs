// Same play policy, Mist, initiative seed, draft and opponent on both sides.
// Rotate through multiple rolls per plan so every row includes new variants.
import assert from 'node:assert/strict'
import { duel } from '../review165/fresh.mjs'
import { assembleStarter, plans, draft } from '../../src/rules/starters.ts'
import { enemyPlan, enemyPlans, generateEnemy } from '../../src/rules/enemy.ts'
import { priorGenerator } from '../../src/rules/archetypes/variation.ts'
import { stream } from '../../src/rules/construction.ts'
import { rival } from '../../src/encounters/situations.ts'
import { contexts } from './audit.mjs'

const [part = '0', stride = '1'] = process.argv.slice(2)
const ps = new Map(plans.map((plan) => [plan, []])),
  es = new Map(enemyPlans.map((plan) => [plan, []]))
for (let i = 1; [...ps.values(), ...es.values()].some((pool) => pool.length < 8); i++) {
  assert(i < 20000)
  const seed = Math.imul(i, 0x9e3779b9) >>> 0
  for (const card of draft(seed)) {
    const pool = ps.get(card.plan)
    if (pool.length < 8) pool.push([seed, card])
  }
  const pool = es.get(enemyPlan(seed))
  if (pool.length < 8) pool.push(seed)
}
function compare(plan, foe, key, mist, make) {
  const runs = [true, false].map((original) => {
    const [p, e] = make(original)
    const { won, rounds, acted, foeUses, pc } = duel(p, e, key, mist)
    return { won, rounds, acted, uses: foeUses.length, pc: pc.length }
  })
  console.log(JSON.stringify({ plan, foe, key, runs }))
}

for (const [i, plan] of plans.entries()) {
  if (i % +stride !== +part) continue
  for (const [j, foe] of enemyPlans.entries()) {
    const [seed, card] = ps.get(plan)[(j + Math.floor(i / 8)) % 8]
    const enemy = es.get(foe)[(i + Math.floor(j / 8)) % 8]
    const key = stream(0x165000 + i * 64 + j).draw(2 ** 32)
    compare(plan, foe, key, (i + j) % 2, (original) => [
      assembleStarter(card, seed, original),
      generateEnemy(enemy, 'Basic Foe', undefined, original ? priorGenerator : false),
    ])
  }
}
if (+part === 0) {
  for (const { role, player, tier } of contexts()) {
    for (let i = 1; i <= 12; i++) {
      const key = stream(i + 0x220000).draw(2 ** 32)
      compare('Specialist', role + ' / ' + tier, key, 1, (original) => [
        player,
        rival(role, key, tier, player, 3, original),
      ])
    }
  }
}

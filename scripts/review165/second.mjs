// Second draw, disjoint construction seeds. Every player meets 16 Foes
// and every Foe meets 16 players, eight with Mist and eight without.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { plans, draft, generateBuild } from '../../src/rules/starters.ts'
import { enemyPlans, enemyPlan, generateEnemy } from '../../src/rules/enemy.ts'
import { stream } from '../../src/rules/construction.ts'
import { duel } from './fresh.mjs'
const [out, start = '0', stride = '1'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const ps = new Map(),
  es = new Map()
for (let seed = 10000; ps.size < 64 || es.size < 64; seed++) {
  assert(seed < 20000)
  for (const [slot, c] of draft(seed).entries()) if (!ps.has(c.plan)) ps.set(c.plan, [seed, slot])
  const foe = enemyPlan(seed)
  if (!es.has(foe)) es.set(foe, seed)
}
for (const [i, plan] of plans.entries()) {
  if (i % +stride !== +start) continue
  const [seed, slot] = ps.get(plan),
    p = generateBuild(seed, slot)
  const rows = []
  for (let k = 0; k < 16; k++) {
    const j = (i + 17 * k) % 64,
      foe = enemyPlans[j],
      enemy = es.get(foe)
    const key = stream(0x165f00 + i * 16 + k).draw(2 ** 32),
      mist = k % 2
    try {
      rows.push({ plan, seed, slot, foe, enemy, key, mist, ...duel(p, generateEnemy(enemy), key, mist) })
    } catch (e) {
      console.error({ plan, seed, slot, foe, enemy, key, mist })
      throw e
    }
  }
  writeFileSync(join(out, 'p' + i + '.json'), JSON.stringify(rows))
}

// Run against the original and the staged generators on the same seeds.
import { draft, plans } from '../../src/rules/starters.ts'
import { enemyPlans } from '../../src/rules/enemy.ts'
const trios = new Map(),
  counts = new Map()
let previous = [],
  adjacent = 0
for (let i = 1; i <= 2048; i++) {
  const current = draft(Math.imul(i, 0x9e3779b9) >>> 0).map((t) => t.plan)
  if (current.some((n) => previous.includes(n))) adjacent++
  for (const n of current) counts.set(n, 1 + (counts.get(n) ?? 0))
  const key = current.sort().join('|')
  trios.set(key, 1 + (trios.get(key) ?? 0))
  previous = current
}
console.log(
  JSON.stringify({
    players: plans.length,
    enemies: enemyPlans.length,
    seen: counts.size,
    trios: trios.size,
    mostFrequent: Math.max(...trios.values()),
    adjacent,
    seed0: draft(0).map((t) => t.plan),
  })
)

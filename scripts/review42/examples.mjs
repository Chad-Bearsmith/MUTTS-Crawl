// Replay the gallery with game decisions, including rare roles and gated tiers.
// These are reachability probes. Never count retries in the matched win rates.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { generateBuild } from '../../src/rules/starters.ts'
import { party, stepParty } from '../../src/rules/party.ts'
import { bonus, otherBonus } from '../../src/journey/goods.ts'
import { highCards } from './gallery.mjs'
import { fight, draw } from '../review41/fights.mjs'
const { sample } = JSON.parse(readFileSync('.artifacts/review42/full.json', 'utf8'))
sample.push(...highCards(sample))
let probes = 0,
  delayed = 0,
  interposed = 0
const misses = []
for (const [i, x] of sample.entries()) {
  let s = party(generateBuild(x.seed, x.choice, false, 'adaptive'), x.seed)
  s.partners = 'adaptive'
  if (x.key === 'reward') {
    const table = { kind: 'Independent', relief: false, seed: x.ticket, tier: x.tier }
    const a = bonus(s, table)
    s = stepParty(s, x.alternate ? otherBonus(s, table, a) : a)
  }
  const p = s.build.independent.at(-1).skills[0]
  assert.equal(p.name, x.role)
  let r
  for (let j = 0; j < 18; j++) {
    const { foe, dice } = draw((i * 17 + 7 * j) % 512, 'adaptive')
    probes++
    r = fight(s.build, foe, dice, false, j % 2 === 1)
    if (r.helped || r.scheduled || r.redirected) break
  }
  if (r.scheduled && !r.helped) delayed++
  if (r.redirected && !r.helped) interposed++
  if (!r.helped && !r.scheduled && !r.redirected) misses.push([i, x.role, x.plan, x.tier, r.used])
}
console.log({ purchases: sample.length, probes, delayed, interposed, misses })
assert.deepEqual(misses, [])

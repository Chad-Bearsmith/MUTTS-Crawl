// Hold the actual starting character fixed and only vary the specialist.
// A shared environment makes the Crab eligible. Support is required for Cantor.
import assert from 'node:assert/strict'
import { duel } from '../review165/fresh.mjs'
import { draft, assembleStarter } from '../../src/rules/starters.ts'
import { matchups, rival } from '../../src/encounters/situations.ts'
import { stream } from '../../src/rules/construction.ts'

const role = process.argv[2]
assert(['Night Heron', 'Dissonant Cantor', 'Steam Crab'].includes(role))
const rng = stream(0x227137)
const records = []
const roster = new Set()
for (let i = 0; i < 10000 && records.length < 256; i++) {
  const seed = rng.draw(2 ** 32)
  const card = draft(seed)[i % 3]
  const player = assembleStarter(card, seed)
  if (!matchups(player, 'Basic Foe', 3).roles.includes(role)) continue
  roster.add(card.plan)
  const key = rng.draw(2 ** 32),
    enemy = rng.draw(2 ** 32)
  const wins = [true, false].map(
    (original) => duel(player, rival(role, enemy, 'Basic Foe', player, 3, original), key, 1).won
  )
  records.push(wins)
}
assert.equal(records.length, 256)
console.log(
  JSON.stringify({
    role,
    plans: roster.size,
    before: records.filter(([a]) => a).length,
    after: records.filter(([, b]) => b).length,
    flips: records.filter(([a, b]) => a !== b).length,
  })
)

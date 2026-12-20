// Follow the established Review 11 Journey policy with six solo starters
// and two Independent starters from the new pool. Keep the first of each.
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { draft, generateBuild } from '../../src/rules/starters.ts'
import { encode, restore } from '../../src/journey/journey.ts'
import { play } from '../review11-play.mjs'
import { playerNotes } from './players.ts'
const rows = [],
  quota = [6, 2]
for (let seed = 0; quota.some(Boolean); seed++) {
  assert(seed < 2000)
  const slot = seed % 3,
    name = draft(seed)[slot].plan
  if (!Object.hasOwn(playerNotes, name) || rows.some((r) => r.name === name)) continue
  const child = generateBuild(seed, slot).independent.length
  if (!quota[child]) continue
  quota[child]--
  const before = rows.length
  play(seed, 4, (j, visit) => {
    if (visit !== 4) return false
    const saved = encode(j)
    const restored = restore(saved)
    assert.equal(encode(restored), saved)
    assert.deepEqual(restored.party, j.party)
    const line = {
      name,
      seed,
      slot,
      child,
      visit,
      commands: j.history.length,
      wins: j.wins,
      clears: j.world.completions,
    }
    console.log(line)
    rows.push(line)
    return true
  })
  assert.equal(rows.length, before + 1)
}
writeFileSync(process.argv[2], JSON.stringify(rows))

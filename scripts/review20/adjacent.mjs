// A Boss-budget lead already has the same Build as the next power's Foe.
// Revisit the pair at the next solo step before recommending a crossover.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { generateEnemy } from '../../src/rules/enemy.ts'
import { schedule, pairs } from '../review19/play.mjs'
import { town, members, trial } from './study.mjs'
const [root, rankString = '0'] = process.argv.slice(2)
const rank = +rankString,
  deck = schedule(201)
const dir = join(root, 'adjacent-' + rank)
mkdirSync(dir, { recursive: true })
const target = 175 + 50 * rank
for (let k = 0; k < (rank ? 16 : 32); k++) {
  const index = (k * 19) % 64
  const file = join(dir, index + '.json')
  if (existsSync(file)) continue
  const j = town(root, pairs[index % 8], target)
  if (!j) continue
  const panel = deck[index]
  const lead = (tier) => generateEnemy(panel.seeds[0], tier)
  assert.deepEqual(lead(members(rank, 'b')[0]), lead(members(rank + 1, 'f')[0]))
  const rows = [trial(j, panel, rank, 'bf', k === 0), trial(j, panel, rank + 1, 'ff', k === 1)].map(
    (r) => ({ ...r, index, target, stage: 'adjacent' })
  )
  assert.equal(rows[0].die, rows[1].die)
  writeFileSync(file, JSON.stringify(rows))
  console.log(rank, index, rows.map((x) => x.won).join(''))
}

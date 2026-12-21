// Keep each Marksman and combat seed fixed. Measure the solo opener, a
// random different plan in the Foe slot, and later growth against the
// exact same Copper Swarm pair. No change to the two original trials.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { schedule } from '../review19/play.mjs'
import { town, trial } from './study.mjs'
const [root, offset = 0, stride = 1] = process.argv.slice(2)
const dir = join(root, 'followup')
mkdirSync(dir, { recursive: true })
const deck = schedule(202)
for (let index = +offset; index < 64; index += +stride) {
  const file = join(dir, index + '.json')
  if (existsSync(file)) continue
  const [matched] = JSON.parse(readFileSync(join(root, 'synergy', index + '.json')))
  const { seed, draw, shooter, partner } = matched
  const other = deck[index]
  assert.equal(draw, other.draw)
  const slot = other.plans.findIndex((p) => !['Marksman', 'Copper Swarm'].includes(p))
  const panel = { draw, seeds: [shooter, other.seeds[slot]], plans: ['Marksman', other.plans[slot]] }
  const j = town(root, seed, 137.5)
  const rows = [
    trial(j, panel, 0, 'e', index === 0),
    trial(j, panel, 0, 'ef', index === 1),
    trial(
      town(root, seed, 150),
      { draw, seeds: [shooter, partner], plans: ['Marksman', 'Copper Swarm'] },
      0,
      'ef',
      index === 2
    ),
  ].map((r, k) => ({ ...r, index, stage: ['solo', 'other', 'later'][k] }))
  assert.equal(rows[0].die, matched.die)
  writeFileSync(file, JSON.stringify(rows))
  console.log(index, seed, rows.map((r) => r.won).join(''))
}

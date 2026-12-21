// Reconstruct the first rested crossing of each threshold from actual decisions.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { serialize } from 'node:v8'
import { gzipSync, gunzipSync } from 'node:zlib'
import { journey, advance } from '../../src/journey/journey.ts'
import { powerValue } from '../../src/encounters/scaling.ts'
import { seeds } from '../review15-earn.mjs'
import { load } from '../review13.mjs'
const [root, baseline, repeat, offset = '0', stride = '1'] = process.argv.slice(2)
const dir = join(root, 'parties')
mkdirSync(dir, { recursive: true })
const jobs = []
for (const seed of seeds)
  for (const arm of ['take', 'universal']) {
    const key = seed + '-' + arm,
      base = join(arm === 'take' ? baseline : repeat, key)
    if (existsSync(base + '.save.gz')) jobs.push({ seed, arm, key, base })
  }
assert.equal(jobs.length, 28)
for (const [i, { seed, arm, key, base }] of jobs.entries()) {
  if (i % +stride !== +offset) continue
  const dst = join(dir, key)
  if (existsSync(dst + '.json')) continue
  const read = (t) => JSON.parse(gunzipSync(readFileSync(base + '.' + t + '.gz')))
  const { choice, identity, history } = read('save'),
    { rows } = read('data')
  let j = journey(seed, choice, identity)
  const seen = new Set(),
    entries = []
  for (const row of rows) {
    const thresholds = [
      100, 110, 120, 125, 130, 135, 140, 145, 150, 155, 160, 165, 170, 175, 185, 200,
    ].filter((t) => row.power >= t && !seen.has(t))
    for (const t of thresholds) seen.add(t)
    if (!thresholds.length) continue
    for (let n = j.history.length; n < row.commands; n++) j = advance(j, history[n])
    const power = powerValue(j.party.build)
    assert.equal(power, row.power)
    assert.equal(j.visits, row.attempt)
    assert(
      j.place === 'town' &&
        !j.battle &&
        !j.dungeon &&
        !j.party.pending &&
        !j.training &&
        j.party.field[0].damage === 0
    )
    for (const band of [150, 175, 200]) {
      if (thresholds.includes(band)) assert.deepEqual(j.party, load(base + '-' + band + '.bin.gz').party)
    }
    const info = {
      seed,
      arm,
      plan: row.plan,
      power,
      attempt: row.attempt,
      commands: row.commands,
      thresholds,
      innate: row.innate,
      defend: row.total,
      stamina: row.stamina,
    }
    entries.push(info)
    writeFileSync(
      dst + '-' + row.attempt + '.bin.gz',
      gzipSync(serialize({ seed, choice, party: j.party, info }))
    )
  }
  assert(seen.has(175))
  writeFileSync(dst + '.json', JSON.stringify(entries))
  console.log(key, entries.length, entries.at(-1).commands)
}

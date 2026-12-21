// Repeat the two same-plan pairs, two other low-clear parties, and
// two other higher-clear parties. Stop at the same 72-visit cap.
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { earn } from '../review15-earn.mjs'
import { parseSave } from '../../src/journey/saves.ts'
import { encode } from '../../src/journey/journey.ts'
import { load } from '../review13.mjs'
import { powerBand } from '../../src/encounters/scaling.ts'
const [dir, start = '0', stride = '1', job = 'earn'] = process.argv.slice(2)
mkdirSync(dir, { recursive: true })
const panel = [8, 16, 36, 26, 17, 75, 22, 34]
for (const [i, seed] of panel.entries()) {
  if (i % +stride !== +start) continue
  const key = join(dir, seed + '-universal')
  if (job === 'earn') {
    if (!existsSync(key + '.data.gz')) earn(dir, seed, 'universal')
  } else {
    assert.equal(job, 'check')
    const read = (ext) => gunzipSync(readFileSync(key + '.' + ext + '.gz')).toString()
    const raw = read('save'),
      j = parseSave(raw)
    const last = JSON.parse(read('data')).rows.at(-1)
    assert.equal(j.seed, seed)
    assert.equal(encode(j), raw)
    assert.equal(j.visits, last.attempt)
    assert.equal(powerBand(j.party.build), last.band)
    assert.deepEqual(j.party, load(key + '-' + last.band + '.bin.gz').party)
    console.log(seed, j.visits, last.band, j.history.length)
  }
}

// Compare actual exports with the frozen public 0.8.11 state, including
// progression, map, party, offers, visits and the entire decision history.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { encode, advance, currentGenerator, slot } from '../../src/journey/journey.ts'
import { parseSave } from '../../src/journey/saves.ts'
import { seeds } from '../review15-earn.mjs'
import { load } from '../review13.mjs'
const [dir, start = '0', stride = '1', source = 'public'] = process.argv.slice(2)
for (const [i, seed] of seeds.entries()) {
  if (i % +stride !== +start) continue
  const file = join(dir, seed + '-take')
  let raw = gunzipSync(readFileSync(file + '.save.gz')).toString()
  const { j } = load(file + '.replay.gz')
  // The isolated 16.5 review never wrote public save IDs. Only this test
  // fixture is tagged for comparison, never a player file or its decisions.
  const legacy = source === 'public' ? true : undefined
  if (!legacy) {
    const data = JSON.parse(raw)
    assert.equal(source, 'study')
    assert.equal(data.version, 'review165-offline')
    assert.equal(data.generator, 'bellwater-5')
    assert.throws(() => parseSave(raw))
    raw = JSON.stringify({ ...data, version: slot, generator: currentGenerator })
  }
  const loaded = parseSave(raw)
  assert.equal(loaded.legacy, legacy)
  assert.equal(encode(loaded), raw)
  assert.deepStrictEqual(loaded, { ...j, legacy })
  assert.equal(advance(loaded, { type: 'explore', native: true }).legacy, legacy)
  console.log(seed, j.history.length, j.visits)
}

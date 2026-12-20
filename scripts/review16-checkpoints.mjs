// Offline input for Review 16. Replay each complete Journey on the current engine.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { serialize } from 'node:v8'
import { gunzipSync, gzipSync } from 'node:zlib'
import { parseSave } from '../src/journey/saves.ts'
import { encode } from '../src/journey/journey.ts'
import { seeds, summary } from './review15-earn.mjs'
import { load } from './review13.mjs'

const [out, route = 'take', start = '0', stride = '1'] = process.argv.slice(2)
for (const [i, seed] of seeds.entries()) {
  if (i % +stride !== +start) continue
  const key = join(out, seed + '-' + route)
  const dest = key + '.replay.gz'
  if (existsSync(dest)) continue
  const read = (ext) => gunzipSync(readFileSync(key + '.' + ext + '.gz')).toString()
  const raw = read('save')
  const j = parseSave(raw)
  const { rows } = JSON.parse(read('data'))
  const row = rows.at(-1)
  assert.equal(encode(j), raw)
  assert.equal(j.seed, seed)
  assert.equal(j.visits, row.attempt)
  assert.equal(j.history.length, row.commands)
  assert.equal(j.world.completions, row.clears)
  assert.equal(j.place, 'town')
  assert(!j.battle && !j.training && !j.dungeon && !j.party.pending)
  for (const [k, v] of Object.entries(summary(j.party.build))) assert.equal(row[k], v)
  if (row.band === 200) {
    assert.equal(j.party.field[0].damage, 0)
    assert(rows.slice(0, -1).every((x) => x.band < 200))
    assert.deepEqual(j.party, load(key + '-200.bin.gz').party)
  } else assert.equal(j.visits, 72)
  writeFileSync(dest, gzipSync(serialize({ j, row })))
  console.log(seed, row.band, j.history.length)
}

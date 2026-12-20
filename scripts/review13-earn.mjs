// Reuse exported histories and earn a third set of Journeys with balanced
// Universal purchases. Scratch snapshots are local inputs for offline trials.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { serialize } from 'node:v8'
import { gzipSync, gunzipSync } from 'node:zlib'
import { play } from './review11-play.mjs'
import { checkpoints, readCheckpoint, checkpointStats } from './review12.mjs'
import { powerBand } from '../src/encounters/scaling.ts'
import { encode } from '../src/journey/journey.ts'

const [source, out, start = '0', stride = '1'] = process.argv.slice(2)
const folder = join(out, 'parties')
mkdirSync(folder, { recursive: true })
const all = checkpoints(join(source, 'earned'))
const list = all
  .filter((s) => s.band === 200)
  .flatMap((s) => ['health', 'stamina', 'mixed'].map((priority) => ({ ...s, priority })))
for (const s of all.filter((s) => s.band === 175)) list.push({ ...s, priority: 'health' })
for (let i = +start; i < list.length; i += +stride) {
  const info = list[i]
  const { seed, priority, band } = info
  const dest = join(folder, priority + '-' + info.key + '.gz')
  if (existsSync(dest)) continue
  function save(j) {
    assert.equal(j.place, 'town')
    assert.equal(j.seed, seed)
    assert.equal(j.party.field[0].damage, 0)
    const stats = { priority, ...checkpointStats(j, powerBand(j.party.build), j.visits) }
    const { choice, party } = j
    writeFileSync(dest, gzipSync(serialize({ stats, seed, choice, party })))
    console.log(priority, seed, stats.bp, stats.attempt)
  }
  if (priority === 'mixed') {
    play(
      seed,
      72,
      (j, n) => {
        if (n < 72 && powerBand(j.party.build) < band) return false
        writeFileSync(join(out, 'mixed-' + seed + '.save.gz'), gzipSync(encode(j)))
        save(j)
        return true
      },
      (j) => {
        const [h, s] = j.party.build.universal
        assert.equal(h.name, 'Health')
        return s.points < h.points
      }
    )
  } else {
    if (priority === 'stamina') {
      info.file = join(source, 'stamina', seed + '.save.gz')
      info.attempt = JSON.parse(
        gunzipSync(readFileSync(join(source, 'stamina', info.key + '.json.gz')))
      ).stats.attempt
    }
    save(readCheckpoint(info))
  }
}

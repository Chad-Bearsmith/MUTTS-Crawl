// Earn checkpoint saves through the native Journey commands used in Review 11.
// node scripts/review12-earn.mjs <output folder> [seeds...]
import { play } from './review11-play.mjs'
import { encode } from '../src/journey/journey.ts'
import { powerBand, powerValue } from '../src/encounters/scaling.ts'
import { draft } from '../src/rules/starters.ts'
import { writeFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const [out, ...args] = process.argv.slice(2)
const seeds = args.length
  ? args.map(Number)
  : [8, 16, 20, 53, 2, 9, 13, 21, 22, 17, 12, 23, 26, 29, 34, 36, 51, 75, 86, 102]
mkdirSync(out, { recursive: true })
for (const seed of seeds) {
  const taken = new Set(),
    limit = 72
  play(seed, limit, (j, attempt) => {
    const band = powerBand(j.party.build)
    const end = band >= 200 || attempt === limit
    if (!taken.has(band) || end) {
      taken.add(band)
      console.log(
        JSON.stringify({
          seed,
          plan: draft(seed)[seed % 3].plan,
          attempt,
          clears: j.world.completions,
          wins: j.wins,
          power: powerValue(j.party.build),
          band,
          end,
        })
      )
      if (band >= 150) {
        assert.equal(j.place, 'town')
        assert(!j.dungeon && !j.training && !j.battle && !j.party.pending)
        const file = join(out, [seed, band, attempt].join('-') + '.json.gz')
        writeFileSync(file, gzipSync(encode(j)))
      }
    }
    return end
  })
}

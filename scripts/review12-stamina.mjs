// Re-earn the same starting seeds with the other Universal choice. Effects
// include the resulting differences in victories, loot and Improvements.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { play } from './review11-play.mjs'
import { checkpoints, duel, schedule, checkpointStats } from './review12.mjs'
import { opponent } from './review12-opening.mjs'
import { powerBand } from '../src/encounters/scaling.ts'
import { encode } from '../src/journey/journey.ts'
const [source, out, start = '0', stride = '1'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const samples = checkpoints(source).filter((s) => s.band === 200)
for (let idx = +start; idx < samples.length; idx += +stride) {
  const { seed, key } = samples[idx],
    file = join(out, key + '.json.gz')
  if (existsSync(file)) continue
  play(
    seed,
    72,
    (j, attempt) => {
      const b = j.party.build,
        band = powerBand(b)
      if (attempt < 72 && band < 200) return false
      const stats = checkpointStats(j, band, attempt)
      const trials = []
      writeFileSync(join(out, seed + '.save.gz'), gzipSync(encode(j)))
      if (band === 200) {
        for (const draw of schedule(3)) {
          for (const arm of ['ceiling', 'late']) {
            const tier = 'Heroic Boss'
            const result = duel(
              j,
              draw,
              tier,
              j.party,
              arm === 'late' ? opponent(draw, true) : undefined
            )
            trials.push({ seed, band, draw, arm, tier, ...result })
          }
        }
      }
      writeFileSync(file, gzipSync(JSON.stringify({ stats, trials })))
      console.log(
        seed,
        stats.stamina,
        stats.bp,
        attempt,
        ...['ceiling', 'late'].map((a) => trials.filter((x) => x.won && x.arm === a).length)
      )
      return true
    },
    true
  )
}

// Follow Review 18's actual Journey policy past 200. Keep first rested
// crossings, even when multiple checks fall on the same completion.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { serialize } from 'node:v8'
import { gzipSync } from 'node:zlib'
import { earn } from '../review15-earn.mjs'
import { pairs } from '../review19/play.mjs'
const [root, route, offset = '0', stride = '1', max = '160'] = process.argv.slice(2)
assert(['take', 'universal'].includes(route))
const dir = join(root, 'town')
mkdirSync(dir, { recursive: true })
for (const [i, seed] of [36, 26, 34, 8, 16, 75, 17, 22].entries()) {
  if (i % +stride !== +offset) continue
  assert(pairs.includes(seed))
  const path = join(dir, seed + '-' + route)
  if (existsSync(path + '.data.gz')) continue
  const pending = new Set([125, 137.5, 150, 175, 187.5, 200, 225, 237.5, 250, 275, 287.5, 300])
  earn(dir, seed, route, {
    limit: +max,
    ceiling: 300,
    observe(j, row) {
      const targets = Array.from(pending).filter((t) => row.power >= t)
      if (!targets.length) return
      assert(
        j.place === 'town' &&
          !j.training &&
          !j.battle &&
          !j.dungeon &&
          !j.party.pending &&
          j.party.field[0].damage === 0
      )
      const info = { ...row, arm: route, thresholds: targets }
      for (const t of targets) {
        pending.delete(t)
        writeFileSync(
          path + '-' + t + '.checkpoint.gz',
          gzipSync(serialize({ seed, choice: j.choice, party: j.party, info }))
        )
      }
      console.log(Date.now(), seed, route, targets, row.power, row.attempt, row.commands)
    },
  })
}

// Independently trace one changed assignment per original Build and party.
// The Review 13 observer sums resolved direct attacks rather than reading
// the owner's change in Damage Value across the entire opening.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { join } from 'node:path'
import { load, trial } from './review13.mjs'
import { seeds } from './review15-earn.mjs'
import { generateEnemy } from '../src/rules/enemy.ts'

const [out, start = '0', stride = '1'] = process.argv.slice(2)
for (const [i, seed] of seeds.entries()) {
  if (i % +stride !== +start) continue
  const file = join(out, seed + '-take')
  const resultFile = file + '-direct-48.json.gz'
  if (!existsSync(file + '-200.bin.gz')) continue
  const j = load(file + '-200.bin.gz')
  const rows = JSON.parse(gunzipSync(readFileSync(resultFile)))
  let checks = 0
  for (const name of ['Kiln', 'Molting']) {
    const m = rows.findLast((r) => r.a === name && r.a !== r.b)
    if (!m) continue
    for (const branch of m.results.slice(0, 2)) {
      const p = trial(j, m.draw, m.tier, 'live', (spec) => {
        if (branch.plan === m.a)
          assert.deepEqual(spec.enemies[0].build, generateEnemy(branch.buildSeed, m.tier))
        else spec.enemies[0].build = generateEnemy(branch.buildSeed, m.tier)
        return spec
      })
      assert.equal(p.first, branch.first)
      assert.equal(p.won, branch.won)
      assert.equal(p.round, branch.rounds + 2)
      if (p.first === 'enemy0') {
        assert.equal(p.damage, branch.pressure)
        assert.equal(p.answer, branch.acted)
      }
      checks++
    }
  }
  console.log(seed, checks)
}

// Check scope even at bands beyond the combat sample. No character growth or
// fight outcomes are inferred from these independent map-generation checks.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { discover } from '../src/dungeon/explore.ts'
import { budget, enemyPackages } from '../src/rules/creation.ts'
import { stream } from '../src/rules/construction.ts'
import { enemyPlan } from '../src/rules/enemy.ts'
import { matchups } from '../src/encounters/situations.ts'
import { alternatives, original, pool, boss } from './review16.mjs'

const [out] = process.argv.slice(2)
const rows = []
assert.equal(pool.length, 8)
assert.deepEqual(matchups({ skills: [], independent: [] }, boss).roles, [])
const bands = [...new Set(enemyPackages.map((t) => budget(t).limit))]
for (const band of bands) {
  const r = stream(0x160001)
  const stats = {
    band,
    entries: 0,
    mandatory: 0,
    final: 0,
    stair: 0,
    optionalReserved: 0,
    changedFinal: 0,
    changedStair: 0,
  }
  for (let k = 0; k < 1024; k++) {
    const { maps } = discover(r.draw(2 ** 32), k, k % 4 === 0, band)
    stats.entries++
    for (const map of maps)
      for (const e of map.spawns) {
        const final = map === maps.at(-1)
        const isBoss = e.tier === boss
        const p = original(e)
        const rare = isBoss && (p === 'Kiln' || p === 'Molting')
        const a = alternatives(e)
        if (e.guardian) {
          stats.mandatory++
          if (isBoss) stats[final ? 'final' : 'stair']++
        } else if (rare) stats.optionalReserved++
        if (!rare || !e.guardian) assert.equal(a.size, 0)
        else {
          assert.deepEqual([...a.keys()].sort(), [...pool].sort())
          assert.deepEqual([...a], [...alternatives(e)])
          for (const [name, seed] of a) assert.equal(enemyPlan(seed), name)
          stats[final ? 'changedFinal' : 'changedStair']++
        }
      }
  }
  assert.equal(stats.changedFinal > 0, [200, 225].includes(band))
  assert.equal(stats.changedStair > 0, [225, 250, 275].includes(band))
  console.log(stats)
  rows.push(stats)
}
writeFileSync(join(out, 'scope.json'), JSON.stringify(rows))

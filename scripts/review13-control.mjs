// Earlier stages, one common encounter seed per standard plan, released AI.
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { mkdirSync, existsSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { journey } from '../src/journey/journey.ts'
import { draft } from '../src/rules/starters.ts'
import { schedule } from './review12.mjs'
import { trial, load, parties } from './review13.mjs'

const [root] = process.argv.slice(2)
const dest = join(root, 'earlier')
mkdirSync(dest, { recursive: true })
const seeds = [8, 16, 20, 53, 2, 9, 13, 21, 22, 17, 23, 26, 29, 34, 36, 51, 75, 86, 102]
assert.equal(new Set(seeds.map((n) => draft(n)[n % 3].plan)).size, 19)
const list = schedule(1)
assert(list.every((n) => schedule(3).includes(n)))
function run(j, tier) {
  const file = join(dest, j.seed + '-' + j.stats.band + '.gz')
  if (existsSync(file)) return
  const rows = list.map((seed) => trial(j, seed, tier))
  writeFileSync(file, gzipSync(JSON.stringify(rows)))
  console.log(tier, j.seed, rows.filter((r) => r.answer).length)
}
for (const seed of seeds) {
  const j = journey(seed, seed % 3)
  run({ ...j, stats: { priority: 'fresh', band: 100 } }, 'Basic Foe')
}
const elites = parties(root).filter((f) => f.endsWith('-175.gz'))
assert.equal(elites.length, 19)
for (const f of elites) run(load(f), 'Heroic Elite')

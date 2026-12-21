import { sample } from './sample.mjs'
// Replay only a preselected subset of generated active sites, paired with the
// identical starting opponents and dice on clear ground. No DOM or telemetry.
import { readFileSync, appendFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { environment } from './catalog.mjs'
import { generateBuild } from '../../src/rules/starters.ts'
import { expedition, specialist } from '../../src/encounters/generate.ts'
import { trial } from './trial.mjs'
const dir = '.artifacts/frequency/'
const worker = Number(process.argv[2] ?? 0),
  workers = Number(process.argv[3] ?? 1)
const rows = [0, 128].flatMap((k) =>
  readFileSync(dir + 'sites-' + k + '.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((x) => JSON.parse(x))
)
const out = dir + 'fights-' + worker + '.jsonl'
writeFileSync(out, '')
let count = 0
const players = new Map()
for (const [i, row] of rows.entries()) {
  if (row.id === 'clear' || i % workers !== worker || !sample(row.seed)) continue
  const { origin, choice: slot, seed, tier, kind, id, pattern, mist } = row
  if (!players.has(origin)) players.set(origin, generateBuild(origin, slot))
  const b = players.get(origin)
  const rival = specialist(seed, tier, b, mist)
  assert.equal(!!rival, row.special)
  const spec = expedition({ kind, choice: slot, seed, tier }, b, rival)
  try {
    const withZone = trial({ ...spec, environments: environment(id, pattern) }, true)
    const clear = trial(spec, false)
    const result = {
      origin,
      site: row.site,
      seed,
      id,
      pattern,
      where: row.where,
      signals: withZone.signals,
      zoneStart: withZone.home,
      plainStart: clear.home,
      deploy: withZone.home.enemy0 !== clear.home.enemy0,
      move: JSON.stringify(withZone.moves) !== JSON.stringify(clear.moves),
      rounds: withZone.rounds,
      control: clear.rounds,
      won: withZone.win,
      controlWon: clear.win,
    }
    appendFileSync(out, JSON.stringify(result) + '\n')
    count++
  } catch (e) {
    console.error(row)
    throw e
  }
}
console.log({ worker, count })

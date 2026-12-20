// Check the default Review 12 study for missing cells, duplicate observations
// and unpaired comparisons before aggregating. No game files are written.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { join } from 'node:path'
import { checkpoints, schedule } from './review12.mjs'
import { generateEnemy } from '../src/rules/enemy.ts'
import { stream } from '../src/rules/construction.ts'

const root = process.argv[2]
const first = schedule(3),
  second = schedule(3, 0xe2b391f0)
const samples = checkpoints(join(root, 'earned'))
assert.equal(samples.filter((s) => s.band === 175).length, 19)
assert.equal(samples.filter((s) => s.band === 200).length, 11)
const totals = new Map()
function record(group, rows) {
  const cell = totals.get(group) ?? { cases: 0, wins: 0, first: 0, turn: 0 }
  for (const r of rows) {
    cell.cases++
    cell.wins += r.won
    cell.first += r.pcFirst ?? 0
    cell.turn += Number(!!(r.turn ?? r.reached))
  }
  totals.set(group, cell)
}
for (const { key, band, seed, attempt } of samples) {
  function load(group) {
    return JSON.parse(gunzipSync(readFileSync(join(root, group, key + '.json.gz'))))
  }
  function compare(group, rows, draws, arms) {
    assert.equal(rows.length, draws.length * arms.length)
    for (const arm of arms) {
      const cells = rows.filter((r) => r.arm === arm)
      assert.deepEqual(
        cells.map((r) => r.draw),
        draws
      )
      assert(cells.every((r) => r.band === band && r.seed === seed && [0, 1].includes(r.won)))
      record([group, band, arm].join('/'), cells)
    }
  }
  const main = load('duels')
  assert.equal(main.stats.attempt, attempt)
  compare('primary', main.trials, first, ['ceiling', 'lower', 'relieved'])
  const routes = load('routes')
  assert.equal(routes.length, 16)
  for (const count of [2, 3]) {
    const selected = routes.filter((r) => r.count === count)
    for (const location of ['Flooded Belfry', 'Sunken Kiln']) {
      const draws = selected.filter((r) => r.location === location)
      assert.equal(new Set(draws.map((r) => r.visit)).size, 4)
    }
    const stairs =
      band === 175 ? ['Basic Foe', 'Basic Elite'] : ['Basic Elite', ['Basic Boss', 'Heroic Foe']]
    const normal = band === 175 ? ['Basic Boss', 'Heroic Foe'] : ['Heroic Elite']
    for (const r of selected) {
      assert(r.seed === seed && r.band === band && r.floors >= count)
      assert(
        r.camps <= count - 1 && r.won <= r.reached && r.reached === Number(r.stairsWon === count - 1)
      )
      assert(
        (band === 175 ? ['Basic Boss', 'Heroic Elite'] : ['Heroic Elite', 'Heroic Boss']).includes(
          r.tier
        )
      )
      if (count === 2) assert(normal.includes(r.first) && !r.second)
      else assert(r.first === stairs[0] && [stairs[1]].flat().includes(r.second))
    }
    record('route/' + band + '/' + count, selected)
  }
  if (band === 200) {
    const opening = load('open')
    compare(
      'primary',
      opening.filter((r) => r.group === 'original'),
      first,
      ['cover', 'late']
    )
    compare(
      'repeat',
      opening.filter((r) => r.group === 'repeat'),
      second,
      ['ceiling', 'cover', 'late']
    )
    const other = load('stamina')
    assert.equal(other.stats.seed, seed)
    if (other.stats.band === 200) compare('stamina', other.trials, first, ['ceiling', 'late'])
    else assert(other.stats.attempt === 72 && !other.trials.length)
  }
}
console.log('For routes, turn counts parties reaching the final guardian. First is unused.')
console.table(Object.fromEntries(totals))

// Distinguish an opening Defend from a later conditional defense.
const guards = new Map()
for (const draw of [...first, ...second]) {
  const ss = generateEnemy(stream(draw).draw(2 ** 32), 'Heroic Boss').skills
  const g = ss.find((s) => s.labels.includes('Defend') && s.labels.includes('1 Free'))
  const label = g?.labels.find((s) => /^(Under|Over|Cooldown)/.test(s)) ?? 'None'
  guards.set(label, (guards.get(label) ?? 0) + 1)
}
console.table(Object.fromEntries(guards))

// Recompute the published comparisons from the per-fight evidence.
import assert from 'node:assert/strict'
import { load, totals } from './stats.mjs'

const [old, final, mute, repeat] = ['old', 'final', 'mute', 'repeat'].map(load)
for (const records of [old, final, mute]) {
  assert.equal(records.length, 1024)
  records.forEach(({ i, plan }, index) => {
    assert.equal(i, index)
    assert.equal(plan, final[i].plan)
  })
}
function changes(rows, base) {
  let gains = 0,
    losses = 0
  for (const row of rows) {
    const before = base[row.i]
    assert.equal(before.role, row.role)
    if (row.won > before.won) gains++
    if (row.won < before.won) losses++
  }
  return { gains, losses }
}
for (const [name, start, end] of [
  ['Starting', 0, 512],
  ['Reward', 512, 1024],
]) {
  const sample = final.slice(start, end)
  const a = totals(old.slice(start, end)),
    b = totals(sample),
    c = totals(mute.slice(start, end))
  assert.equal(c.sumused, 0)
  const { gains, losses } = changes(sample, mute)
  assert.equal(c.won + gains - losses, b.won)
  console.log(name, {
    previous: a.won,
    revised: b.won,
    withheld: c.won,
    gains,
    losses,
    helped: [a.helped, b.helped],
    weak: [a.weak, b.weak],
    lost: [a.lost, b.lost],
  })
  if (start)
    for (const i of [512, 768])
      console.log(
        'Reward sample',
        i,
        [old, final].map((list) => totals(list.slice(i, i + 256)).helped)
      )
}
const apart = final.filter((row) => row.i < 512 && row.separated)
assert(apart.every((row) => old[row.i].separated))
console.log(
  'Separated',
  apart.length,
  totals(apart.map((row) => old[row.i])).helped,
  totals(apart).helped
)
assert.equal(new Set(repeat.map((r) => r.i)).size, repeat.length)
const base = repeat.map((r) => final[r.i])
const all = totals(final)
console.log('Free declarations', all.sumused, 'AP lost', all.sumpaid)
console.log('Paid repeats', {
  eligible: repeat.length,
  attempts: repeat.reduce((n, r) => n + (r.repeats ?? 0), 0),
  fights: repeat.filter((r) => r.repeats).length,
  original: totals(base).won,
  revised: totals(repeat).won,
  ...changes(repeat, final),
})

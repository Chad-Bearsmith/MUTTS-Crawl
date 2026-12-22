import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { read } from './evidence.mjs'
import { join, tally, stats } from './stats.mjs'
const group = (key) => [0, 1, 2].flatMap((i) => read('review38/' + key + '-' + i))
const load = (file) => JSON.parse(readFileSync('.artifacts/review38/' + file + '.json', 'utf8'))
const count = (rs, f) => rs.filter(f).length
const review = join(4)
const clean = load('cleanse')
const stack = group('stack')
const tries = stack.filter((s) => s.trial)
const proof = load('proof')
const journeys = load('journeys')
assert.equal(review.length, 805)
assert.equal(stack.length, 805)
assert.equal(journeys.combat.length, 4)
assert.equal(clean.length, review.filter((c) => c.family === 'Cleanse').length)
const sets = {}
for (const key of ['held', 'updated', 'validate']) {
  sets[key] = [0, 1, 2].map((i) => {
    const rs = read('review38/' + key + '-' + i),
      ref = read('review38/' + (key === 'validate' ? 'extra' : 'broad') + '-' + i)
    assert.equal(ref.length, 256)
    assert.deepEqual(
      rs.map((r) => r.seed),
      ref.filter((r) => !r.win).map((r) => r.seed)
    )
    return {
      n: rs.length,
      base: count(rs, (r) => r.base),
      wins: count(rs, (r) => r.win),
      flips: count(rs, (r) => r.base !== r.win),
      families: tally(rs, 'family'),
    }
  })
}
const all = [...review, ...group('updated'), ...group('validate')]
const unique = (rs) => new Set(rs.map((r) => r.tag)).size
const selected = tally(all, 'family')
const names = new Set(all.map((r) => r.name)).size
assert.equal(Object.keys(selected).length, 10)
const total = all.length
const selectedSkills = unique(all.filter((r) => r.family === 'Named'))
assert.equal(selectedSkills + 18, unique(all))
for (const r of all) assert(r.eligible.includes(r.family))
const safety = group('safety')
assert.equal(safety.length, selected.Recovery)
const recovery = {
  cases: safety.length,
  healing: load('later'),
  wins: [
    count(safety, (r) => r.base[0]),
    count(safety, (r) => r.v3[0]),
    count(safety, (r) => r.trials[0].retry.win),
    count(safety, (r) => r.trials[1].retry.win),
  ],
}
for (const t of safety) {
  const pool = t.set === 'main' ? review : group(t.set)
  const r = pool.find((r) => r.seed === t.seed && r.policy === t.policy)
  assert.equal(r.family, 'Recovery')
  assert.equal(r.result?.[0].win ?? r.win, t.trials[0].retry.win)
  if (t.set === 'main') assert.equal(r.result[1].win, t.trials[0].later.win)
}
const iterations = [1, 2, 3, 4].map((v) => stats(join(v)))
const fresh = tally(review, 'family')
const final = {
  total,
  recovery,
  selected,
  bound: unique(all),
  selectedSkills,
  names,
  initial: fresh,
  main: iterations.map(({ tests, unique }) => ({ tests, unique })),
  sets,
  exhausted: count(stack, (s) => s.repeats),
  flat: count(stack, (s) => s.flat),
  triple: {
    n: tries.length,
    wins: [0, 1, 2].map((i) => count(tries, (t) => t.trial[i])),
    flips: count(tries, (s) => s.trial[0] !== s.trial[2]),
  },
  proof,
  clean: ['first', 'alt', 'ref'].map((k) => [
    clean.length,
    ...['self', 'other', 'impact', 'win'].map((t) => count(clean, (r) => r[k][t])),
  ]),
}
console.log(JSON.stringify(final, null, 2))

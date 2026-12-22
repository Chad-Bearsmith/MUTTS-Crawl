import assert from 'node:assert/strict'
import { read } from './evidence.mjs'
export const join = (version, debug = false) =>
  [0, 1, 2].flatMap((f) => {
    const loss = read('review38/loss-' + f)
    const study = read('review38/v' + version + '-' + f)
    if (!debug) assert.equal(study.length, loss.length)
    return study.map((r, i) => {
      assert.deepEqual([r.seed, r.policy], [loss[i].seed, loss[i].policy])
      return { ...loss[i], ...r }
    })
  })
export function paired(rs) {
  return [0, 1].map((j) => {
    const count = (fn) => rs.filter((r) => fn(r.result[j], r.base[j], r.approved?.[j])).length
    const wins = count((t) => t.win)
    const ref = count((t, b) => b)
    return {
      ref,
      approved: count((t, b, a) => a),
      wins,
      delta: wins - ref,
      flips: count((t, b) => t.win !== b),
      observed: count((t) => t.impact || t.order),
      changed: count((t) => t.changed),
    }
  })
}
export const tally = (rs, k) =>
  Object.fromEntries(Object.entries(Object.groupBy(rs, (r) => r[k])).map(([k, v]) => [k, v.length]))
export function stats(rs) {
  const rows = {}
  for (const [family, list] of Object.entries(Object.groupBy(rs, (r) => r.family)))
    rows[family] = {
      offers: list.length,
      eligible: rs.filter((r) => r.eligible.includes(family)).length,
      effects: new Set(list.map((r) => r.tag)).size,
      plans: new Set(list.map((r) => r.plan)).size,
      tests: paired(list),
    }
  return {
    n: rs.length,
    names: new Set(rs.map((r) => r.name)).size,
    unique: new Set(rs.map((r) => r.binding)).size,
    baseline: tally(rs, 'old'),
    givenEvents: tally(rs, 'prevEvidence'),
    tests: paired(rs),
    families: rows,
  }
}
if (import.meta.main) {
  const rs = join(Number(process.argv[2]), process.argv.includes('--check'))
  const q = stats(rs)
  if (!process.argv.includes('--check')) console.log(JSON.stringify(q, null, 2))
  else {
    console.log(q.n, q.unique, q.givenEvents, q.tests)
    for (const [f, s] of Object.entries(q.families))
      console.log(
        f,
        s.offers,
        s.eligible,
        ...s.tests.map((t) => [t.delta, t.flips, t.observed].join('/'))
      )
  }
}

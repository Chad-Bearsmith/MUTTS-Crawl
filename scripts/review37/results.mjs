import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { roles, design } from './design.mjs'
export function rows(v, f) {
  const all = [0, 1, 2].flatMap((i) =>
    readFileSync('.artifacts/review37/v' + v + '-' + f + '-' + i + '.jsonl', 'utf8')
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((s) => JSON.parse(s))
  )
  return all.sort((a, b) => a.seed - b.seed || a.policy.localeCompare(b.policy))
}
export function stats(rs) {
  const count = (fn) => rs.filter(fn).length
  const diff = (r) => r.brief.study[0] - r.brief.release[0]
  return {
    n: rs.length,
    triggered: count((r) => r.triggered),
    impact: count((r) => r.impact),
    peak: Math.max(...rs.map((r) => r.peak)),
    low: Math.min(...rs.map((r) => r.weakest ?? Infinity)),
    different: count((r) => r.different),
    ...Object.fromEntries(Object.keys(rs[0].brief).map((k) => [k, count((r) => r.brief[k][0])])),
    better: count((r) => diff(r) > 0),
    worse: count((r) => diff(r) < 0),
    longest: Math.max(...rs.map((r) => r.brief.study[1])),
  }
}
export const group = (rs, field) =>
  Object.fromEntries(
    Object.entries(Object.groupBy(rs, (r) => r[field])).map(([k, list]) => [k, stats(list)])
  )
if (import.meta.main) {
  const v = Number(process.argv[2]),
    f = Number(process.argv[3])
  const rs = rows(v, f)
  assert.equal(rs.length, 640)
  assert.equal(new Set(rs.map((r) => [r.plan, r.role, r.policy].join('|'))).size, 640)
  const out = {
    all: stats(rs),
    byRole: group(rs, 'role'),
    byPolicy: group(rs, 'policy'),
    byName: group(rs, 'name'),
  }
  const kits = new Map()
  for (const r of rs) {
    assert(roles.includes(r.role))
    if (!kits.has(r.es)) kits.set(r.es, design(r.es, v))
    const k = kits.get(r.es)
    assert.equal(k.signature.name, r.name)
    assert.equal(k.role, r.role)
  }
  out.packages = kits.size
  out.concrete = new Set(
    [...kits.values()].map((k) =>
      JSON.stringify(
        k.build.skills.filter((p) => p.fn === 'Flaw').map((p) => [p.name, p.labels, p.magnitude])
      )
    )
  ).size
  console.log(JSON.stringify(out, null, 2))
}

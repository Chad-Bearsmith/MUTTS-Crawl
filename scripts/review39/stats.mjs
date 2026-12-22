import { read } from '../review38/evidence.mjs'
export const sets = (k) => [0, 1, 2].flatMap((i) => read('review39/' + k + '-' + i))
const sum = (a, f) => a.reduce((n, t) => n + Number(f(t)), 0)
const groups = (rs, k, f) =>
  Object.fromEntries(Object.entries(Object.groupBy(rs, (t) => t[k])).map(([name, s]) => [name, f(s)]))
const score = (pairs) => [
  pairs.length,
  sum(pairs, (s) => s[0]),
  sum(pairs, (s) => s[1]),
  sum(pairs, (s) => s[0] !== s[1]),
]
const player = (rs) => score(rs.map((r) => r.trials[0]))
const enemy = (rs) => score(rs.map((r) => [r.base, r.now]))
const joint = (rs) => score(rs.filter((r) => r.retry).map(({ retry: r }) => [r.before, r.after]))
const unique = (rs, f) => new Set(rs.map(f)).size
export function results(p, e) {
  const cost = p.map((r) => r.fp).sort((a, b) => a - b)
  return {
    personal: player(p),
    later: score(p.flatMap((t) => t.trials.slice(1))),
    bands: groups(p, 'band', player),
    byType: groups(p, 'family', player),
    fp: [cost[0], cost[Math.floor(cost.length / 2)], cost.at(-1)],
    prices: unique(p, (r) => r.fp),
    fixed: sum(p, (r) => r.fp === 55),
    mag: [Math.min(...p.map((r) => r.mag)), Math.max(...p.map((r) => r.mag))],
    effects: unique(p, (r) => r.tag),
    variants: unique(p, (r) => JSON.stringify([r.labels, r.mag])),
    names: unique(p, (r) => r.name),
    enemy: enemy(e),
    styles: groups(e, 'style', enemy),
    tiers: groups(e, 'tier', enemy),
    joint: joint(e),
    jointStyles: groups(e, 'tier', joint),
    plans: unique(e, (r) => r.plan),
    roles: unique(e, (r) => r.role),
  }
}
if (import.meta.main)
  console.log(JSON.stringify(results(sets(process.argv[2] ?? 'p1'), sets(process.argv[3] ?? 'e1'))))

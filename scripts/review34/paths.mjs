// Measure room decisions separately from native walking. Unweighted walks
// count traversed doorways, including revisits under the actual floor rules.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
const dir = '.artifacts/review34/'
const input = JSON.parse(readFileSync(dir + 'floors.json'))
const floors = input.rows.filter((r) => r.bp === 100)
const total = (a, f) => a.reduce((n, x) => n + Number(f(x)), 0)
const counts = (a, f) =>
  Object.fromEntries(Object.entries(Object.groupBy(a, f)).map(([k, v]) => [k, v.length]))
const unique = (a) => new Set(a).size
function walk(f, mode) {
  const { edges, start, end, rooms, sites, goal, vault } = f
  const final = f.level === f.depth - 1
  const key = sites[2][1],
    wheel = sites[3][1]
  const required = [
    ...(!final || mode === 'current' || goal === 'relic' ? [key] : []),
    ...(final && goal === 'bell' ? [wheel] : []),
  ]
  const adj = Array.from({ length: rooms }, () => [])
  for (const [a, b, wet] of edges)
    if (!wet) {
      adj[a].push(b)
      adj[b].push(a)
    }
  assert(!adj[vault].length && required.every((id) => id !== vault))
  const bit = (n) => (required.includes(n) ? 1 << n : 0)
  const need = required.reduce((acc, n) => acc | bit(n), 0)
  // Enumerate the shortest finish and check if any simple path meets the goal.
  const queue = [[start, 0, [start]]],
    seen = new Set()
  let best
  for (const [n, mask, path] of queue) {
    const k = n * 4096 + mask
    if (seen.has(k)) continue
    seen.add(k)
    if (n === end && mask === need) {
      best = path
      break
    }
    for (const dest of adj[n]) queue.push([dest, mask | bit(dest), [...path, dest]])
  }
  assert(best)
  const simple = []
  function search(path, mask) {
    const n = path.at(-1)
    if (n === end) {
      if (mask === need) simple.push(path)
      return
    }
    for (const next of adj[n]) if (!path.includes(next)) search([...path, next], mask | bit(next))
  }
  search([start], 0)
  const mandatory = required
  const hops = best.length - 1
  return {
    path: best,
    hops,
    mandatory,
    choices: simple.length,
    repeat: hops + 1 - unique(best),
    loops: edges.length - rooms + 1,
  }
}
const records = []
for (const r of floors) {
  const current = walk(r, 'current'),
    distinct = walk(r, 'distinct')
  // Isolated study. Offer a single dry corridor in a Kiln only where
  // retracing would otherwise be compulsory. Never enter the flooded room.
  let loop
  if (r.kiln && !distinct.choices) {
    const candidates = []
    for (let a = 0; a < r.rooms; a++)
      for (const b of [a + 1, a + r.cols]) {
        if (b >= r.rooms || a === r.vault || b === r.vault || (b === a + 1 && b % r.cols === 0)) continue
        if (r.edges.some(([i, j]) => i === a && j === b)) continue
        const trial = walk({ ...r, edges: [...r.edges, [a, b, 0]] }, 'distinct')
        if (trial.choices && trial.hops >= distinct.hops - 2)
          candidates.push({ ...trial, bridge: [a, b] })
      }
    loop = candidates.sort((a, b) => b.hops - a.hops || b.choices - a.choices)[0]
  }
  records.push({ ...r, current, distinct, loop: loop || distinct })
}
const finals = records.filter((r) => r.level === r.depth - 1)
const visits = records.filter((r) => !r.level)
const by = (r, k) => r.sites.filter((s) => s[0] === k)
function summary(rows) {
  return Object.fromEntries(
    ['current', 'distinct', 'loop'].map((mode) => [
      mode,
      {
        forced: total(rows, (r) => !r[mode].choices),
        shortestRepeats: total(rows, (r) => r[mode].repeat > 0),
        meanHops: total(rows, (r) => r[mode].hops) / rows.length,
        short: total(rows, (r) => r[mode].hops <= 2),
        twoRoutes: total(rows, (r) => r[mode].choices >= 2),
      },
    ])
  )
}
const sets = Object.groupBy(records, (r) => [r.world, r.entrance, r.cycle])
const volumes = Object.values(sets)
const repeat = {}
for (const field of ['depth', 'goal', 'theme'])
  repeat[field] = total(
    volumes.filter((d) => !d[0].cycle),
    (d) => d[0][field] === sets[[d[0].world, d[0].entrance, 1]][0][field]
  )
const data = {
  depth: counts(visits, (r) => r.depth),
  goals: counts(finals, (r) => r.goal),
  theme: counts(visits, (r) => r.theme),
  repeat,
  rooms: counts(records, (r) => r.rooms),
  loops: counts(records, (r) => r.current.loops),
  graphs: unique(
    records.map((r) =>
      [
        r.cols,
        r.edges
          .map((e) => e.join('-'))
          .sort()
          .join('/'),
      ].join('_')
    )
  ),
  assigned: unique(
    records.map((r) => JSON.stringify([r.cols, r.edges.map((e) => e.join('-')).sort(), r.sites]))
  ),
  firstMerchant: total(visits, (r) => by(r, 'merchant').length),
  merchants: total(records, (r) => by(r, 'merchant').length),
  atStart: total(records, (r) => by(r, 'merchant').some((s) => s[1] === r.start)),
  chests: counts(records, (r) => by(r, 'chest').length),
  secrets: counts(records, (r) => by(r, 'secret').length),
  sameRoom: total(
    records,
    (r) => by(r, 'secret').length === 2 && by(r, 'secret')[0][1] === by(r, 'secret')[1][1]
  ),
  shared: total(records, (r) =>
    by(r, 'secret').some((t) => r.sites.some((s) => s[0] !== 'secret' && s[1] === t[1]))
  ),
  optional: total(records, (r) => r.foes.length - r.guard),
  vaultEnemy: total(records, (r) => r.foes.some((x) => x[0] === r.vault)),
  zoneFree: total(volumes, (d) => !d.some((r) => r.foes.some((e) => !!e[3]))),
  dryGuard: total(finals, (r) => r.foes.some((e) => e[1] && !!e[3] && !(r.goal === 'bell' && e[4]))),
  forced: summary(records),
  byFinal: Object.fromEntries(
    ['bell', 'seal', 'relic'].map((g) => [g, summary(finals.filter((r) => r.goal === g))])
  ),
  kiln: summary(records.filter((r) => r.kiln)),
  changed: total(records, (r) => !!r.loop.bridge),
  guardCounts: Object.fromEntries(
    Object.entries(Object.groupBy(input.rows, (r) => r.bp)).map(([bp, a]) => [
      bp,
      counts(Object.values(Object.groupBy(a, (r) => [r.world, r.entrance, r.cycle])), (d) =>
        total(d, (r) => r.guard)
      ),
    ])
  ),
  groups: total(input.rows, (r) => r.foes.some((e) => e[2] > 1)),
}
console.log(JSON.stringify(data, null, 1))
writeFileSync(dir + 'geometry.json', JSON.stringify(data))
writeFileSync(dir + 'maps.json', JSON.stringify(records))

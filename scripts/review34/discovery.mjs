// Bound the shortcut effect. Visit unseen neighbours without knowing which
// room holds a key, wheel or goal. Remember visited doors, including the
// way back. Skip the clearly flooded dead-end even after draining it.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = '.artifacts/review34/'
const floors = JSON.parse(readFileSync(dir + 'maps.json'))
function doors(r, mode, priority) {
  const links = r.edges.filter((e) => !e[2]).slice()
  if (r[mode].bridge) links.push(r[mode].bridge)
  const adj = (n) => links.filter(([a, b]) => n === a || n === b).map(([a, b]) => (a === n ? b : a))
  const order = [1, r.cols, -1, -r.cols]
  const rank = (x) => (order.indexOf(x) + priority) % 4
  const steps = [r.start],
    seen = new Set(steps)
  let spot = r.start
  for (let round = 0; round < r.rooms * 2; round++) {
    const done = seen.has(r.end) && r[mode].mandatory.every((id) => seen.has(id))
    if (done && spot === r.end) return steps.length - 1
    const reached = new Set([spot]),
      paths = [[spot]]
    let route
    for (const path of paths) {
      const at = path.at(-1)
      if (done ? at === r.end : !seen.has(at)) {
        route = path
        break
      }
      if (!seen.has(at)) continue
      for (const to of adj(at).sort((a, b) => rank(a - at) - rank(b - at)))
        if (!reached.has(to)) {
          reached.add(to)
          paths.push([...path, to])
        }
    }
    assert(route)
    steps.push(...route.slice(1))
    spot = steps.at(-1)
    seen.add(spot)
  }
  throw Error('Unreachable')
}
const results = {}
for (const mode of ['current', 'distinct', 'loop']) {
  const list = floors.flatMap((r) =>
    [0, 1, 2, 3].map((priority) => {
      const distance = doors(r, mode, priority)
      assert(distance >= r[mode].hops)
      return { distance, final: r.level === r.depth - 1, short: distance <= 2, changed: !!r.loop.bridge }
    })
  )
  const stats = (items) => ({
    count: items.length,
    avg: +(items.reduce((s, r) => s + r.distance, 0) / items.length).toFixed(3),
    short: items.filter((x) => x.short).length,
  })
  results[mode] = {
    all: stats(list),
    final: stats(list.filter((x) => x.final)),
    changed: stats(list.filter((x) => x.changed)),
  }
}
console.log(results)
writeFileSync(dir + 'discovery.json', JSON.stringify(results))

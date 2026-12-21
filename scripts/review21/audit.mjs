// Exercise every recorded choice through the same recipient picker as the UI.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { exact, initial, select, status, same } from './target.ts'
const data = JSON.parse(readFileSync(resolve(process.argv[2] ?? '../scratch/review21', 'records.json')))
const counts = {
  nodes: 0,
  choices: 0,
  uses: 0,
  confirmations: 0,
  recipients: 0,
  reactions: 0,
  critical: 0,
}
for (const scene of data) {
  const seen = new Set()
  const { nodes, events, frames, skills } = scene
  function check(key) {
    assert(!seen.has(key))
    seen.add(key)
    const n = nodes[key],
      frame = frames[n.frame],
      living = frame.field.filter((u) => !u.removed && !u.defeated)
    counts.nodes++
    if (n.screen === 'Your Turn') {
      assert(n.options.some((o) => o.type === 'end'))
      for (const k of skills.filter((p) => p.fn === 'Action')) {
        const opts = n.options.filter((o) => o.name === k.name)
        if (!opts.length) continue
        counts.uses += opts.length
        const area = k.bindings.some((b) => b.id === 'unique.explosive-n')
        const queue = [initial(opts)],
          found = new Set()
        if (opts.some((o) => !o.ids.includes('player'))) assert(!queue[0].includes('player'))
        for (const ids of queue) {
          const tag = ids.toSorted().join(',')
          if (found.has(tag)) continue
          found.add(tag)
          if (ids.length) assert(exact(opts, ids))
          for (const u of living) {
            const state = status(opts, u, ids, area)
            const next = select(opts, ids, u.id, area)
            if (state && state !== 'Selected') assert.deepEqual(ids, next)
            if (!same(ids, next)) queue.push(next)
          }
        }
        for (const o of opts) {
          assert.equal(exact(opts, o.ids), o)
          assert(found.has(o.ids.toSorted().join(',')), scene.title + ' ' + k.name + ' ' + o.ids)
        }
      }
    } else if (n.screen === 'Reaction') {
      counts.reactions++
      assert(n.source && n.action && n.forecast.length)
      assert.deepEqual(
        n.options.map((o) => o.type),
        ['use', 'pass']
      )
    } else if (n.screen === 'Critical Success') {
      counts.critical++
      assert(n.options.every((o) => o.type === 'critical'))
    } else {
      assert(['Victory', 'Defeat', 'Turn Results'].includes(n.screen))
      assert.equal(n.options.length, 0)
    }
    for (const o of n.options) {
      counts.choices++
      for (const beat of o.results) {
        counts.confirmations++
        const f = frames[beat.frame],
          e = events[beat.event]
        assert(f.log.includes(beat.event))
        assert(!e.pending)
        for (const id of e.targets) {
          counts.recipients++
          const u = f.field.find((u) => u.id === id)
          assert(u && scene.cast[id])
          assert(e.results.some((r) => r.id === id && r.kind === 'Damage'))
          const delta = e.changes.find((c) => c.kind === 'Damage' && c.id === id)
          if (delta) assert.equal(u.damage, delta.after)
        }
      }
      check(o.next)
    }
  }
  check(0)
  assert.equal(seen.size, nodes.length)
}
console.log(counts)

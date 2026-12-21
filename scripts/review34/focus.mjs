// Reproduce potential keyboard focus changes. Independently approach each
// site from the entrance with the clock stopped, then wait there for four ticks.
import { discover, here, tick, progress } from '../../src/dungeon/explore.ts'
import { derive, directions } from '../../src/dungeon/layout.ts'
import {
  center,
  cell,
  travelPath,
  dungeonGrid,
  inReach,
  nearest,
  pass,
} from '../../src/exploration/navigation.ts'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = '.artifacts/review34/'
const maps = JSON.parse(readFileSync(dir + 'maps.json')).filter(
  (r) => !r.cycle && !r.level && r.world < 16
)
const counts = { sites: 0, initial: 0, changed: 0, first: 0, sustained: 0, stableAlternative: 0 }
const details = {}
for (const r of maps) {
  const seed = derive(r.world, 'entrance/' + r.entrance)
  const d = discover(seed, r.cycle, !r.kiln && derive(seed, 'moon/0') % 4 === 0)
  const m = here(d),
    f = progress(d)
  assert.equal(m.seed, r.seed)
  for (const [i, t] of m.sites.entries()) {
    f.positions = m.spawns.map((e) => e.pos)
    f.clock = 0
    f.drained = i === 4
    const g = dungeonGrid(d)
    const o = g.marks[i]
    d.foot = center(m.start + directions[2])
    d.foot = travelPath(g, d.foot, (n) => inReach(n, o)).at(-1) ?? d.foot
    d.pos = cell(d.foot)
    assert(inReach(d.foot, o))
    const initial = nearest(g, d.foot)
    counts.sites++
    if (initial.kind !== t.kind) {
      counts.initial++
      continue
    }
    const actions = []
    for (let time = 1; time <= 4; time++) {
      tick(d)
      const grid = dungeonGrid(d)
      assert(pass(grid, d.foot))
      assert(inReach(d.foot, o))
      actions.push(nearest(grid, d.foot).kind)
      // Candidate rule for evaluation only. Preserve an already available
      // stationary interaction while the player has not moved.
      assert(grid.marks.some((q) => q.i === i && q.kind === t.kind && inReach(d.foot, q)))
      counts.stableAlternative++
    }
    if (actions.includes('enemy')) {
      counts.changed++
      details[t.kind] = (details[t.kind] ?? 0) + 1
      if (actions[0] === 'enemy') counts.first++
      if (actions.every((a) => a === 'enemy')) counts.sustained++
    }
  }
}
console.log(counts, details)
writeFileSync(dir + 'focus.json', JSON.stringify({ counts, details }))

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { area } from '../src/world/travel.ts'
import { journey } from '../src/journey/journey.ts'
import { worldGrid } from '../src/exploration/valley.ts'
import { isolatedGround, node, pass, pitch, travelPath } from '../src/exploration/navigation.ts'

// Review 51. A disconnected patch must be proven closed before skipping a search.
test('Ground taps reject only exhausted patches and fall back at the exploration budget', () => {
  const cells = new Uint8Array(pitch * 3)
  const g = { cells, drained: false, marks: [] }
  const from = pitch + 1,
    to = pitch + 10
  cells[from] = 1
  cells.fill(1, to, to + 2047)
  assert.equal(isolatedGround(g, from, to), true)
  assert.equal(isolatedGround(g, to + 2046, to), false)
  assert.equal(isolatedGround(g, from, from), false)
  cells[to + 2047] = 1
  assert.equal(isolatedGround(g, from, to), false)
  assert.deepEqual(
    travelPath(g, from, (n) => n === to),
    []
  )
  cells.fill(1, from, to)
  assert.equal(isolatedGround(g, from, to), false)
  assert.equal(travelPath(g, from, (n) => n === to).length, 9)
})

test('Review 51 island is isolated, while the four-region river detour stays available', () => {
  for (const [seed, x, y, dx, dy, steps] of [
    [0, 12512, 800, 256, 0, 0],
    [10, 22432, 7584, 0, -256, 3878],
  ]) {
    const j = journey(seed, 0)
    const g = worldGrid(area(j), j.world)
    const from = node(x, y),
      to = node(x + dx, y + dy)
    assert(pass(g, from) && pass(g, to))
    const before = g.cells.slice()
    assert.equal(isolatedGround(g, from, to), steps === 0)
    assert.deepEqual(g.cells, before)
    assert.equal(travelPath(g, from, (n) => n === to).length, steps)
  }
})

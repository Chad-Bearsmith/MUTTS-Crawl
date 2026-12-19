// Offline size study. Run with Node 24 using node scripts/world-scale.mjs.
// Hold terrain, roads and towns fixed while varying entrance density.
// The trial counts and terrain are fixtures. No Journey imports this code.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { stream } from '../src/rules/construction.ts'
import { derive } from '../src/dungeon/layout.ts'

const width = 384,
  height = 256,
  tiles = width * height,
  seeds = 64
const at = (x, y) => x + y * width
const x = (p) => p % width,
  y = (p) => Math.floor(p / width)
const directions = [1, -1, width, -width]

function sample(seed) {
  const rolls = (name) => stream(derive(seed, 'scale/1/' + name))
  const terrain = new Uint8Array(tiles),
    regions = new Uint8Array(tiles)
  const centres = rolls('regions'),
    sites = rolls('destinations')
  const hubs = Array.from({ length: 8 }, (_, i) =>
    at(96 * (i % 4) + 32 + centres.draw(32), 128 * (i >> 2) + 44 + centres.draw(40))
  )
  // Grow contiguous regions from the eight hubs. Reuse the same four-way
  // search for routes, blocking trees and unbridged water in the latter.
  const queue = new Int32Array(tiles),
    steps = new Int32Array(tiles)
  function walk(starts, assignRegions = false) {
    steps.fill(-1)
    let end = 0
    starts.forEach((p, i) => {
      steps[p] = 0
      queue[end++] = p
      if (assignRegions) regions[p] = i + 1
    })
    for (let i = 0; i < end; i++) {
      const p = queue[i]
      for (const d of directions) {
        const q = p + d
        if (q < 0 || q >= tiles || steps[q] !== -1 || terrain[q] || Math.abs(x(q) - x(p)) > 1) continue
        if (assignRegions) regions[q] = regions[p]
        steps[q] = steps[p] + 1
        queue[end++] = q
      }
    }
    return end
  }
  assert.equal(walk(hubs, true), tiles)
  const woods = rolls('trees'),
    water = rolls('rivers')
  for (let p = 0; p < tiles; p++) if (woods.draw(100) < 12) terrain[p] = 1
  for (const bank of [96, 192, 288]) {
    let centre = bank
    for (let row = 0; row < height; row++) {
      centre = Math.max(bank - 12, Math.min(bank + 12, centre + water.draw(3) - 1))
      for (let dx = -2; dx <= 2; dx++) terrain[at(centre + dx, row)] = 2
    }
  }
  function road(a, b) {
    for (; x(a) !== x(b); a += Math.sign(x(b) - x(a))) terrain[a] = 0
    for (; a !== b; a += Math.sign(b - a) * width) terrain[a] = 0
    terrain[b] = 0
  }
  const towns = [],
    primary = [],
    extra = []
  for (const [i, p] of hubs.entries()) {
    if (i % 4) road(p, hubs[i - 1])
    if (i >= 4) road(p, hubs[i - 4])
    const local = [p]
    for (let tries = 0; tries < 512 && local.length < 4; tries++) {
      const q = sites.draw(tiles)
      if (
        regions[q] !== i + 1 ||
        terrain[q] ||
        local.some((a) => Math.abs(x(a) - x(q)) + Math.abs(y(a) - y(q)) < 24)
      )
        continue
      local.push(q)
      road(p, q)
    }
    assert.equal(local.length, 4, 'Unable to place test destinations on seed ' + seed)
    towns.push(p, local[1])
    primary.push(local[2])
    extra.push(local[3])
  }
  const routes = towns.map((start) => {
    walk([start])
    const nearest = (points) =>
      Math.min(
        ...points
          .filter((p) => p !== start)
          .map((p) => {
            assert.ok(steps[p] > 0, 'Unreachable site on seed ' + seed)
            return steps[p]
          })
      )
    const one = nearest(primary)
    return [nearest(towns), one, Math.min(one, nearest(extra))]
  })
  const digest = createHash('sha256')
    .update(regions)
    .update(terrain)
    .update(JSON.stringify([towns, primary, extra]))
    .digest('hex')
  return { routes, digest }
}
const fingerprints = new Set(),
  observations = []
for (let seed = 0; seed < seeds; seed++) {
  const result = sample(seed)
  assert.deepEqual(result, sample(seed), 'Replay mismatch on seed ' + seed)
  fingerprints.add(result.digest)
  observations.push(...result.routes)
}
assert.equal(fingerprints.size, seeds)
function summary(index) {
  const times = observations.map((v) => (v[index] * 64) / 360).sort((a, b) => a - b)
  const quantile = (q) => +times[Math.ceil(times.length * q) - 1].toFixed(1)
  return { median: quantile(0.5), p90: quantile(0.9), longest: quantile(1) }
}
console.log(
  JSON.stringify(
    {
      width,
      height,
      seeds,
      townStarts: observations.length,
      secondsOnFoot: {
        nearestOtherTown: summary(0),
        oneDungeonPerRegion: summary(1),
        twoDungeonsPerRegion: summary(2),
      },
    },
    null,
    2
  )
)

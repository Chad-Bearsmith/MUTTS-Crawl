// Build Review 44 · legacy replay, direct saves and continuation.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  advance,
  currentGenerator,
  playAction,
  encode,
  journey,
  readReplay,
  replayLimits,
  replayFile,
  restore,
  type Journey,
} from '../src/journey/journey.ts'
import { currentState, encodeState, decodeState } from '../src/journey/direct.ts'
import { pack, unpack, checksum } from '../src/journey/stateCodec.ts'
import { assemble } from '../src/journey/checkpoint.ts'
import { parseSave } from '../src/journey/saves.ts'
import { area } from '../src/world/travel.ts'
import { worldGrid } from '../src/exploration/valley.ts'
import { pass, paths, step } from '../src/exploration/navigation.ts'
import { play, type Beat } from '../src/encounters/run.ts'
import { visit } from '../scripts/play-route.ts'
import { pick } from '../scripts/policy.ts'

function compare(j: Journey, next: Journey) {
  for (const original of [j, next]) {
    const raw = encodeState(original)
    const restored = decodeState(raw)
    assert.deepEqual(restored, currentState(original))
    assert.deepEqual(restored, currentState(parseSave(encode(original))))
    assert.ok(encodeState(restored) === raw)
  }
}
test('Recovery past both 0.8.27 limits, including a longer final stride', async () => {
  const start = advance(journey(2654435769, 1), { type: 'explore', native: true })
  const grid = worldGrid(area(start), start.world)
  let dir = -1
  const { route } = paths(grid, start.world.foot!, (x) => {
    dir = step.findIndex((d) => {
      for (let i = 1; i <= 80; i++) if (!pass(grid, x + i * d)) return false
      return true
    })
    return dir >= 0
  })
  const opposite = (d: number) => step.indexOf(-step[d])
  let j = start
  for (const tile of route) j = advance(j, { type: 'stride', dir: step.indexOf(tile - j.world.foot!) })
  let left = 500000 - route.length
  while (left) {
    const count = Math.min(left, 80)
    j = advance(j, { type: 'stride', dir, count })
    left -= count
    dir = opposite(dir)
  }
  assert.equal(readReplay(encode(j)).ticks, 500000)
  j = advance(j, { type: 'stride', dir })
  const recovered = parseSave(encode(j))
  assert.deepEqual(recovered, j)
  const more = advance(recovered, { type: 'stride', dir })
  compare(recovered, more)
  // Continue for another 8 million real movement ticks and over half a
  // million changes of direction. No extra space after returning to this cell.
  let live = decodeState(encodeState(j))
  const reverse = opposite(dir)
  live = playAction(live, { type: 'stride', dir: reverse })
  const first = encodeState(live)
  // A locally recorded v17 Journey can itself be older than the file-import
  // budget. Conversion is allowed, while external imports remain bounded.
  const data17 = JSON.parse(encode(j))
  data17.history.push({ type: 'stride', dir: reverse })
  for (let i = 0; i < 100002; i++)
    data17.history.push({ type: 'stride', dir: i % 2 ? reverse : dir, count: 80 })
  const oldLocal = JSON.stringify(data17)
  assert.throws(() => restore(oldLocal), /Journey too long/)
  assert.ok(encodeState(await replayFile(oldLocal, undefined, 'local')) === first)
  for (let i = 0; i < 100002; i++) {
    live = playAction(live, { type: 'stride', dir: i % 2 ? reverse : dir, count: 80 })
    if (i % 10000 === 9999) live = decodeState(encodeState(live))
  }
  for (let i = 0; i < 500002; i++)
    live = playAction(live, { type: 'stride', dir: i % 2 ? reverse : dir })
  assert.equal(live.history.length, 0)
  assert.ok(encodeState(live) === first)
  // Adjacent turns do not coalesce. Replay validates every step.
  const a = step.findIndex((d) => pass(grid, start.world.foot! + d))
  const turns = Array.from({ length: 50000 }, (_, i) => ({
    type: 'stride',
    dir: i % 2 ? opposite(a) : a,
  }))
  const data = JSON.stringify({ ...JSON.parse(encode(start)), history: [...start.history, ...turns] })
  const previous = await replayFile(data)
  assert.equal(previous.history.length, 50001)
  assert.equal(previous.world.foot, start.world.foot)
  assert.equal(encode(previous), data)
  compare(previous, advance(previous, { type: 'stride', dir: a }))
})
test('Replay budgets are checked before execution and file state cannot supply a checkpoint', async () => {
  const base = journey(1, 0)
  const data = JSON.parse(encode(base))
  const forged = { ...data, checkpoint: { ...base, earnings: 900000 }, party: { wealth: 900000 } }
  assert.deepEqual(parseSave(JSON.stringify(forged)), base)
  const turns = Array(Math.floor(replayLimits.ticks / 120) + 1).fill({ type: 'wait', count: 120 })
  assert.throws(() => restore(JSON.stringify({ ...data, history: turns })), /Journey too long/)
  assert.throws(
    () => restore(JSON.stringify({ ...data, history: Array(replayLimits.actions + 1).fill(null) })),
    /Invalid Journey/
  )
  for (const count of [0, 81, '2', -1, 1.5])
    assert.throws(
      () => restore(JSON.stringify({ ...data, history: [{ type: 'stride', dir: 0, count }] })),
      /Invalid duration/
    )
  const cancel = new AbortController()
  cancel.abort()
  await assert.rejects(replayFile(encode(base), cancel.signal), { name: 'AbortError' })
})
function longStart() {
  let j = journey(2, 2, undefined, true)
  for (let i = 0; i < 128; i++) j = advance(j, { type: 'townRest' })
  return j
}
test('Unread combat results survive partial confirmation and do not spend another turn', async () => {
  // Same release-era recorded choices as combat-results.test.ts.
  let j = visit(longStart(), 8)
  for (let i = 0; i < 60 && j.battle!.next.title !== 'Reaction'; i++) {
    const b = j.battle!
    j = advance(j, { type: 'pick', index: b.next.options.indexOf(pick(b)) })
  }
  assert.equal(j.battle!.next.title, 'Reaction')
  const beats: Beat[] = []
  const run = play(j.battle!, 0, beats)
  const review = beats.filter((b) => b.confirm)
  assert(review.length > 1)
  const shown = { ...advance(j, { type: 'pick', index: 0 }), battle: { ...run, review } }
  compare(j, shown)
  // A direct save made before the Crawl round change can share entries
  // across the live log and several unread results.
  const old = structuredClone(shown)
  const seen = new Set<object>()
  function prior(record: { round?: number }) {
    if (record.round === undefined || seen.has(record)) return
    seen.add(record)
    record.round = record.round === 0 ? 1 : record.round + 2
  }
  for (const { combat: c, log } of [old.battle, ...old.battle.review]) {
    log.forEach(prior)
    if ('surprise' in c) continue
    Object.assign(c, { surprise: [] })
    prior(c.state.time)
    for (const [id, n] of c.state.lastRound) c.state.lastRound.set(id, n + 2)
    for (const u of c.state.field) for (const item of [...u.catalog, ...u.held]) prior(item.uses)
    if (c.evidence?.failedRound !== undefined) c.evidence.failedRound += 2
  }
  assert.deepEqual(decodeState(encodeState(old)), currentState(shown))
  compare(shown, { ...shown, battle: { ...run, review: review.slice(1) } })
  compare(shown, { ...shown, battle: run })
})
test('0.8.27 migration boundaries cannot be applied a second time', async () => {
  const j = longStart()
  const raw = JSON.stringify({
    ...JSON.parse(encode(j)),
    economyFrom: undefined,
    rules41From: undefined,
  })
  const old = parseSave(raw)
  assert.equal(old.economyFrom, j.history.length)
  compare(old, advance(old, { type: 'townRest' }))
})
test('Recent commands cannot splice two bases or insert an invalid movement', () => {
  const base = { raw: encode(longStart()), revision: 'original', place: 'town', time: 1 }
  const head = { revision: 'other', time: 2, base: 'wrong', place: 'town', tail: [] }
  assert.throws(() => assemble(base, head), /Mismatched/)
  assert.throws(
    () => assemble(base, { ...head, base: base.revision, extra: { type: 'stride', dir: 1, count: 1 } }),
    /Invalid saved movement/
  )
})

test('Direct saves retain shared objects, Map, Set, sparse arrays and special scalars', () => {
  const a = { name: 'Rowan' },
    sparse = [a, , undefined, NaN, Infinity, -Infinity, -0]
  const state = { sparse, a, map: new Map([[a, new Set([a])]]) }
  const out = unpack(JSON.parse(JSON.stringify(pack(state)))) as typeof state
  assert.deepEqual(out, state)
  assert.equal(out.sparse[0], out.a)
  assert(out.map.get(out.a)?.has(out.a))
  for (const bad of [[0], ['array', [0]], ['map', 1], ['invalid'], JSON.parse('{"__proto__":{"x":1}}')])
    assert.throws(() => unpack(bad))
})
test('Direct imports check integrity, generator, body and active state even with a recomputed checksum', () => {
  const j = journey(2, 1)
  const raw = encodeState(j)
  assert.throws(() => parseSave(raw.replace('Rowan', 'False')))
  for (const change of [
    (s: Journey) => {
      s.party.wealth = -1
    },
    (s: Journey) => {
      Object.assign(s.identity, { model: 'Fake' })
    },
    (s: Journey) => {
      s.party.field = []
    },
    (s: Journey) => {
      s.place = 'belfry'
    },
    (s: Journey) => {
      s.party.build.universal = []
    },
    (s: Journey) => {
      s.world.town = -1
    },
    (s: Journey) => {
      s.party.build.skills[0].bindings[0].id = 'fake'
    },
  ]) {
    const bad = structuredClone(j)
    change(bad)
    assert.throws(() => parseSave(encodeState(bad)))
  }
  const { checksum: ignored, ...data } = JSON.parse(raw)
  data.generator = 'future'
  assert.throws(() => decodeState(JSON.stringify({ ...data, checksum: checksum(JSON.stringify(data)) })))
})
test('Supported replay generators keep their next choice after a direct save', async () => {
  // Review 53 starts a new playtest. Do not replay duplicate-Flaw decisions
  // under the new consolidation rules.
  const previous = { ...JSON.parse(encode(journey(32, 0))), generator: 'crawl-64-v13' }
  assert.throws(() => parseSave(JSON.stringify(previous)))
  const prior = Array.from({ length: 11 }, (_, i) => 'crawl-64-v' + (i + 2))
  for (const generator of [...prior, currentGenerator]) {
    const history = Array.from({ length: 128 }, () => ({ type: 'townRest' }))
    const raw = JSON.stringify({
      ...JSON.parse(encode(journey(32, 0))),
      generator,
      history,
      rules41From: 0,
      economyFrom: 0,
    })
    const j = parseSave(raw)
    assert.equal(JSON.parse(encode(j)).generator, generator)
    compare(j, advance(j, { type: 'explore', native: true }))
  }
})
test('Downtime opens and ends on the original dungeon floor after a direct save', async () => {
  let j = journey(32, 0)
  for (let i = 0; i < 128; i++) j = advance(j, { type: 'townRest' })
  j = visit(j, 16)
  const camp = advance(j, { type: 'beginCamp' })
  compare(j, camp)
  compare(camp, advance(camp, { type: 'endCamp' }))
})

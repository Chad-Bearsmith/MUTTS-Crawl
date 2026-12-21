// Coin Diver, 0.8.15. Offline equivalence probe for one Explosive attack
// with one manual Remove Boon, no additional target modes or delayed effects.
import assert from 'node:assert/strict'
import { zones, expedition } from '../../src/encounters/generate.ts'
import { combat, stepCombat, previewUse } from '../../src/rules/combat.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { removalPool } from '../../src/rules/resolution.ts'
import { choice } from '../review12.mjs'
import { contract, rows } from './fixtures.mjs'
import { load } from './expanded.mjs'

export function capture() {
  const { spec } = contract(11, rows[19])
  const { build } = load(11)
  let c = combat(expedition(spec, build))
  const used = {}
  for (let i = 0; i < 1500; i++) {
    const d = decision(c, true)
    if (d.title === 'Your Turn' && d.options.length > 7000) return c
    c = stepCombat(c, d.auto ?? choice(c, d, used).cmd)
  }
  throw Error('Missing area case')
}
function measure(fn) {
  const times = []
  let result
  for (let i = 0; i < 6; i++) {
    const start = performance.now()
    result = fn()
    if (i) times.push(performance.now() - start)
  }
  return { result, median: +times.sort((a, b) => a - b)[2].toFixed(2) }
}
function plan(c, p) {
  const groups = []
  for (const zone of zones)
    for (const includeSelf of [true, false]) {
      const choice = { zones: [zone], targets: [], free: false, includeSelf }
      const cmd = { type: 'use', name: p.name, id: 'player', choice }
      let preview
      try {
        preview = previewUse(c, cmd)
      } catch (e) {
        if (!(e instanceof Error) || !/target|zone|range/i.test(e.message)) throw e
        continue
      }
      const pools = preview.parts.map(({ id }) => [
        id,
        removalPool(c.state.field.find((u) => u.id === id).conditions, p.bindings),
      ])
      groups.push({ cmd, pools })
    }
  return groups
}
function key({ choice: { zones, includeSelf, remove } }) {
  return JSON.stringify([
    zones,
    includeSelf,
    Object.entries(remove ?? {}).sort(([a], [b]) => a.localeCompare(b)),
  ])
}
export function compare() {
  const c = capture()
  const original = structuredClone(c)
  const p = c.player.skills.find((t) => t.name === 'Pry Loose')
  const all = measure(() => decision(c, true).options.filter((o) => o.skill?.name === p.name))
  const staged = measure(() => plan(c, p))
  const expected = new Map(all.result.map((o) => [key(o.cmd), o]))
  assert.equal(expected.size, all.result.length)
  const counts = []
  let declarations = 0
  for (const { cmd, pools } of staged.result) {
    let n = 0
    const perPlan = pools.reduce((acc, [, pool]) => acc * (pool.length + 1), 1)
    function verify(i, remove) {
      if (i < pools.length) {
        const [id, choices] = pools[i]
        verify(i + 1, remove)
        for (const item of choices) verify(i + 1, { ...remove, [id]: [item] })
        return
      }
      const a = { ...cmd, choice: { ...cmd.choice, remove } }
      const k = key(a)
      assert(expected.has(k), k)
      const option = expected.get(k)
      assert.deepEqual(previewUse(c, a), option.preview)
      // Verify skip, partial and full selections against the original command
      // at the declaration boundary. The engine may retain the selection.
      if ([0, Math.floor(perPlan / 2), perPlan - 1].includes(n)) {
        assert.deepEqual(stepCombat(c, a), stepCombat(c, option.cmd))
        declarations++
      }
      expected.delete(k)
      n++
    }
    verify(0, {})
    assert.equal(n, perPlan)
    counts.push({
      zone: cmd.choice.zones[0],
      includeSelf: cmd.choice.includeSelf,
      pools: pools.map(([, pool]) => pool.length),
      n,
    })
  }
  assert.equal(expected.size, 0)
  assert.deepEqual(c, original)
  return {
    declarations,
    current: all.result.length,
    staged: staged.result.length,
    currentMs: all.median,
    stagedMs: staged.median,
    counts,
  }
}
if (import.meta.main) console.log(JSON.stringify(compare()))

// Build Review 28. Compare the real decision and selection code with every
// ordinary Remove Boon option in the 0.8.15 Coin Diver encounter.
import assert from 'node:assert/strict'
import { capture } from './review27/removal.mjs'
import { decision } from '../src/encounters/decisions.ts'
import { picked } from '../src/encounters/removals.ts'
import { previewUse, stepCombat } from '../src/rules/combat.ts'

function measure(c, flat) {
  const times = []
  let options
  for (let i = 0; i < 6; i++) {
    const start = performance.now()
    options = decision(c, flat).options
    if (i) times.push(performance.now() - start)
  }
  return { options, medianMs: +times.sort((a, b) => a - b)[2].toFixed(2) }
}

function compare(c) {
  const before = structuredClone(c)
  const previous = measure(c, true),
    current = measure(c, false)
  const skill = (o) => o.skill?.name === 'Pry Loose'
  const earlier = previous.options.filter(skill)
  const plans = current.options.filter(skill)
  assert.equal(earlier.length, 7035)
  assert.equal(plans.length, 4)
  assert.deepEqual(
    previous.options.filter((o) => !skill(o)).map((o) => o.cmd),
    current.options.filter((o) => !skill(o)).map((o) => o.cmd)
  )
  const key = (cmd) =>
    JSON.stringify([
      cmd.choice.zones,
      cmd.choice.includeSelf,
      Object.entries(cmd.choice.remove ?? {}).sort(([a], [b]) => a.localeCompare(b)),
    ])
  const expected = new Map(earlier.map((o) => [key(o.cmd), o]))
  assert.equal(expected.size, earlier.length)
  let previews = 0,
    declarations = 0
  for (const plan of plans) {
    const index = current.options.indexOf(plan)
    const groups = Object.values(
      Object.groupBy(
        plan.removals.map((c, i) => ({ ...c, i })),
        (x) => x.target
      )
    )
    const total = groups.reduce((n, g) => n * (g.length + 1), 1)
    let offset = 0
    function walk(i, remove) {
      if (i < groups.length) {
        walk(i + 1, remove)
        for (const item of groups[i]) walk(i + 1, [...remove, item.i])
        return
      }
      const { cmd } = picked(current.options, { index, remove })
      const k = key(cmd)
      const option = expected.get(k)
      assert(option, k)
      expected.delete(k)
      assert.deepEqual(previewUse(c, cmd), option.preview)
      previews++
      if ([0, Math.floor(total / 2), total - 1].includes(offset)) {
        assert.deepEqual(stepCombat(c, cmd), stepCombat(c, option.cmd))
        declarations++
      }
      offset++
    }
    walk(0, [])
    assert.equal(offset, total)
  }
  assert.equal(expected.size, 0)
  assert.deepEqual(c, before)
  return {
    earlierOptions: previous.options.length,
    currentOptions: current.options.length,
    previews,
    declarations,
    earlierMs: previous.medianMs,
    currentMs: current.medianMs,
  }
}
if (import.meta.main) console.log(JSON.stringify(compare(capture())))

import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync } from 'node:fs'
import { examples, scene } from './scenes.mjs'
import { play } from '../../../src/encounters/run.ts'
import { previewUse } from '../../../src/rules/combat.ts'
import { picked } from '../../../src/encounters/removals.ts'
import { nameOf } from '../../../src/rules/conditions.ts'
const rows = []
for (const s of Object.values(examples))
  for (const pattern of s.layouts) {
    let run = scene(s.id, pattern)
    for (let n = 0; n < 20 && run.next.title !== 'Your Turn'; n++) {
      const i = run.next.options.findIndex((o) => o.cmd.type === 'pass')
      assert(i >= 0, run.next.title)
      run = play(run, i)
    }
    const { options } = run.next
    const cmds = options.filter((o) => o.cmd.type === 'use' && o.cmd.name === 'Unweave')
    assert(cmds.length > 0)
    const matches = cmds.filter((o) => o.target === s.name)
    assert.equal(matches.length, s.interactable ? 1 : 0)
    assert(
      !options.some(
        (o) => o.skill?.labels.includes('Attack') && o.preview?.parts.some((t) => t.id === s.name)
      )
    )
    const row = { id: s.id, pattern, menu: matches.length, skip: false, choices: 0 }
    if (s.interactable) {
      const original = structuredClone(run.combat)
      const item = matches[0]
      assert.deepEqual(
        item.removals.map((e) => e.name),
        s.effects.map(nameOf)
      )
      for (const remove of [[], ...item.removals.map((_, i) => [i])]) {
        const pick = { index: options.indexOf(item), remove }
        const { cmd } = picked(options, pick)
        const preview = previewUse(run.combat, cmd)
        assert.equal(preview.parts.length, 1)
        assert.equal(preview.parts[0].effects.length, remove.length)
        const next = play(run, pick)
        const left = next.combat.state.environments[s.name].effects
        for (const [i, e] of s.effects.entries()) {
          const value = left.find((t) => nameOf(t) === nameOf(e))?.magnitude ?? 0
          if (i === remove[0]) assert(value <= e.magnitude)
          else assert.equal(value, e.magnitude)
        }
        if (!remove.length) row.skip = true
        else row.choices++
        assert.deepEqual(run.combat, original)
      }
    }
    rows.push(row)
  }
mkdirSync('.artifacts/31e', { recursive: true })
writeFileSync('.artifacts/31e/layouts.json', JSON.stringify(rows))
console.log({
  cases: rows.length,
  sourceTargets: rows.filter((x) => x.menu).length,
  skips: rows.filter((x) => x.skip).length,
  selections: rows.reduce((n, x) => n + x.choices, 0),
})

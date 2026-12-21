// Controlled access exercise only. Equip one extra 100 BP tool on each
// generated opponent. Do not use these battles for win-rate estimates.
import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync } from 'node:fs'
import { environment, sources } from '../themes/catalog.mjs'
import { expedition } from '../../../src/encounters/generate.ts'
import { tool } from './scenes.mjs'
import { trial } from '../trial.mjs'
import { removalValue } from '../../../src/encounters/terrain.ts'
const rows = []
let n = 0
for (const [id, s] of Object.entries(sources)) {
  if (!s.interactable) continue
  for (const pattern of s.layouts)
    for (let rep = 0; rep < 12; rep++) {
      const seed = 311000 + n++
      const kind = rep % 4 === 0 ? 'Patrol' : 'Skirmish'
      const spec = expedition({ seed, kind, choice: rep % 3 })
      spec.environments = environment(id, pattern)
      for (const foe of spec.enemies) foe.build.skills.push(structuredClone(tool))
      const row = { seed, kind, id, pattern, attempts: 0, ap: 0, changed: 0, moves: 0, units: 0 }
      const counts = new Map()
      const out = trial(spec, true, (state, cmd, next) => {
        const actor = state.field.find((t) => t.id === cmd.id)
        if (cmd.type === 'move' && !actor.allied) row.moves++
        if (cmd.type === 'use' && cmd.name === tool.name) {
          const count = (counts.get(actor.id) ?? 0) + 1
          counts.set(actor.id, count)
          assert(count <= 4)
          if (cmd.choice.targets.includes(s.name)) {
            const chosen = cmd.choice.remove?.[s.name]
            assert.equal(chosen?.length, 1)
            assert(removalValue({ state, stage: 'turn' }, actor, s.name, chosen, 5) > 0)
            row.attempts++
            row.ap += actor.ap - next.field.find((t) => t.id === actor.id).ap
          } else row.units++
        }
        if (JSON.stringify(next.environments) !== JSON.stringify(state.environments)) row.changed++
      })
      rows.push({ ...row, rounds: out.rounds })
    }
}
mkdirSync('.artifacts/31e', { recursive: true })
writeFileSync('.artifacts/31e/armed.json', JSON.stringify(rows))
console.log({
  n,
  groups: rows.filter((t) => t.kind === 'Patrol').length,
  withCast: rows.filter((r) => r.attempts).length,
  repeated: rows.filter((r) => r.attempts > 1).length,
  longest: Math.max(...rows.map((t) => t.rounds)),
  ...Object.fromEntries(
    ['attempts', 'ap', 'units', 'changed', 'moves'].map((key) => [
      key,
      rows.reduce((sum, r) => sum + r[key], 0),
    ])
  ),
})

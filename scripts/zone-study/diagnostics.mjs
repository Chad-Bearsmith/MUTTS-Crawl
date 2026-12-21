// Review 31e closes the selection gap. Retain the Universal recovery comparison.
import assert from 'node:assert/strict'
import { environment } from './catalog.mjs'
import { generateSkill } from '../../src/rules/construction.ts'
import { finishUniversal } from '../../src/rules/rounds.ts'
import { universalFrame } from '../../src/rules/resolution.ts'
import { occupy, resolveEffect } from '../../src/rules/effects.ts'
import { combat, setup, previewUse, stepCombat } from '../../src/rules/combat.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { choice } from '../review12.mjs'
const target = 'Ward Chimes'
const spec = setup(7)
spec.environments = environment('chimes')
const skill = generateSkill(7, {
  name: 'Probe',
  points: 160,
  required: ['function.action', 'range.any', 'effect.remove'],
})
spec.player.skills.push(skill)
let c = combat(spec),
  tested = false
const used = {}
for (let i = 0; i < 300; i++) {
  const d = decision(c)
  const probes = d.options.filter((o) => o.cmd.type === 'use' && o.cmd.name === 'Probe')
  if (probes.length) {
    const selection = {
      targets: [target],
      remove: { [target]: [{ name: 'Boost Defend', kind: 'Boon' }] },
    }
    const preview = previewUse(c, { type: 'use', id: 'player', name: 'Probe', choice: selection })
    assert.equal(preview.parts[0].id, target)
    assert.equal(preview.parts[0].effects[0].effect.kind, 'Remove')
    assert(probes.some((o) => o.cmd.choice.targets.includes(target) && o.removals?.length))
    console.log('Shared source accepted by preview. Picker offered', [
      ...new Set(probes.flatMap((o) => o.cmd.choice.targets)),
    ])
    tested = true
    break
  }
  c = stepCombat(c, d.auto ?? choice(c, d, used).cmd)
}
assert(tested)
const conditions = occupy([], 3, Object.values(environment('brand', '3')))
const unit = () => ({
  ...structuredClone(c.state.field[0]),
  id: 'player',
  damage: 100,
  threshold: 100,
  defeated: true,
  conditions,
})
const a = unit(),
  b = unit()
finishUniversal(a, universalFrame('player', 'Health', { degrees: 25, critical: true }))
resolveEffect(
  b,
  { kind: 'Recover' },
  { initial: 25, critical: true, own: true, tags: ['Recover'], support: [], opposition: [] }
)
assert.equal(a.damage, 75)
assert.equal(b.damage, 85)
console.log(
  '25 Final Degrees under Reduce Recover 10. Damage reduced by',
  100 - a.damage,
  'on critical Health and',
  100 - b.damage,
  'on Recover.'
)

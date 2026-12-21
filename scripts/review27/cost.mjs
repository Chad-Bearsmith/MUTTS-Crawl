// Controlled cost of a legal command list. The four targets share one
// Zone. Hold every other input fixed and vary the number of removable Boons.
import assert from 'node:assert/strict'
import { combat } from '../../src/rules/combat.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { compile } from '../../src/rules/construction.ts'
import { fixture } from './fixtures.mjs'
import { encounter } from '../../src/rules/encounter.ts'
import { apply } from '../../src/rules/conditions.ts'
import { picked } from '../../src/encounters/removals.ts'
import { previewUse } from '../../src/rules/combat.ts'

function menu(size, boons, multi) {
  const b = fixture(0, 300)
  const knife = b.skills.find((t) => t.name === 'Shard Knife')
  const tags = [...knife.bindings, { id: 'unique.multitarget-n', n: 1 }]
  if (multi) tags.push({ id: 'unique.multiremoval' })
  const build = { ...b, skills: [compile(knife.name, 300, tags)] }
  const enemies = Array.from({ length: size }, (_, i) => ({
    id: 'enemy' + i,
    build: { ...b, skills: [] },
  }))
  const c = combat({ player: build, enemies, seed: 27 })
  const [p, ...foes] = c.state.field
  p.ap = 8
  p.zone = 1
  for (const u of foes) {
    u.zone = 2
    for (const x of ['Attack', 'Defend', 'Recover', 'Stamina', 'Action'].slice(0, boons))
      apply(u.conditions, { kind: 'Boon', label: 'Boost X', x, magnitude: 30 })
    assert.equal(u.conditions.length, boons)
  }
  c.stage = 'turn'
  c.state = encounter(c.state.field, { active: 'player', round: 3, turn: 1 }, 27)
  return c
}
export function cost(size, boons, multi = false, repeats = 5) {
  const c = menu(size, boons, multi)
  const original = structuredClone(c)
  const generate = () => decision(c, true).options.filter((o) => o.cmd.name === 'Shard Knife')
  const options = generate()
  const expected = (multi ? 2 : 2 + boons) ** size // plus the separate option to select only yourself in Zone I
  assert.equal(options.length, expected)
  const time = []
  for (let i = 0; i < repeats; i++) {
    const t = performance.now()
    const count = generate().length
    time.push(performance.now() - t)
    assert.equal(count, expected)
  }
  assert.deepEqual(c, original)
  if (multi && boons) {
    const all = options.find((o) => o.cmd.choice.targets.length === size)
    assert.equal(all.removals.length, size * boons)
    const { cmd } = picked([all], { index: 0, remove: all.removals.map((_, i) => i) })
    const parts = previewUse(c, cmd).parts
    assert.equal(
      parts.flatMap((p) => p.effects).filter((t) => t.effect.kind === 'Remove').length,
      size * boons
    )
  }
  return {
    size,
    boons,
    multi,
    options: options.length,
    ms: +time.sort((a, b) => a - b)[Math.floor(time.length / 2)].toFixed(2),
  }
}
if (import.meta.main)
  for (const n of [0, 1, 2, 3, 4, 5]) {
    console.log(cost(4, n))
    console.log(cost(4, n, true))
  }

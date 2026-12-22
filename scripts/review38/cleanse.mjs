// Alternate legal decision in the same combat. Keep the Skill and its targets.
import { generateBuild } from '../../src/rules/starters.ts'
import { join } from './stats.mjs'
import { proposal } from './personal.mjs'
import { design } from '../review37/design.mjs'
import { fight } from './sim.mjs'
import assert from 'node:assert/strict'
const out = []
for (const r of join(4).filter((r) => r.family === 'Cleanse')) {
  const { ps, index, es, seed, key, policy, events } = r
  const b = generateBuild(ps, index)
  const foe = design(es).build
  const { p } = proposal(b, seed, events)
  const after = { ...b, skills: b.skills.concat(p) }
  const run = (hero, alt) => {
    const t = fight(hero, foe, key, policy, hero === b ? undefined : p, alt)
    const { win, self, other, impact } = t
    return { win, self, other, impact }
  }
  const first = run(after, false)
  assert.equal(first.win, r.result[0].win)
  out.push({ seed, policy, first, alt: run(after, true), ref: run(b, true) })
}
for (const k of ['first', 'alt', 'ref'])
  console.error(
    k,
    Object.fromEntries(
      ['win', 'self', 'other', 'impact'].map((t) => [t, out.filter((r) => r[k][t]).length])
    )
  )
assert(out.some((r) => r.alt.impact))
console.log(JSON.stringify(out))

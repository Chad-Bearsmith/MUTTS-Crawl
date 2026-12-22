// Hold the starting Tags fixed and scale the owner to 175 BP as in
// Review 27. --fresh repeats the deliberately underpowered control.
import { extend } from '../../src/rules/build.ts'
import { powerValue } from '../../src/encounters/scaling.ts'
import { draw, fight } from './fights.mjs'
import { compile } from '../../src/rules/construction.ts'
import { generateEnemy } from '../../src/rules/enemy.ts'
import assert from 'node:assert/strict'
let matched = 0
for (let i = 512; matched < 128; i++) {
  assert(i < 5000)
  const { b, plan, dice } = draw(i, true, 'Heroic Elite')
  const k = b.skills.findIndex((p) => p.name === b.independent.at(-1).ownerSkill)
  const body = b.skills[k]
  if (!body.labels.includes('Autonomous 2')) continue
  if (!process.argv.includes('--fresh')) {
    const purchases = [...b.universal, ...b.skills, ...b.independent.flatMap((c) => c.skills)]
    const context = purchases.reduce(extend, {})
    const health = Math.round(b.universal.find((p) => p.name === 'Health').points * 1.75)
    for (const p of purchases) {
      if (p.points === 175) continue
      const points = p.fn === 'Universal' ? (p.name === 'Health' ? health : 175 - health) : 175
      Object.assign(
        p,
        compile(p.name, points, p.bindings, {
          purpose: p.purpose,
          uncredited: p.uncredited,
          context,
          independent: p.fn !== 'Universal' && !b.skills.includes(p),
        })
      )
    }
    assert.equal(powerValue(b), 175)
  }
  const foe = generateEnemy((dice ^ 0x48fa451b) >>> 0, 'Heroic Elite', undefined, false, true)
  const two = fight(b, foe, dice)
  b.skills[k] = compile(
    body.name,
    175,
    body.bindings.map((t) => (t.id === 'independent.autonomous-n' ? { ...t, n: 1 } : t)),
    { purpose: 'Reward' }
  )
  assert.equal(b.skills[k].total - body.total, 50)
  const one = fight(b, foe, dice)
  assert.equal(one.role, two.role)
  console.log(JSON.stringify({ i, plan, one, two }))
  matched++
}

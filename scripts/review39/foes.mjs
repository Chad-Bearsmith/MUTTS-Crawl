import assert from 'node:assert/strict'
import { enemyPlan, generateEnemy } from '../../src/rules/enemy.ts'
import { enemyFlaws } from '../../src/rules/variedWeaknesses.ts'
import { personalConsequence } from '../../src/rules/consequences.ts'
import { stream } from '../../src/rules/construction.ts'
import { read } from '../review38/evidence.mjs'
import { build } from '../review38/broader.mjs'
import { fight } from '../review38/sim.mjs'
const [fold, pass] = process.argv.slice(2)
for (const pool of ['broad', 'extra']) {
  const list = read('review38/' + pool + '-' + fold)
  for (const r of list) {
    const { seed, es, tier, policy, plan, role } = r
    assert.equal(role, enemyPlan(es))
    const b = build(r.i, +fold)
    const old = generateEnemy(es, tier)
    const kit = old.skills.filter((q) => q.fn !== 'Flaw')
    const { flaws, style } = enemyFlaws(es, tier, role, kit)
    const foe = generateEnemy(es, tier, undefined, undefined, true)
    assert.deepEqual(foe.skills, kit.concat(flaws))
    const t = fight(b, foe, seed, policy, undefined, false, true)
    let retry
    if (!t.win && pass === 'joint') {
      const { purchase: p, family, band } = personalConsequence(b, seed, t.evidence, t.endActor)
      assert.deepEqual(p, t.actualOffer)
      const dice = stream((seed ^ 0xf99bee7) >>> 0).draw(2 ** 32)
      const first = fight(b, foe, dice, policy)
      const second = fight({ ...b, skills: b.skills.concat(p) }, foe, dice, policy, p)
      retry = { before: first.win, after: second.win, band, family, fp: p.points, mag: p.magnitude }
    }
    console.log(
      JSON.stringify({
        plan,
        role,
        seed,
        policy,
        pool,
        es,
        tier,
        base: r.win,
        now: t.win,
        style,
        flaws: flaws.map((f) => [f.name, f.points, f.magnitude, ...f.labels.slice(1)]),
        retry,
      })
    )
  }
}

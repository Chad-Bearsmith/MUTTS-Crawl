// Fixed cohorts isolate the personal change from Enemy variation.
import assert from 'node:assert/strict'
import { generateBuild } from '../../src/rules/starters.ts'
import { generateEnemy, enemyPlan } from '../../src/rules/enemy.ts'
import { members } from '../../src/rules/combat.ts'
import { party, relieve, takeConsequence } from '../../src/rules/party.ts'
import { quote } from '../../src/rules/library.ts'
import { stream } from '../../src/rules/construction.ts'
import {
  personalConsequence,
  consequenceOptions,
  personalPurchase,
} from '../../src/rules/consequences.ts'
import { read } from '../review38/evidence.mjs'
import { build } from '../review38/broader.mjs'
import { design } from '../review37/design.mjs'
import { fight } from '../review38/sim.mjs'
const [fold, prior] = process.argv.slice(2)
const previous = prior ? read('review39/' + prior + '-' + fold) : []
let pos = 0
for (const pool of ['loss', 'broad', 'extra']) {
  const list = read('review38/' + pool + '-' + fold).filter((r) => !r.win)
  for (const r of list) {
    const { index, ps, events, seed, es, plan, role, policy } = r
    const b = pool === 'loss' ? generateBuild(ps, index) : build(r.i, +fold)
    const pc = members('player', b, true)[0]
    const { purchase: p, family, band } = personalConsequence(b, seed, events, pc)
    assert.deepEqual(personalConsequence(b, seed, events, pc).purchase, p)
    const tag = p.labels.at(-1)
    const candidates = consequenceOptions(b, events, pc)
    const families = [...new Set(candidates.map((x) => x.family))]
    assert(families.includes(family))
    assert.equal(p.points, 5 * p.magnitude + p.bindings.reduce((a, t) => a + quote(t), 0))
    assert.equal(p.remainder, 0)
    if (family === 'Scar') assert(!events.hits.includes(p.bindings.at(-1).x))
    const s = party(b, seed)
    takeConsequence(s, p)
    assert.deepEqual(relieve(s, p.name).build, b)
    let temp = s
    for (let m = p.magnitude; m > 5; m--) {
      const next = relieve(temp, p.name, true)
      assert.equal(next.build.skills.at(-1).points, temp.build.skills.at(-1).points - 5)
      assert.equal(next.build.skills.at(-1).magnitude, m - 1)
      temp = next
    }
    assert(temp.build.skills.at(-1).points > 0)
    assert.throws(() => relieve(temp, p.name, true))
    assert.deepEqual(relieve(temp, p.name).build, b)
    const rng = stream((seed ^ 0x297153fa) >>> 0)
    const matches = []
    if (pool === 'loss') {
      let fresh
      do {
        fresh = rng.draw(2 ** 32)
      } while (enemyPlan(fresh) === role)
      assert.equal(fresh, r.fresh)
      matches.push([design(es).build, r.key], [generateEnemy(fresh), rng.draw(2 ** 32)])
    } else matches.push([generateEnemy(es, r.tier), stream((seed ^ 0xa10fb802) >>> 0).draw(2 ** 32)])
    const before = previous[pos++]
    if (before) assert.deepEqual([before.seed, before.policy], [seed, policy])
    const spec = JSON.stringify([p.name, p.bindings, p.magnitude])
    const trials =
      before?.spec === spec
        ? before.trials
        : matches.map(([foe, key], j) => {
            const control = fight(b, foe, key, policy)
            if (pool === 'loss') assert.equal(control.win, r.base[j])
            const t = fight(s.build, foe, key, policy, p)
            return [control.win, t.win, +(t.impact > 0 || t.first !== control.first)]
          })
    console.log(
      JSON.stringify({
        pool,
        plan,
        role,
        seed,
        policy,
        fold: +fold,
        tag,
        band,
        family,
        name: p.name,
        mag: p.magnitude,
        fp: p.points,
        labels: p.labels.slice(1),
        spec,
        families,
        trials,
      })
    )
  }
}

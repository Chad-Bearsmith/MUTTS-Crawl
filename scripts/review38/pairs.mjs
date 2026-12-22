import assert from 'node:assert/strict'
import { generateBuild } from '../../src/rules/starters.ts'
import { generateEnemy, enemyPlan } from '../../src/rules/enemy.ts'
import { stream } from '../../src/rules/construction.ts'
import { design } from '../review37/design.mjs'
import { proposal as earlier } from '../review37/personal.mjs'
import { read } from './evidence.mjs'
import { fight } from './sim.mjs'
import { options, proposal } from './personal.mjs'
const [fold, version] = process.argv.slice(2).map(Number)
const prev = version > 1 ? read('review38/v' + (version - 1) + '-' + fold) : []
for (const [i, r] of read('review38/loss-' + fold).entries()) {
  const { ps, index, es, seed, policy, events, key } = r
  const b = generateBuild(ps, index)
  const { p, family, reason } = proposal(b, seed, events, version)
  const eligible = [...new Set(options(b, seed, events, version).map((c) => c.family))]
  const tag = p.labels.at(-1),
    name = p.name,
    magnitude = p.magnitude
  const rng = stream((seed ^ 0x297153fa) >>> 0)
  let fresh
  do {
    fresh = rng.draw(2 ** 32)
  } while (enemyPlan(fresh) === r.role)
  assert.equal(fresh, r.fresh)
  const foes = [design(es).build, generateEnemy(fresh)],
    dice = [key, rng.draw(2 ** 32)]
  function test(fl) {
    const hero = fl ? { ...b, skills: b.skills.concat(fl) } : b
    return foes.map((foe, k) => {
      const { win, first, impact, rounds, trace } = fight(hero, foe, dice[k], policy, fl)
      return { win, first, impact, rounds, trace }
    })
  }
  const prior = prev[i]
  const binding = JSON.stringify(p.bindings)
  if (prior) assert.deepEqual([prior.seed, prior.policy], [seed, policy])
  let result
  if (prior?.binding === binding) result = prior.result
  else {
    const base = test()
    assert.deepEqual(
      base.map((t) => t.win),
      r.base
    )
    const after = test(p)
    result = after.map(({ win, first, impact, rounds, trace }, k) => ({
      win,
      impact,
      order: first !== base[k].first,
      changed:
        first !== base[k].first ||
        win !== base[k].win ||
        rounds !== base[k].rounds ||
        trace !== base[k].trace,
    }))
  }
  const prevEvidence = earlier(b, seed, events).family
  console.log(
    JSON.stringify({
      seed,
      policy,
      family,
      name,
      magnitude,
      tag,
      binding,
      reason,
      eligible,
      prevEvidence,
      result,
    })
  )
}

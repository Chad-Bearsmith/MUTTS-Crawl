import { join } from './stats.mjs'
import { read } from './evidence.mjs'
import { fight } from './sim.mjs'
import { build } from './broader.mjs'
import { generateBuild } from '../../src/rules/starters.ts'
import { generateEnemy } from '../../src/rules/enemy.ts'
import { design } from '../review37/design.mjs'
import { stream } from '../../src/rules/construction.ts'
import { proposal } from './personal.mjs'
import assert from 'node:assert/strict'
const fold = +process.argv[2]
const list = join(3)
  .filter((r) => r.fold === fold)
  .map((r) => ({ ...r, set: 'main' }))
for (const [pool, set] of [
  ['broad', 'updated'],
  ['extra', 'validate'],
]) {
  const losses = read('review38/' + pool + '-' + fold).filter((t) => !t.win)
  for (const [j, t] of read('review38/' + set + '-' + fold).entries())
    list.push({ ...losses[j], ...t, set })
}
for (const r of list.filter((r) => r.family === 'Recovery')) {
  const main = r.set === 'main'
  const b = main ? generateBuild(r.ps, r.index) : build(r.i, fold)
  const foe = main ? design(r.es).build : generateEnemy(r.es, r.tier)
  const trials = []
  for (const v of [4, 5]) {
    const { p } = proposal(b, r.seed, r.events, v)
    const hero = { ...b, skills: b.skills.concat(p) }
    const test = (foe, key) => {
      const { win, impact } = fight(hero, foe, key, r.policy, p)
      return { win, impact }
    }
    const retry = test(foe, r.key)
    let later
    if (main) {
      const rng = stream((r.seed ^ 0x297153fa) >>> 0)
      for (let draws = 0; rng.draw(2 ** 32) !== r.fresh; draws++) assert(draws < 100)
      later = test(generateEnemy(r.fresh), rng.draw(2 ** 32))
    }
    assert.equal(p.magnitude, v === 4 ? 8 : 10)
    trials.push({ retry, later })
  }
  console.log(
    JSON.stringify({
      set: r.set,
      seed: r.seed,
      policy: r.policy,
      base: main ? r.base : [r.base],
      v3: main ? r.result.map((t) => t.win) : [r.win],
      trials,
    })
  )
}

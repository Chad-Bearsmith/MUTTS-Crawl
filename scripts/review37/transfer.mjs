// Compare V5 and V6 on the exact retry, then draw a different Basic Foe
// without looking at either the player's Flaw or the foe's Damage type.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { generateBuild } from '../../src/rules/starters.ts'
import { enemyPlan, generateEnemy } from '../../src/rules/enemy.ts'
import { stream } from '../../src/rules/construction.ts'
import { rows } from './results.mjs'
import { design } from './design.mjs'
import { fight } from './trials.mjs'
import { proposal } from './personal.mjs'
const fold = Number(process.argv[2])
const list = rows(5, fold).filter((t) => !t.brief.study[0])
const old = readFileSync('.artifacts/review37/return-' + fold + '.jsonl', 'utf8')
  .trim()
  .split('\n')
  .map((s) => JSON.parse(s))
assert.equal(old.length, list.length)
for (const [i, r] of list.entries()) {
  const { ps, index, es, seed, policy, events } = r
  const trial = old[i]
  assert.deepEqual([trial.seed, trial.policy], [seed, policy])
  const b = generateBuild(ps, index)
  const { p, family } = proposal(b, seed, events)
  const key = trial.key,
    hero = { ...b, skills: b.skills.concat(p) }
  if (family === 'Scar') assert.notEqual(p.bindings.at(-1).x, events.type)
  const retry =
    p.labels.at(-1) === trial.tag ? trial.outcomes[2] : fight(hero, design(es).build, key, policy).win
  const rng = stream((seed ^ 0x297153fa) >>> 0)
  let fresh
  do {
    fresh = rng.draw(2 ** 32)
  } while (enemyPlan(fresh) === r.role)
  const foe = generateEnemy(fresh),
    next = rng.draw(2 ** 32)
  const second = [b, hero].map((t) => fight(t, foe, next, policy).win)
  console.log(JSON.stringify({ fold, seed, policy, family, tag: p.labels.at(-1), retry, second, fresh }))
}

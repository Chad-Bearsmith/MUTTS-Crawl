// Controlled stress case. A rested owner risks the same opponent again.
// Retain both builds and use fresh dice, with identical seeds across arms.
import assert from 'node:assert/strict'
import { generateBuild } from '../../src/rules/starters.ts'
import { consequence, members } from '../../src/rules/combat.ts'
import { stream } from '../../src/rules/construction.ts'
import { rows } from './results.mjs'
import { design } from './design.mjs'
import { fight } from './trials.mjs'
import { proposal } from './personal.mjs'
const fold = Number(process.argv[2])
const set = rows(5, fold)
assert.equal(set.length, 640)
for (const row of set) {
  if (row.brief.study[0]) continue
  const { ps, index, es, seed, events, policy } = row
  const b = generateBuild(ps, index)
  const prior = consequence(members('player', b, true)[0], seed)
  const { family, p } = proposal(b, seed, events, 5)
  const { build } = design(es)
  const key = stream((seed ^ 0x592092bf) >>> 0).draw(2 ** 32)
  const outcomes = [undefined, prior, p].map((f) => {
    const hero = f ? { ...b, skills: b.skills.concat(f) } : b
    const result = fight(hero, build, key, policy)
    return result.win
  })
  console.log(
    JSON.stringify({
      fold,
      ps,
      index,
      es,
      seed,
      key,
      policy,
      family,
      name: p.name,
      tag: p.labels.at(-1),
      prior: prior.labels.at(-1),
      outcomes,
    })
  )
}

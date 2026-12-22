import assert from 'node:assert/strict'
import { players, fixture } from '../review27/fixtures.mjs'
import { stepParty, party, takeConsequence, relieve } from '../../src/rules/party.ts'
import { prize } from '../../src/journey/prizes.ts'
import { stream } from '../../src/rules/construction.ts'
import { generateEnemy, enemyPlans, enemyPlan } from '../../src/rules/enemy.ts'
import { fight } from './sim.mjs'
import { options, proposal, preview } from './personal.mjs'
import { read } from './evidence.mjs'
export function build(i, level) {
  const bp = 100 + level * 25
  let s = party(fixture(i, bp), players[i].seed)
  for (let j = 0; j < level * 2; j++) s = stepParty(s, prize(s, i * 1111 + j, bp, false))
  return s.build
}
const tiers = ['Basic Foe', 'Basic Elite', 'Basic Boss']
function opponents(level, offset) {
  const rng = stream(380502 + level + offset)
  const entries = new Map()
  while (entries.size < enemyPlans.length) {
    const es = rng.draw(2 ** 32)
    const role = enemyPlan(es)
    if (!entries.has(role)) entries.set(role, es)
  }
  return [...entries]
}
if (import.meta.main) {
  const [level, cmd] = process.argv.slice(2)
  const version = cmd === 'compare' ? 2 : 3
  const extra = cmd === 'extra' || cmd === 'validate',
    offset = extra ? 190831 : 0
  const l = +level,
    foes = opponents(l, offset),
    tier = tiers[l]
  const rng = stream(380120 + l + offset)
  if (cmd === 'collect' || cmd === 'extra') {
    for (let i = 0; i < 64; i++) {
      const b = build(i, l)
      for (let j = 0; j < 4; j++) {
        const [role, es] = foes[(i + 17 * j) % 64]
        const seed = rng.draw(2 ** 32)
        const policy = j % 2 ? 'pressure' : 'normal'
        const { win, events } = fight(b, generateEnemy(es, tier), seed, policy)
        console.log(
          JSON.stringify({
            l,
            i,
            plan: players[i].plan,
            es,
            role,
            seed,
            tier,
            policy,
            win,
            ...(!win ? { events } : {}),
          })
        )
      }
    }
  } else {
    const all = read((extra ? 'review38/extra-' : 'review38/broad-') + l)
    assert.equal(all.length, 256)
    assert.equal(new Set(all.map((r) => r.plan)).size, 64)
    assert.equal(new Set(all.map((r) => r.role)).size, 64)
    const prev = cmd === 'updated' ? read('review38/held-' + l) : []
    for (const { i, plan, es, role, seed, policy, events, win } of all) {
      if (win) continue
      const b = build(i, l),
        key = stream((seed ^ 0xa10fb802) >>> 0).draw(2 ** 32)
      const t = proposal(b, seed, events, version)
      const { family, p } = t
      const s = party(b, seed)
      takeConsequence(s, p)
      assert.deepEqual(relieve(s, p.name).build, b)
      assert.equal(preview(s, p.name).cost, 50)
      const prior = prev.find((r) => r.seed === seed && r.es === es && r.i === i)
      if (prior && prior.family === family && prior.tag === p.labels.at(-1) && prior.name === p.name) {
        console.log(JSON.stringify(prior))
        continue
      }
      const foe = generateEnemy(es, tier)
      const ref = fight(b, foe, key, policy)
      const result = fight(s.build, foe, key, policy, p)
      console.log(
        JSON.stringify({
          i,
          plan,
          es,
          role,
          seed,
          policy,
          key,
          family,
          name: p.name,
          tag: p.labels.at(-1),
          eligible: [...new Set(options(b, seed, events, version).map((t) => t.family))],
          base: ref.win,
          win: result.win,
          observed: !!result.impact || ref.first !== result.first,
        })
      )
    }
  }
}

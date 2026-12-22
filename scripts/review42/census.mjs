// Same 64 owners, 4 builds each, two choices at each price, both generators.
import assert from 'node:assert/strict'
import { pool } from '../review36/pairs.mjs'
import { assembleStarter } from '../../src/rules/starters.ts'
import { party } from '../../src/rules/party.ts'
import { bonus, otherBonus } from '../../src/journey/goods.ts'
import { stream } from '../../src/rules/construction.ts'
import { quote } from '../../src/rules/library.ts'
import { enemyPackages, budget } from '../../src/rules/creation.ts'
const plans = pool(4).pc
const tiers = new Map(enemyPackages.map((t) => [budget(t).limit, t]))
const bump = (o, k) => (o[k] = (o[k] ?? 0) + 1)
for (const mode of ['varied', 'adaptive']) {
  const rng = stream(41082),
    stats = {},
    roles = {},
    mods = {},
    families = {},
    weights = {}
  const instances = new Map()
  for (const [plan, list] of plans)
    for (const { seed, card, choice } of list) {
      const s = party(assembleStarter(card, seed, false, mode), seed)
      s.partners = mode
      const ticket = rng.draw(2 ** 32)
      for (const [bp, tier] of tiers) {
        const t = { tier, seed: ticket, kind: 'Independent', relief: false }
        const a = bonus(s, t),
          b = otherBonus(s, t, a)
        assert(b)
        for (const gift of [a, b]) {
          const q = gift.independent.skills[0],
            fs = gift.independent.flaws
          const data = (stats[bp] ??= {
            n: 0,
            patterns: new Set(),
            splits: new Set(),
            growing: 0,
            conditional: 0,
            direct: 0,
            roles: new Set(),
            min: Infinity,
          })
          data.n++
          data.roles.add(q.name)
          data.min = Math.min(data.min, q.total)
          data.splits.add(
            fs
              .map((f) => f.points)
              .sort()
              .join()
          )
          data.patterns.add(
            fs
              .map((f) =>
                f.bindings
                  .slice(1)
                  .map((q) => q.id)
                  .sort()
                  .join()
              )
              .sort()
              .join(' | ')
          )
          data.growing += +fs.some((f) => f.bindings.some((t) => t.id.startsWith('flaw.n-')))
          data.conditional += +fs.some((f) =>
            f.bindings.some((t) => /^flaw\.(if-|under|over)/.test(t.id))
          )
          data.direct += +gift.skill.labels.includes('Self-Directed')
          assert.equal(
            fs.reduce((sum, f) => sum + f.points, 0),
            bp
          )
          assert.equal(q.points, bp)
          assert(q.total >= 50 && q.cost >= 0, q.name + ' ' + q.total)
          assert.equal(gift.skill.points, bp)
          assert(fs.filter((f) => f.bindings.some((t) => t.id.startsWith('flaw.n-'))).length <= 1)
          bump(roles, q.name)
          if (!instances.has(q.name))
            instances.set(q.name, { plan, choice, seed, ticket, tier, alt: gift === b })
          for (const f of fs) {
            assert.equal(
              f.points,
              f.bindings.reduce((s, t) => s + quote(t), f.magnitude * 5)
            )
            assert(f.magnitude >= 5 && f.magnitude <= 19)
            for (const t of f.bindings.slice(1)) {
              if (t.id.startsWith('flaw.n-')) assert.equal(f.magnitude, 5)
              if (t.id.startsWith('flaw.n-when-x')) assert.equal(t.x, q.name)
              if (t.id.startsWith('flaw.')) bump(mods, t.id)
              else bump(families, t.id === 'bane.amplify-x' && typeof t.x === 'object' ? t.x.id : t.id)
            }
            bump(weights, f.magnitude <= 7 ? '5-7' : f.magnitude <= 12 ? '8-12' : '13-19')
          }
        }
      }
    }
  console.log(
    JSON.stringify(
      { mode, stats, roles, mods, families, weights, instances: Object.fromEntries(instances) },
      (_, x) => (x instanceof Set ? x.size : x)
    )
  )
}

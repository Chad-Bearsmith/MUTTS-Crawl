// SRD Flaw Rules, Banes and Boons, Environmental Zones. Check the actual
// target adjustments on either side of a gate, including on nested Tags.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { generateBuild } from '../../src/rules/starters.ts'
import { party, stepParty } from '../../src/rules/party.ts'
import { bonus, otherBonus } from '../../src/journey/goods.ts'
import { refresh } from '../../src/rules/runtime.ts'
import { adjustment } from '../../src/rules/conditions.ts'
import { occupy } from '../../src/rules/effects.ts'
import { highCards } from './gallery.mjs'

const { sample } = JSON.parse(readFileSync('.artifacts/review42/full.json', 'utf8'))
const seen = new Map()
// Hitch can receive Fortune Stamina from Tend Hitch, exercising Reduce Boon.
for (const x of [...sample, ...highCards(sample), { key: 'starter', seed: 6, choice: 2 }]) {
  let s = party(generateBuild(x.seed, x.choice, false, 'adaptive'), x.seed)
  s.partners = 'adaptive'
  if (x.key === 'reward') {
    const table = { kind: 'Independent', relief: false, seed: x.ticket, tier: x.tier }
    const a = bonus(s, table)
    s = stepParty(s, x.alternate ? otherBonus(s, table, a) : a)
  }
  const u = s.field.at(-1)
  for (const flaw of s.build.independent.at(-1).flaws) {
    const c = u.conditions.find((t) => t.origin === flaw.name)
    const key =
      c.label === 'Amplify X'
        ? c.x.startsWith('Recurring ')
          ? 'Recurring'
          : c.x === 'Blind'
            ? 'Blind'
            : 'Damage'
        : c.label
    seen.set(key, (seen.get(key) ?? 0) + 1)
    let active = false,
      off = false
    for (const damage of [0, 1, u.threshold - 1]) {
      u.damage = damage
      refresh(u)
      const before = u.conditions.filter((t) => t !== c)
      const expected = (c.inactive ? 0 : c.magnitude) * (c.label.startsWith('Reduce ') ? -1 : 1)
      if (c.inactive) off = true
      else active = true
      const evaluate = (all) => {
        if (key.includes('Environmental')) {
          const bane = key.endsWith('Bane')
          const effect = {
            kind: bane ? 'Bane' : 'Boon',
            label: bane ? 'Blind' : 'Hidden',
            magnitude: 30,
          }
          const local = occupy(all, 2, [{ zones: [2], effects: [effect] }])
          return local.find((t) => t.environment).magnitude
        }
        if (key.includes('Remove '))
          return adjustment(all, 'Remove', '', false, false, {
            kind: key.endsWith('Bane') ? 'Bane' : 'Boon',
            name: 'Other',
          })
        if (key === 'Damage' || key === 'Blind' || key === 'Recurring')
          return adjustment(all, key === 'Damage' ? 'Damage' : 'Bane', c.x, false)
        return adjustment(all, key.split(' ')[1], '', false)
      }
      assert.equal(evaluate(u.conditions) - evaluate(before), expected || 0, flaw.labels.join(' '))
    }
    assert(active)
    assert.equal(
      off,
      flaw.labels.some((l) => l.includes('Wounded'))
    )
  }
}
assert.equal(seen.size, 10)
console.log(Object.fromEntries(seen))

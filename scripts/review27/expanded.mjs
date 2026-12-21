// Heavy acquisition fixture. Use real current offers, deliberately force
// opportunity counts and start at the top budget. Exclude from matched pairs.
import assert from 'node:assert/strict'
import { fixture } from './fixtures.mjs'
import { test } from './stress.mjs'
import { party, stepParty } from '../../src/rules/party.ts'
import { bonus, inventory, otherBonus } from '../../src/journey/goods.ts'
import { stream } from '../../src/rules/construction.ts'
import { powerValue } from '../../src/encounters/scaling.ts'
export function load(i) {
  const r = stream(270000 + i)
  let s = { ...party(fixture(i, 300, 'innate'), i), live: true, expandedTags: true, mandatoryTags: true }
  let pairs = 0
  for (let n = 0; n < 16; n++) {
    const kind = n % 4 ? 'Tag' : 'Skill'
    const table = { kind, seed: r.draw(2 ** 32), tier: 'Mythic Boss', relief: false }
    const a = bonus(s, table)
    const offer = n % 2 ? (otherBonus(s, table, a) ?? a) : a
    assert.equal(offer.type, kind === 'Tag' ? 'awardTag' : 'awardSkill')
    if (offer.companion) pairs++
    s = stepParty(s, offer)
  }
  const skills = inventory(s).slice(2)
  return {
    build: s.build,
    stats: {
      pairs,
      size: skills.length,
      power: powerValue(s.build),
      tags: skills.reduce((n, t) => n + t.p.labels.length, 0),
    },
  }
}
if (import.meta.main) {
  for (let i = 0; i < 64; i++) {
    try {
      const { build, stats } = load(i)
      for (const index of [18, 19, 20]) {
        const x = test(i, index, 'expanded', { player: build })
        console.log(JSON.stringify({ ...x, ...stats }))
      }
    } catch (e) {
      console.error(i, e)
      process.exitCode = 1
    }
  }
}

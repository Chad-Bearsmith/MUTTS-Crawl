// Offline 0.8.15 stress probes. No save files, campaign earnings or live overrides.
import assert from 'node:assert/strict'
import { draft, generateBuild, plans } from '../../src/rules/starters.ts'
import { enemyPlan, enemyPlans } from '../../src/rules/enemy.ts'
import { compile, stream } from '../../src/rules/construction.ts'
import { extend } from '../../src/rules/build.ts'
import { powerValue, encounterKind } from '../../src/encounters/scaling.ts'
import { formations, validGroup } from '../../src/encounters/groups.ts'

const cards = new Map()
for (let seed = 0; seed < 512 && cards.size < plans.length; seed++)
  for (const [choice, { plan }] of draft(seed).entries())
    if (!cards.has(plan)) cards.set(plan, { seed, choice, plan })
assert.equal(cards.size, 64)
export const players = [...cards.values()]

// A complete permutation of lead plans per formation. Expedition draws additional
// members itself, including retrying duplicates. The same seeds pair the probes.
const leads = new Map(),
  random = stream(270815)
while (leads.size < enemyPlans.length) {
  const seed = random.draw(2 ** 32)
  const plan = enemyPlan(stream(seed).draw(2 ** 32))
  if (!leads.has(plan)) leads.set(plan, seed)
}
assert.equal(leads.size, 64)

export const rows = []
for (const [bp, tier] of [
  [200, 'Heroic Boss'],
  [200, 'Legendary Foe'],
  [225, 'Legendary Elite'],
  [250, 'Legendary Boss'],
  [250, 'Mythic Foe'],
  [275, 'Mythic Elite'],
  [300, 'Mythic Boss'],
]) {
  rows.push({ bp, tier })
  if (tier.endsWith('Foe')) continue
  for (const { minimum, members } of formations({ seed: 0, tier }, 300)) {
    rows.push({ bp: minimum, tier, group: members })
    if (members.length === 2 && members[0] === members[1] && members[0].endsWith('Foe'))
      rows.push({ bp: minimum, tier, group: [members[0], bp === 225 ? 'Heroic Foe' : 'Legendary Foe'] })
  }
}
assert.equal(rows.length, 21)
export function contract(i, row) {
  const { tier, group } = row
  if (group) assert(validGroup(tier, group))
  const [plan, seed] = [...leads][(i + row.bp * 2) % 64]
  return {
    plan,
    spec: { seed, choice: players[i].choice, tier, kind: group ? 'Patrol' : encounterKind(tier), group },
  }
}

export function fixture(i, bp, variant = 'base') {
  const { seed, choice } = players[i]
  const b = generateBuild(seed, choice)
  const purchases = [...b.universal, ...b.skills, ...b.independent.flatMap((x) => x.skills)]
  const context = purchases.reduce(extend, {})
  // Hold starting Tag sets fixed while changing only invested points. Reprice
  // every purchase with the same compiler as Improvement. No fractional BP.
  const cap = Math.ceil(bp)
  const health = Math.round(
    cap *
      (['prepared', 'stamina'].includes(variant)
        ? 0.3
        : variant === 'health'
          ? 0.7
          : b.universal.find((x) => x.name === 'Health').points / 100)
  )
  for (const p of purchases) {
    const points = p.fn === 'Universal' ? (p.name === 'Health' ? health : cap - health) : cap
    let bindings = p.bindings
    if (
      ['prepared', 'innate'].includes(variant) &&
      p.fn === 'Reaction' &&
      p.labels.includes('Defend') &&
      !p.labels.includes('Innate')
    ) {
      bindings = [...p.bindings.filter((t) => t.id !== 'unique.n-free'), { id: 'unique.innate' }]
    }
    const next = compile(p.name, points, bindings, {
      purpose: p.purpose,
      uncredited: p.uncredited,
      context,
      independent: !b.skills.includes(p) && p.fn !== 'Universal',
    })
    Object.assign(p, next)
  }
  assert.equal(powerValue(b), cap)
  return b
}

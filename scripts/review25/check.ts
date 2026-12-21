// Reviews 25–26 — real menu generation and confirmation. No forced Tag candidates.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { journey, singleTagGenerator, currentGenerator } from '../../src/journey/journey.ts'
import { bonus, otherBonus, item, inventory } from '../../src/journey/goods.ts'
import { draft } from '../../src/rules/starters.ts'
import { stepParty, type Party } from '../../src/rules/party.ts'
import { labelOf, concrete } from '../../src/rules/bindings.ts'
import { stream } from '../../src/rules/construction.ts'
import { definitions } from '../../src/rules/earnedBindings.ts'
import { additionCost, type Binding } from '../../src/rules/library.ts'
import type { Reference } from '../../src/rules/progression.ts'

const version = process.argv.includes('--single') ? singleTagGenerator : currentGenerator
const rounds = Number(process.argv[2] ?? 4)
const plans = new Map<string, Party>()
const rnd = stream(743110)
for (let seed = 0; seed < 512 && plans.size < 64; seed++)
  for (const [index, card] of draft(seed).entries()) {
    if (!plans.has(card.plan))
      plans.set(card.plan, journey(seed, index as 0 | 1 | 2, undefined, undefined, version).party)
  }
assert.equal(plans.size, 64)
type Route = 'Improvement' | 'Fusion' | 'Reward'
const counts = { Improvement: 0, Fusion: 0, Reward: 0, independent: 0, exchanges: 0, declines: 0 }
const pairs = { Improvement: 0, Fusion: 0, Reward: 0, independent: 0 }
const totals = new Map(
  definitions.map((t) => [
    t.id,
    { id: t.id, category: t.category, tag: t.label, Improvement: 0, Fusion: 0, Reward: 0, example: '' },
  ])
)
function record(
  route: Route,
  s: Party,
  ref: Reference,
  b: Binding,
  n: Party,
  companion?: Binding | null
) {
  const row = totals.get(b.id)!
  assert(row)
  const p = item(n, ref)
  assert(p.labels.includes(labelOf(b)))
  assert(!p.labels.some((l) => /\b(Control|Versatile)\b/.test(l)))
  if (b.id === 'restriction.unlucky') assert(!p.labels.includes('Lucky'))
  assert(!p.labels.some((l) => l.includes('Expertise') || l.includes('Fatigue')))
  if (['Reactive', 'Self Only', 'If Targeted'].every((l) => p.labels.includes(l)))
    assert(p.labels.includes('Dynamic') || p.labels.includes('Target Self'))
  const before = item(s, ref)
  if (companion) {
    assert(p.labels.includes(labelOf(companion)))
    pairs[route]++
    if (ref.independent) pairs.independent++
  }
  if (route === 'Reward') {
    const price =
      Math.abs(additionCost(before.bindings, b)) +
      (companion ? Math.abs(additionCost([...before.bindings, b], companion)) : 0)
    assert.equal(p.points, before.points + price)
  } else assert.equal(p.points, before.points + s.pending!.gain)
  assert.equal(p.cost + (p.total ?? p.magnitude! * 5 + p.remainder!), p.points)
  assert(p.cost >= 0)
  if (ref.independent) counts.independent++
  row[route]++
  counts[route]++
  if (!row.example)
    row.example = [
      s.build.seed,
      ref.independent,
      ref.name,
      labelOf(b),
      companion ? labelOf(companion) : undefined,
    ]
      .filter((v) => v !== undefined)
      .join(' · ')
}
function check(s: Party, route: 'Improvement' | 'Fusion') {
  const { skill, choices, exchanges, gain } = s.pending!
  assert.equal(choices.length, 3, JSON.stringify({ skill, choices, seed: s.build.seed }))
  assert.equal(new Set(choices.map((b) => labelOf(concrete(b)))).size, 3)
  const kept = item(stepParty(s, { type: 'upgrade' }), skill)
  assert.equal(kept.points, item(s, skill).points + gain)
  assert.deepEqual(kept.labels, item(s, skill).labels)
  counts.declines++
  for (const [add, b] of choices.entries()) {
    const remove = exchanges?.[add] ?? undefined
    if (remove !== undefined) {
      counts.exchanges++
      assert.throws(() => stepParty(s, { type: 'upgrade', add }), /exchange/)
    }
    const n = stepParty(s, { type: 'upgrade', add, remove })
    record(route, s, skill, b, n, s.pending!.companions?.[add])
  }
}
for (const base of plans.values()) {
  const list = inventory(base).slice(2)
  for (let i = 0; i < rounds; i++) {
    const s = { ...base, rng: rnd.draw(2 ** 32) }
    for (const { ref, p } of list) {
      const marked = stepParty(s, { type: 'training', train: [ref] })
      check(stepParty(marked, { type: 'improve', skill: ref }), 'Improvement')
      if (p.fn === 'Independent' || ref.independent) continue
      for (const q of list) {
        if (q.ref.independent || q.p === p || q.p.fn === 'Independent') continue
        let fused
        try {
          fused = stepParty(s, { type: 'fuse', primary: ref, secondary: q.ref })
        } catch (e) {
          if (e instanceof Error && e.message.includes('Missing dependency')) continue
          throw e
        }
        check(fused, 'Fusion')
        break
      }
    }
    for (let j = 0; j < 12; j++) {
      const table = { relief: false, kind: 'Tag', tier: 'Basic Foe', seed: rnd.draw(2 ** 32) } as const
      const a = bonus(s, table)
      assert(a?.type === 'awardTag')
      const b = otherBonus(s, table, a)
      assert(b?.type === 'awardTag')
      if (a.skill.name === b.skill.name && a.skill.independent === b.skill.independent)
        assert.notEqual(labelOf(concrete(a.tag)), labelOf(concrete(b.tag)))
      for (const m of [a, b]) record('Reward', s, m.skill, m.tag, stepParty(s, m), m.companion)
    }
  }
}
const table = [...totals.values()]
for (const id of [
  'unique.multitarget-n',
  'unique.explosive-n',
  'unique.n-targets',
  'restriction.unlucky',
]) {
  const t = totals.get(id)!
  assert(t.Improvement && t.Reward && t.Fusion, id)
}
console.log(counts, pairs)
if (version === currentGenerator && rounds >= 4)
  for (const id of ['effect.attack', 'effect.bolster']) {
    const row = totals.get(id)!
    console.log(row)
    assert(row.Improvement && row.Fusion && row.Reward, id)
  }
for (const route of ['Reward', 'Improvement', 'Fusion'] as const)
  console.log(route, table.filter((t) => t[route]).length)
console.log(
  'Observed',
  table.filter((t) => t.example).length,
  'Unseen',
  table.filter((t) => !t.example).map((t) => t.id)
)
if (process.argv[3] && process.argv[3] !== '--single')
  writeFileSync(process.argv[3], JSON.stringify({ version, rounds, counts, pairs, table }, null, 2))

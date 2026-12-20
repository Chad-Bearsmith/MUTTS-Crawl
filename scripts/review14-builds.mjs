// Fixed-BP counterfactuals. No live offers, saves or enemy generators are changed.
import assert from 'node:assert/strict'
import { load, parties } from './review13.mjs'
import { high, corrected, context, purchase, assertPriced, runStudy, protections } from './review14.mjs'
import { guard } from './review13-guards.mjs'
import { enemyPlan } from '../src/rules/enemy.ts'
import { stream } from '../src/rules/construction.ts'
import { budget } from '../src/rules/creation.ts'
import { funding } from '../src/rules/packages.ts'
import { hasDamagePlan, checkDistinctChoices } from '../src/rules/buildPolicy.ts'

const tag = (id) => ({ id })
const damage = (t) => t.id.startsWith('damage.')
const role = {
  'Spar Thrust': ['bane.amplify-x'],
  'Draw Thread': ['bane.recurring-x'],
  'Piercing Cry': ['bane.amplify-x'],
  'Divided Note': ['bane.recurring-x'],
  'Hooked Blade': ['bane.amplify-x'],
}
// Preserve both notes on the Chime, and the Crier's separate opening call.
// Keep Damage, one defining Bane and a deliberately narrower reach.
export function focus(b, bypass = false) {
  const i = b.skills.findIndex((p) => p.fn === 'Action' && p.labels.includes('Attack'))
  const p = b.skills[i],
    keep = role[p.name]
  assert(keep, p.name)
  const tags = p.bindings.filter(
    (t) => t.id === 'function.action' || t.id === 'effect.attack' || damage(t) || keep.includes(t.id)
  )
  if (p.name === 'Hooked Blade') tags.push({ id: 'bane.hinder-x-universal-or-category', x: 'Defend' })
  tags.push(...['range.same-zone', 'range.distance-1', 'range.distance-2'].map(tag))
  if (p.name === 'Piercing Cry') tags.push(tag('range.distance-3'))
  if (bypass) tags.push(tag('unique.undefendable'))
  const updated = purchase(p, tags, context(b))
  assert.deepEqual(updated.bindings.filter(damage), p.bindings.filter(damage))
  b.skills[i] = updated
  return updated
}
// Within each rank the Enemy uses its own plan, never the player's inventory.
// Foes at the former Boss price use the same purchase policy.
export function doctrine(b, plan, tier, late = false) {
  const cap = budget(tier).limit
  if (cap < 175) return
  const paid = (p, bindings) => purchase(p, bindings, context(b))
  const type = b.skills[0].bindings.find(damage)
  const match = b.skills[0].labels[b.skills[0].bindings.indexOf(type)]
  const repeat = ['Breakwater', 'Spindle', 'Harrier', 'Kiln', 'Molting'].includes(plan)
  b.skills = b.skills.map((p) => {
    if (p.labels.includes('Defend')) {
      const tags = p.bindings.filter(
        (t) =>
          ![
            'unique.n-free',
            'restriction.cooldown-2',
            'restriction.over-n-10-wounded',
            'restriction.under-n-10-wounded',
          ].includes(t.id)
      )
      tags.push(repeat ? tag('unique.innate') : { id: 'unique.n-free', n: 1 })
      if (['Harrier', 'Marksman'].includes(plan)) tags.push(tag('effect.move'))
      if (plan === 'Molting') tags.push(tag('restriction.if-wounded'))
      if (plan === 'Kiln') tags.push({ id: 'restriction.under-n-10-wounded', n: 5 })
      if (plan === 'Leech') tags.push(tag('effect.remove-bane'))
      if (plan === 'Ambusher') tags.push(tag('restriction.if-wounded'))
      return paid(p, tags)
    }
    // The Kiln and its shell resist their own element, irrespective of opponent.
    if (p.name === 'Fault Finder' && ['Kiln', 'Molting'].includes(plan))
      return paid(p, [...p.bindings, { id: 'boon.reduce-x', x: match }])
    if (p.name === 'Steady Hand' && late)
      return paid(
        p,
        p.bindings.map((t) =>
          t.id === 'restriction.under-n-10-wounded' ? { ...t, id: 'restriction.over-n-10-wounded' } : t
        )
      )
    return p
  })
  checkDistinctChoices(b)
  const { left } = funding(tier, b)
  assert.equal(left.general + left.earned, 0)
  assert.equal(left.expertise, budget(tier).expertise)
  assert(hasDamagePlan(b, 'enemy'))
}
export function kit(spec, arm, j) {
  const varied = ['varied', 'late', 'general', 'generalLate'].includes(arm)
  const design = ['general', 'generalLate'].includes(arm)
  const v = design ? structuredClone(spec) : corrected(spec, varied ? 'veil' : 'bothVeil', j)
  const b = v.player
  if (design) {
    // Verify a simpler approach outside the high-BP group. No rewriting
    // non-improvable gear, resource costs, or Skills tied to a companion.
    const ctx = context(b)
    b.skills = b.skills.map((p) => {
      if (p.fn === 'Action' && p.labels.includes('Attack')) {
        const tags = p.bindings.filter(
          (t) =>
            t.id !== 'unique.unopposable' &&
            !(p.labels.includes('Any') && t.id.startsWith('range.') && t.id !== 'range.any')
        )
        if (tags.length !== p.bindings.length && !p.labels.includes('No Improvement'))
          return purchase(p, tags, ctx)
      }
      if (
        !high(p) ||
        p.labels.includes('Shared') ||
        p.bindings.some((t) => t.id === 'restriction.use-n-x')
      )
        return p
      const tags = guard(p, ctx).bindings.filter((t) => !protections.includes(t.id))
      return purchase(p, tags, ctx)
    })
  } else focus(b, arm === 'bypass')
  if (varied)
    doctrine(
      v.enemies[0].build,
      enemyPlan(stream(v.seed).draw(2 ** 32)),
      v.tiers[0],
      ['late', 'generalLate'].includes(arm)
    )
  return assertPriced(spec, v)
}
if (import.meta.main) {
  const [root, out, start = '0', stride = '1', names = 'pressure,bypass,varied,late'] =
    process.argv.slice(2)
  const list = parties(root)
  for (const arm of names.split(',')) {
    assert(['pressure', 'bypass', 'varied', 'late', 'general', 'generalLate', 'eliteBase'].includes(arm))
    const elite = ['general', 'generalLate', 'eliteBase'].includes(arm)
    const files = list.filter((f) =>
      elite ? f.endsWith('-175.gz') : f.endsWith('-200.gz') && load(f).party.build.skills.some(high)
    )
    assert.equal(files.length, elite ? 19 : 15)
    runStudy({
      root,
      out,
      arms: [arm],
      files: () => files,
      start: +start,
      stride: +stride,
      reference: elite ? 'earlier' : 'live',
      tier: elite ? 'Heroic Elite' : 'Heroic Boss',
      each: elite ? 1 : 3,
      change: arm === 'eliteBase' ? (s) => assertPriced(s, s) : kit,
    })
  }
}

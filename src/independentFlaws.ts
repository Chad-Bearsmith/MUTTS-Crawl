// Bellwater generation policy, separate from the SRD's general Flaw legality.
// Only offer a vulnerability when this duel contains a way to trigger it.
import { makeFlaw, type Flaw } from './rules/flaws.ts'
import { quote, type Binding } from './rules/library.ts'
import { banes, type Skill } from './skills.ts'

type Roll = { pick: <T>(items: readonly T[]) => T; draw: (n: number) => number }
type Context = { health: number; attack: Skill; foe: { damage: Skill['damage']; list: string[] }[] }
const allowed = [
  'bane.amplify-x',
  'bane.blind',
  'flaw-bane.misfortune-x',
  'flaw-bane.hinder-x',
  'bane.recurring-x',
  'bane.amplify-bane',
]
const prefixes = ['Glass', 'Frayed', 'Fading', 'Brittle', 'Splintered', 'Tarnished']
const roots = ['Shell', 'Sight', 'Luck', 'Focus', 'Ember', 'Ward']
function options({ health, attack, foe }: Context) {
  const damage = [...new Set(foe.map((k) => k.damage))]
  const choices: Binding[] = [
    ...damage.map((x) => ({ id: 'bane.amplify-x', x })),
    { id: 'bane.blind' },
    { id: 'flaw-bane.misfortune-x', x: attack.name },
    { id: 'flaw-bane.hinder-x', x: attack.name },
  ]
  if (health >= 30) choices.push({ id: 'bane.recurring-x', x: attack.damage })
  const bane = foe.flatMap((k) => k.list).find((t) => banes.some((b) => b === t))
  if (bane && ['Blind', 'Hinder Attack'].includes(bane)) choices.push({ id: 'bane.amplify-bane' })
  return { damage, bane, choices }
}
function modifiers(ctx: Context) {
  const { damage, bane } = options(ctx)
  const x = ctx.attack.name
  const growth: Binding[] = []
  for (const n of [1, 2]) {
    growth.push(
      { id: 'flaw.n-when-success', n },
      { id: 'flaw.n-when-failure', n },
      { id: 'flaw.n-when-x', x, n },
      { id: 'flaw.n-when-x-success', x, n },
      { id: 'flaw.n-when-x-failure', x, n }
    )
    for (const d of damage) growth.push({ id: 'flaw.n-on-x', x: d, n })
  }
  growth.push({ id: 'flaw.n-on-damage', n: 1 })
  if (bane) growth.push({ id: 'flaw.n-on-bane', n: 1 }, { id: 'flaw.n-on-x', x: bane, n: 2 })
  const gates: Binding[] = [
    { id: 'flaw.if-wounded' },
    { id: 'flaw.over-n-10-wounded', n: 2 },
    { id: 'flaw.under-n-10-wounded', n: 8 },
  ]
  if (bane) gates.push({ id: 'flaw.if-x', x: bane })
  return { growth, gates }
}
function viable(ctx: Context, f: Flaw) {
  const id = f.bane.id
  const gated = f.tags.some((t) => t.id.startsWith('flaw.if-') || t.id.includes('-wounded'))
  const growing = f.tags.some((t) => t.id.startsWith('flaw.n-'))
  // No permanent shutdown of the sole attack, no stacking two penalties to it.
  if (id === 'bane.blind' && growing)
    return gated && f.magnitude <= 9 && f.tags.some((t) => t.id === 'flaw.n-when-success' && t.n === 2)
  if (id === 'bane.blind' || id === 'flaw-bane.hinder-x')
    return f.magnitude <= 10 && ctx.attack.total - f.magnitude >= 30 && gated && !growing
  if (id === 'flaw-bane.misfortune-x')
    return gated && !growing && !f.tags.some((t) => t.id === 'flaw.permanent') && f.magnitude <= 10
  if (id === 'bane.recurring-x')
    return (
      f.tags.some((t) => t.id === 'flaw.if-wounded') &&
      f.magnitude <= 10 &&
      (!growing || f.tags.some((t) => t.id === 'flaw.n-on-damage'))
    )
  if (id === 'bane.amplify-bane') return !gated
  return !f.tags.some((t) => t.id === 'flaw.if-x') && f.magnitude <= 19
}
function candidates(ctx: Context, points: number, banes: Binding[]) {
  const { gates, growth } = modifiers(ctx)
  const result: Flaw[] = []
  for (const bane of banes) {
    const suffix = roots[allowed.indexOf(bane.id)]
    for (const gate of [undefined, ...gates])
      for (const modifier of [undefined, ...growth, { id: 'flaw.permanent' }]) {
        const tags = [gate, modifier].filter((b): b is Binding => !!b)
        const rest = points - quote(bane) - tags.reduce((sum, b) => sum + quote(b), 0)
        if (
          rest < 25 ||
          rest % 5 ||
          (bane.id === 'flaw-bane.misfortune-x' && modifier?.id === 'flaw.permanent')
        )
          continue
        const f = makeFlaw(suffix, points, bane, tags, 'independent')
        if (viable(ctx, f)) result.push(f)
      }
  }
  return result
}
export function generateFlaws(r: Roll, ctx: Context) {
  const { choices } = options(ctx)
  const split = !!r.draw(2)
  const first = split ? r.pick([40, 45, 50, 55, 60]) : 100
  const vulnerability = choices.filter((b) => b.id === 'bane.amplify-x' || b.id === 'bane.amplify-bane')
  function choose(pool: Binding[], points: number) {
    const items = candidates(ctx, points, pool)
    const category = r.pick([...new Set(items.map((f) => f.bane.id))])
    const f = r.pick(items.filter((f) => f.bane.id === category))
    return { ...f, name: r.pick(prefixes) + ' ' + f.name }
  }
  const result = [choose(split ? vulnerability : choices, first)]
  if (split)
    result.push(
      choose(
        choices.filter((b) => !vulnerability.includes(b)),
        100 - first
      )
    )
  return result
}
export function validateFlaws(ctx: Context, flaws: Flaw[]) {
  if (!flaws.length || flaws.reduce((n, f) => n + f.points, 0) !== 100)
    throw Error('Invalid Independent Flaw funding')
  const { choices } = options(ctx)
  const seen = new Set<string>()
  for (const f of flaws) {
    const key = f.bane.id
    if (
      seen.has(key) ||
      !f.name.trim() ||
      !candidates(ctx, f.points, choices).some(
        (c) =>
          c.magnitude === f.magnitude &&
          c.bane.id === f.bane.id &&
          c.bane.x === f.bane.x &&
          JSON.stringify(c.tags) === JSON.stringify(f.tags)
      )
    )
      throw Error('Invalid Independent Flaw')
    seen.add(key)
  }
  if (
    (seen.size === 2 && [...seen].filter((k) => k.startsWith('bane.amplify-')).length !== 1) ||
    seen.size > 2
  )
    throw Error('Overlapping Independent Flaws')
}

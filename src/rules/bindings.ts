// SRD Skill Tags / Tag Variables. The published IDs distinguish prices even
// when the display labels are identical. Do not recover IDs from display text.
import { lookup, quote, tags, type Binding } from './library.ts'
export type Context = {
  skills?: readonly string[]
  summons?: readonly string[]
  independents?: readonly string[]
  transferable?: readonly string[]
  banes?: readonly string[]
  boons?: readonly string[]
  customBanes?: readonly string[]
  customBoons?: readonly string[]
}
// Crawl excludes GM-adjudicated Expertise and does not use Skill Stunting.
export function allowedInCrawl(id: string) {
  const t = lookup(id)
  return (
    id !== 'bane.compel' &&
    id !== 'boon.reduce-fatigue' &&
    id !== 'flaw-bane.amplify-fatigue' &&
    t.category !== 'Expertise' &&
    id !== 'function.expertise' &&
    id !== 'reward-restriction.no-stunt'
  )
}
export function labelOf(b: Binding, omitN = false): string {
  const t = lookup(b.id)
  const x = typeof b.x === 'object' ? labelOf(b.x, omitN) : b.x
  return t.label.replace(/\b[NXZ]\b/g, (k) =>
    k === 'N' ? (omitN || b.n === undefined ? 'N' : String(b.n)) : k === 'Z' ? (b.z ?? 'Z') : (x ?? 'X')
  )
}
export function reference(b: Binding): string | undefined {
  if (typeof b.x === 'string') return b.x
  if (!b.x) return
  const t = lookup(b.x.id)
  if (t.label.startsWith('Z ')) return b.x.z
  if (t.label === 'Cumulative X' || t.label === 'Delayed N X') return reference(b.x)
  return labelOf(concrete(b.x))
}
export function aliases(b: Binding): string[] {
  const { label } = lookup(b.id)
  if ((label === 'Cumulative X' || label === 'Delayed N X') && typeof b.x === 'object')
    return aliases(b.x)
  return [...new Set([labelOf(b), labelOf(b, true), ...(b.z ? [b.z] : [])])]
}
const grouped = (category: string) =>
  tags
    .filter(
      (t) =>
        (t.id === 'bane.compel' || allowedInCrawl(t.id)) &&
        t.category === category &&
        t.contexts.includes('Skill') &&
        !t.parameters.length
    )
    .map((t) => t.label)
const fixed = {
  damage: grouped('Damage'),
  banes: grouped('Bane').map((label) => (label === 'Compel' ? 'Compel Spend 1 AP' : label)),
  boons: grouped('Boon'),
  categories: ['Health', 'Stamina', ...['Trigger', 'Opposition', 'Effect'].flatMap(grouped)],
}
const wrappers = new Set([
  'bane.cumulative-x',
  'boon.cumulative-x',
  'bane.delayed-n-x',
  'boon.delayed-n-x',
  'restriction.x-activation',
  'independent.x-summon',
])
export function pricedReference(id: string) {
  return wrappers.has(id)
}
export function domains(id: string, ctx: Context): readonly string[] {
  const usable = (name: string) => !['Fatigue', 'Reduce Fatigue', 'Amplify Fatigue'].includes(name)
  const bane = (ctx.banes ?? [...fixed.banes, ...(ctx.customBanes ?? [])]).filter(usable),
    boon = (ctx.boons ?? [...fixed.boons, ...(ctx.customBoons ?? [])]).filter(usable)
  const either = [...bane, ...boon]
  const damage = [...fixed.damage, ...either]
  if (id.endsWith('-universal-or-category')) return fixed.categories
  if (id.endsWith('-damage-bane-boon')) return damage
  if (id.endsWith('-x-function')) return ['Action', 'Reaction', 'Universal']
  if (id.startsWith('flaw.n-when-x'))
    return [...(ctx.skills ?? []), ...damage, ...grouped('Unique'), ...grouped('Restriction')]
  switch (id) {
    case 'trigger.on-x':
      return [...damage, ...grouped('Unique'), ...grouped('Restriction')]
    case 'flaw.n-on-x':
      return damage
    case 'bane.recurring-x':
      return fixed.damage
    case 'bane.compel-x':
      return ['Bow', 'Kneel', 'Count Stars', 'Salute', 'Sing', 'Keep Still', 'Dance', 'Ring the Bell']
    case 'bane.amplify-x':
    case 'boon.reduce-x':
      return [...fixed.damage, ...bane]
    case 'bane.reduce-remove-x':
    case 'boon.amplify-remove-x':
      return bane
    case 'boon.amplify-x':
    case 'bane.reduce-x':
    case 'bane.amplify-remove-x':
    case 'boon.reduce-remove-x':
    case 'flaw-bane.erase-x':
    case 'flaw-bane.inactivate-x':
    case 'restriction.use-n-x':
      return boon
    case 'flaw-bane.disable-x':
      return (ctx.skills ?? []).filter(
        (s) => !['Health', 'Stamina', ...(ctx.independents ?? [])].includes(s)
      )
    case 'flaw-bane.hinder-x':
    case 'flaw-bane.misfortune-x':
      return ctx.skills ?? []
    case 'flaw.n-when-summon-x':
      return ctx.summons ?? []
    case 'reward-unique.attached-to-x':
      return ctx.transferable ?? []
    case 'trigger.on-remove-x':
    case 'effect.remove-specific':
    case 'restriction.if-x':
    case 'restriction.if-target-x':
    case 'restriction.if-source-x':
    case 'restriction.if-recipient-x':
    case 'flaw.if-x':
    case 'flaw.if-not-x':
      return either
    default:
      throw Error('No X domain for ' + id)
  }
}
export function accepts(id: string, category: string) {
  if (pricedReference(id))
    return (
      category === (id.startsWith('bane.') ? 'Bane' : id.startsWith('boon.') ? 'Boon' : 'Restriction')
    )
  if (id === 'trigger.on-x' || id.startsWith('flaw.n-when-x'))
    return ['Bane', 'Boon', 'Damage', 'Unique', 'Restriction'].includes(category)
  if (id === 'flaw.n-on-x' || id.endsWith('damage-bane-boon'))
    return ['Damage', 'Bane', 'Boon'].includes(category)
  if (id.endsWith('universal-or-category')) return ['Trigger', 'Opposition', 'Effect'].includes(category)
  if (id === 'bane.amplify-x' || id === 'boon.reduce-x') return ['Damage', 'Bane'].includes(category)
  if (['bane.reduce-remove-x', 'boon.amplify-remove-x'].includes(id)) return category === 'Bane'
  if (
    [
      'bane.reduce-x',
      'boon.amplify-x',
      'bane.amplify-remove-x',
      'boon.reduce-remove-x',
      'flaw-bane.erase-x',
      'flaw-bane.inactivate-x',
      'restriction.use-n-x',
    ].includes(id)
  )
    return category === 'Boon'
  if (id === 'bane.recurring-x') return category === 'Damage'
  return (
    [
      'trigger.on-remove-x',
      'effect.remove-specific',
      'restriction.if-x',
      'restriction.if-target-x',
      'restriction.if-recipient-x',
      'restriction.if-source-x',
      'flaw.if-x',
      'flaw.if-not-x',
    ].includes(id) && ['Boon', 'Bane'].includes(category)
  )
}
export function validateBinding(b: Binding, ctx: Context = {}, symbolic = false, depth = 0) {
  if (depth > tags.length) throw Error('Recursive binding')
  const t = lookup(b.id)
  // Keep the old 40 BP binding readable when replaying or repricing a saved Skill.
  if (b.id !== 'bane.compel' && !allowedInCrawl(b.id)) throw Error('Reference only in Crawl: ' + b.id)
  for (const key of Object.keys(b))
    if (
      key !== 'id' &&
      !t.parameters.some((p) => p.name.toLowerCase() === key) &&
      b[key as keyof Binding] !== undefined
    )
      throw Error('Unexpected variable in ' + t.label)
  for (const p of t.parameters) {
    if (p.name === 'Z') {
      if (b.z === 'Fatigue' || !b.z?.trim() || b.z !== b.z.trim() || tags.some((t) => t.label === b.z))
        throw Error('Expected unique Z')
    } else if (p.name === 'X') {
      if (b.id === 'bane.compel-x') {
        // Flavor text never selects a command, target, Skill, AP amount or payer.
        if (
          b.x !== 'Spend 1 AP' &&
          (typeof b.x !== 'string' || !/^[\p{L}][\p{L} ’'\-]{0,31}$/u.test(b.x) || b.x !== b.x.trim())
        )
          throw Error('Invalid Compel description')
      } else if (typeof b.x === 'object' && b.x) {
        const child = lookup(b.x.id)
        if (!accepts(b.id, child.category) || !child.contexts.includes('Skill'))
          throw Error('Invalid nested X for ' + t.label)
        validateBinding(b.x, ctx, !pricedReference(b.id), depth + 1)
      } else if (!b.x || pricedReference(b.id) || !domains(b.id, ctx).includes(b.x))
        throw Error('Invalid X for ' + t.label)
    }
  }
  // An unpriced reference can name a family, e.g. [On Use N Boost].
  if (symbolic && b.n === undefined && t.parameters.some((p) => p.name === 'N')) return
  quote(b)
}
export function concrete(b: Binding): Binding {
  // Keep the purchased narrative on the sheet. All rules, including Remove X,
  // conditional Tags and duplicate checks, see one Compel condition.
  if (b.id === 'bane.compel-x') return { ...b, x: 'Spend 1 AP' }
  if (typeof b.x !== 'object') return b
  return { ...b, x: pricedReference(b.id) ? concrete(b.x) : reference(b) }
}

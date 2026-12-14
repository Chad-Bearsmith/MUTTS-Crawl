// SRD 33, Skill Costs, Targeting, Reactions, Range, Unique and Restriction Tags.
import { labelOf } from './bindings.ts'
import { active, nameOf, reduce, type Condition } from './conditions.ts'
import { inRange, reactionTarget, triggers, type Event } from './events.ts'
import { checkStructure, lookup, quote, type Binding } from './library.ts'
export type Recipient = {
  id: string
  zone: number
  damage: number
  threshold: number
  defeated: boolean
  allied: boolean
  conditions: Condition[]
}
export type Uses = { round?: number; count: number; free: number; permanent: number }
export function blockedByDamage(
  label: string,
  damage: number,
  threshold: number,
  defeated: boolean,
  n?: number
) {
  switch (label.replace('If Target ', 'If ')) {
    case 'If Defeated':
      return !defeated
    case 'If Not Defeated':
      return defeated
    case 'If Wounded':
      return damage === 0
    case 'If Not Wounded':
      return damage !== 0
    case 'Over (N×10)% Wounded':
      return damage * 10 < threshold * n!
    case 'Under (N×10)% Wounded':
      return damage * 10 > threshold * n!
    default:
      return false
  }
}
function present(c: Recipient, x: Binding['x']) {
  return active(c.conditions).some((e) => nameOf(e) === x)
}
export function eligible(bindings: Binding[], who: Recipient, field: Recipient[], event?: Event) {
  const labels = bindings.map((b) => lookup(b.id).label)
  if (
    labels.includes('Reaction') &&
    (!event ||
      !bindings.some((b) => {
        const t = lookup(b.id)
        return t.category === 'Trigger' && triggers(t.label, event, String(b.x))
      }))
  )
    return []
  return field.filter((target) => {
    const self = target.id === who.id
    if (
      !inRange(labels, Math.abs(target.zone - who.zone), self) ||
      (event && !reactionTarget(event, labels, who.id, target.id))
    )
      return false
    return bindings.every((b) => {
      const t = lookup(b.id).label
      const subject = t.startsWith('If Target ') ? target : who
      if (blockedByDamage(t, subject.damage, subject.threshold, subject.defeated, b.n)) return false
      switch (t) {
        case 'Others':
          return !self
        case 'If X':
        case 'If Target X':
          return present(subject, b.x)
        case 'If Not X':
          return !present(subject, b.x)
        case 'If Target Defeated':
        case 'If Target Not Defeated':
          return self || target.allied
        case 'If Source X':
          return field.some((c) => c.id === event?.source && present(c, b.x))
        case 'If Recipient X':
          return event?.targets.includes(target.id)
            ? present(target, b.x)
            : field.some((c) => event?.targets.includes(c.id) && present(c, b.x))
        default:
          return true
      }
    })
  })
}
export function lockTargets(
  bindings: Binding[],
  who: Recipient,
  candidates: Recipient[],
  selected: string[],
  zones: number[] = [],
  includeSelf?: boolean
) {
  const get = (id: string) => bindings.find((b) => b.id === id)
  const explode = get('unique.explosive-n'),
    multi = get('unique.multitarget-n')
  const automatic = get('restriction.automatic')
  const available = candidates.filter((c) => (!multi && !explode) || zones.includes(c.zone))
  if (multi || explode) {
    if (
      new Set(zones).size !== zones.length ||
      zones.length !== (multi ?? explode)!.n ||
      zones.some(
        (z) =>
          !Number.isInteger(z) ||
          z < 1 ||
          z > 5 ||
          !inRange(
            bindings.map((b) => lookup(b.id).label),
            Math.abs(z - who.zone),
            false
          )
      )
    )
      throw Error('Invalid Combat Zones')
  } else if (zones.length) throw Error('Unexpected Combat Zone')
  if (explode && includeSelf === undefined && !get('restriction.self-destructive'))
    throw Error('Declare self eligibility')
  const ids =
    automatic || explode
      ? available
          .filter(
            (c) => !explode || includeSelf || get('restriction.self-destructive') || c.id !== who.id
          )
          .map((c) => c.id)
      : selected
  if (
    !ids.length ||
    ids.length !== new Set(ids).size ||
    ids.some((id) => !available.some((c) => c.id === id)) ||
    (!automatic && !explode && !multi && ids.length > (get('unique.n-targets')?.n ?? 1))
  )
    throw Error('Invalid targets')
  return [...ids]
}
export function usageBlock(
  label: string,
  round: number,
  uses?: { count: number; round?: number },
  n?: number
) {
  if (label === 'N Charges' && (uses?.count ?? 0) >= n!) return 'No Charges remaining'
  if (uses?.round !== undefined && (label === 'Cooldown 1' || label === 'Cooldown 2')) {
    const ready = uses.round + (label === 'Cooldown 1' ? 1 : 2)
    if (round < ready) return 'Available in Round ' + ready
  }
}
export function declaration(bindings: Binding[], omit: Binding[] = [], uncredited: string[] = []) {
  let penalty = 0
  const has = (id: string) => bindings.some((t) => t.id === id)
  if (new Set(omit).size !== omit.length) throw Error('Repeated omission')
  for (const b of omit) {
    const t = lookup(b.id)
    if (!bindings.includes(b) || t.category === 'Function' || has('restriction.automatic'))
      throw Error('Invalid omission')
    if (t.category === 'Restriction') {
      if (!has('unique.ignore')) throw Error('Requires Ignore')
      if (!uncredited.includes(labelOf(b))) penalty += Math.abs(quote(b))
    } else if (!has('unique.versatile')) throw Error('Requires Versatile')
  }
  const applied = bindings.filter((b) => !omit.includes(b))
  checkStructure(applied, true)
  return { applied, penalty }
}
// Quote before rolling. Commit only after the Critical decision, even on failure.
export function costOfUse(
  bindings: Binding[],
  uses: Uses,
  round: number,
  actor: Recipient,
  ap: number,
  free = false
) {
  let required = 1,
    drain = 0,
    spendFree = false
  const consume = new Map<string, number>()
  for (const b of bindings) {
    const t = lookup(b.id)
    quote(b)
    const reason = usageBlock(t.label, round, uses, b.n)
    if (reason) throw Error(reason)
    switch (t.label) {
      case 'N Uses':
        if (uses.permanent >= b.n!) throw Error('Skill lost')
        break
      case 'Draining N':
        drain += b.n!
        break
      case 'Exhausting N':
        required = b.n!
        break
      case 'N Free':
        if (free && uses.free < b.n!) spendFree = true
        break
      case 'Innate':
        if (free) required = 0
        break
      case 'Use N X': {
        if (typeof b.x !== 'string') throw Error('Missing Boon')
        consume.set(b.x, (consume.get(b.x) ?? 0) + b.n!)
      }
    }
  }
  if (spendFree) required = 0
  if ((free && required) || required > ap) throw Error('Insufficient AP or free uses')
  for (const [name, n] of consume)
    if (
      !active(actor.conditions.filter((c) => !c.environment)).some(
        (c) => c.kind === 'Boon' && nameOf(c) === name && c.magnitude >= n
      )
    )
      throw Error('Insufficient Boon Magnitude')
  return { required, drain, spendFree, consume, round }
}
export function payUse(
  cost: ReturnType<typeof costOfUse>,
  uses: Uses,
  actor: Recipient,
  waiveAP = false
) {
  uses.round = cost.round
  uses.count++
  uses.permanent++
  if (cost.spendFree) uses.free++
  for (const [name, n] of cost.consume) reduce(actor.conditions, 'Boon', name, n, 'cost')
  actor.damage = Math.min(actor.threshold, actor.damage + cost.drain)
  if (actor.damage >= actor.threshold) actor.defeated = true
  return waiveAP ? 0 : cost.required
}

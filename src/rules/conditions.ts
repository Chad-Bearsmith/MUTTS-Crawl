// SRD 33, Banes & Boons, Flaws, Passive Skills, Environmental Effects.
// Indices refer to published condition labels. Keep kind and X distinct for e.g. Reduce X.
import { conditions } from './library.ts'
export type Kind = 'Bane' | 'Boon'
export type Condition = {
  kind: Kind
  label: string
  x?: string
  magnitude: number
  static?: number
  flawIndex?: number
  origin?: string
  off?: boolean
  permanent?: boolean
  stackable?: boolean
  inactive?: boolean
  environment?: boolean
  noReset?: boolean
}
export type Pulse = { effect: 'Recover' | 'Damage'; x?: string; degrees: number }
function live(all: Condition[], c: Condition) {
  return (
    c.magnitude > 0 &&
    !c.inactive &&
    (c.kind === 'Bane' ||
      c.environment ||
      !all.some(
        (b) => b.label === 'Inactivate X' && b.magnitude > 0 && !b.inactive && b.x === nameOf(c)
      ))
  )
}
export function nameOf(c: Condition) {
  return c.label === 'Z' ? c.x! : c.label.replace(/\bX\b/g, () => c.x!)
}
export function active(all: Condition[]) {
  const groups = new Map<string, Condition[]>()
  for (const c of all) {
    if (!live(all, c)) continue
    const key = JSON.stringify([c.kind, c.label, c.x])
    const group = groups.get(key) ?? []
    group.push(c)
    groups.set(key, group)
  }
  return [...groups.values()].map((group) => {
    const fixed = group.filter((c) => !c.stackable)
    const cumulative = group.reduce((v, c) => v + (c.stackable ? c.magnitude : 0), 0)
    const magnitude =
      Math.max(0, ...fixed.map((c) => c.magnitude)) + Math.max(0, fixed.length - 1) + cumulative
    return { ...group[0], magnitude }
  })
}
export function reduce(
  all: Condition[],
  kind: Kind,
  name: string,
  amount: number,
  reason: 'cost' | 'self' | 'normal' = 'normal'
) {
  if (!Number.isSafeInteger(amount) || amount < 0) throw Error('Invalid reduction')
  for (const c of all)
    if (
      c.kind === kind &&
      nameOf(c) === name &&
      live(all, c) &&
      !c.environment &&
      (!c.permanent || (c.kind === 'Boon' && reason !== 'normal'))
    ) {
      c.magnitude = Math.max(0, c.magnitude - amount)
    }
}
function pulse(c: Condition): Pulse[] {
  if (c.label === 'Recurring X') return [{ effect: 'Damage', x: c.x, degrees: c.magnitude }]
  if (c.label === 'Regenerate') return [{ effect: 'Recover', degrees: c.magnitude }]
  return []
}
export function apply(all: Condition[], c: Condition, cumulative = false) {
  if (
    !conditions.some((d) => d.label === c.label && d.kind === c.kind) ||
    (/\b[ZX]\b/.test(c.label) && !c.x?.trim()) ||
    !Number.isSafeInteger(c.magnitude)
  )
    throw Error('Invalid condition')
  const existing = active(all)
  let m = c.magnitude
  for (const b of existing) {
    if (c.environment && b.label === 'Amplify Environmental ' + c.kind) m += b.magnitude
    if (c.environment && b.label === 'Reduce Environmental ' + c.kind) m -= b.magnitude
    if (c.label === 'Fatigue' && b.label === 'Amplify Fatigue') m += b.magnitude
    if (c.label === 'Fatigue' && b.label === 'Reduce Fatigue') m -= b.magnitude
  }
  if (m <= 0 || c.magnitude <= 0) return []
  if (c.label === 'Erase X' && !c.environment) {
    reduce(all, 'Boon', c.x!, m)
    return []
  }
  const old = all.find(
    (d) =>
      d.label === c.label && d.x === c.x && d.kind === c.kind && !d.environment && d.static === undefined
  )
  if (c.static === undefined && !c.environment && old) {
    if (
      old.inactive ||
      (c.kind === 'Boon' && existing.some((d) => d.label === 'Inactivate X' && d.x === nameOf(c)))
    )
      return []
    old.magnitude = cumulative ? old.magnitude + m : m > old.magnitude ? m : old.magnitude + 1
  } else all.push({ ...c, magnitude: m })
  return c.environment ||
    c.inactive ||
    (c.kind === 'Boon' && existing.some((d) => d.label === 'Inactivate X' && d.x === nameOf(c)))
    ? []
    : pulse({ ...c, magnitude: m })
}
export function startPulses(all: Condition[]) {
  return active(all).flatMap(pulse)
}
export function resetScene(all: Condition[]) {
  return all
    .filter((c) => c.static !== undefined && !c.environment && (!c.noReset || c.magnitude > 0))
    .map((c) => ({ ...c, magnitude: c.noReset ? c.magnitude : c.static! }))
}
export function move(all: Condition[], distance: number) {
  const prevented = Math.min(
    Math.abs(distance),
    active(all).find((c) => c.label === 'Immobile')?.magnitude ?? 0
  )
  reduce(all, 'Bane', 'Immobile', prevented)
  return distance - Math.sign(distance) * prevented
}
export function priorities(all: Condition[], label: 'Compel X' | 'Controlled by X') {
  const list = active(all).filter((c) => c.label === label)
  const max = Math.max(...list.map((c) => c.magnitude))
  return list.filter((c) => c.magnitude === max).map((c) => c.x!)
}
export function advance(
  all: Condition[],
  when: 'endTurn' | 'comply' | 'forced' | 'controllerTurnOrDefeat',
  who?: string
) {
  for (const c of active(all)) {
    if (
      (when === 'endTurn' && c.label === 'Disable X') ||
      (when === 'comply' && c.label === 'Compel X') ||
      (when === 'forced' && c.label === 'Controlled by X')
    )
      reduce(all, 'Bane', nameOf(c), 1)
    if (when === 'controllerTurnOrDefeat' && c.label === 'Controlled by X' && c.x === who)
      reduce(all, 'Bane', nameOf(c), Number.MAX_SAFE_INTEGER)
  }
}
export function rollEffects(
  all: Condition[],
  labels: string[],
  other: boolean,
  initiative = false,
  remove?: string | string[]
) {
  let boost = 0,
    hinder = 0,
    extra = 0,
    disabled = false
  const fortune: Condition[] = [],
    misfortune: Condition[] = []
  const ignored = Array.isArray(remove) ? remove : [remove]
  const unerring = labels.includes('Unerring')
  for (const c of active(all)) {
    const m = c.magnitude
    const hit = !!c.x && labels.includes(c.x)
    if (c.label === 'Disable X' && hit) disabled = true
    if (c.label === 'Boost' || (c.label === 'Boost X' && hit)) boost = Math.max(boost, m)
    if (c.label === 'Boost Initiative' && initiative) extra += m
    if (c.label === 'Fortune' || (c.label === 'Fortune X' && hit)) fortune.push(c)
    if (unerring || ignored.includes(nameOf(c))) continue
    if (c.label === 'Hinder' || (c.label === 'Hinder X' && hit) || (c.label === 'Blind' && other))
      hinder = Math.max(hinder, m)
    if (c.label === 'Fatigue' || (c.label === 'Hinder Initiative' && initiative)) extra -= m
    if (c.label === 'Misfortune' || (c.label === 'Misfortune X' && hit)) misfortune.push(c)
  }
  return { delta: boost - hinder + extra, disabled, fortune, misfortune }
}
export function adjustment(
  all: Condition[],
  effect: Kind | 'Damage' | 'Remove' | 'Recover' | 'Other',
  label: string,
  own: boolean,
  unreducable = false,
  selected?: { kind: Kind; name: string }
) {
  let value = 0
  for (const c of active(all)) {
    if (c.label === 'Hidden' && !own && !unreducable) value -= c.magnitude
    const plus = c.label.startsWith('Amplify ')
    if (!plus && (!c.label.startsWith('Reduce ') || unreducable || nameOf(c) === selected?.name))
      continue
    const key = c.label.slice(plus ? 8 : 7)
    const relevant =
      effect === 'Remove' && selected
        ? key === 'Remove ' + selected.kind || (key === 'Remove X' && c.x === selected.name)
        : key === effect || (key === 'X' && c.x === label && ['Damage', 'Bane', 'Boon'].includes(effect))
    if (relevant) value += (plus ? 1 : -1) * c.magnitude
  }
  return value
}

// SRD 33, Targeting, Order of Operations & Resolutions, Skill Tags.
// Decision inputs are explicit so simulations and the UI can share the same declarations.
import { aliases, concrete } from './bindings.ts'
import { active, apply, nameOf, type Kind, type Condition } from './conditions.ts'
import { declaration, eligible, lockTargets, type Recipient } from './declaration.ts'
import { lookup, type Binding } from './library.ts'
import { conditionFromTag, outcome, resolveEffect, type Effect, type Resolution } from './effects.ts'
import { affected, interpose, react, type Event, type Frame } from './events.ts'
import { delay, type Delayed } from './timing.ts'

type Selection = { kind: Kind; name: string }
type Choice = {
  targets: string[]
  zones?: number[]
  includeSelf?: boolean
  interpose?: boolean
  damage?: string
  remove?: Record<string, Selection[]>
  omit?: Binding[]
  compulsion?: string
}
type Part = { effect: Effect; wait?: number }
type Use = {
  source: string
  tags: string[]
  penalty: number
  redirect?: string
  parts: { id: string; effects: Part[] }[]
}
function matches(label: string, b: Binding, c: Selection) {
  return label === 'Remove' || label === 'Remove ' + c.kind || (label === 'Remove X' && b.x === c.name)
}
function selectRemovals(target: Recipient, bindings: Binding[], choice: Choice) {
  const tags = bindings.map((b) => lookup(b.id).label)
  const removes = bindings.filter((b) => lookup(b.id).label.startsWith('Remove'))
  const pool = active(target.conditions).map((c) => ({ kind: c.kind, name: nameOf(c) }))
  const automatic = tags.includes('Automatic')
  const chosen = choice.remove?.[target.id] ?? []
  const keys = new Set<string>()
  const effects: Part[] = []
  for (const b of removes) {
    const label = lookup(b.id).label
    const fixed = label === 'Remove X'
    const selected = (automatic || fixed ? pool : chosen).filter((c) => matches(label, b, c))
    if (
      !automatic &&
      !fixed &&
      (!selected.length || (!tags.includes('Multiremoval') && selected.length > 1))
    )
      throw Error('Invalid removal count')
    for (const c of selected) {
      const key = JSON.stringify([c.kind, c.name])
      if (!pool.some((a) => a.kind === c.kind && a.name === c.name) || keys.has(key))
        throw Error('Invalid or repeated removal')
      keys.add(key)
      effects.push({ effect: { kind: 'Remove', selected: c } })
    }
  }
  if (chosen.some((c) => !keys.has(JSON.stringify([c.kind, c.name]))))
    throw Error('Unexpected selection')
  return effects
}
// Lock the actual targets and Damage before rolling. Moving later cannot invalidate them.
export function declareUse(
  bindings: Binding[],
  who: Recipient,
  field: Recipient[],
  choice: Choice,
  event?: Event,
  uncredited: string[] = []
): Use {
  const { applied: raw, penalty } = declaration(bindings, choice.omit, uncredited)
  const applied = raw.map(concrete)
  const tags = [...new Set(raw.flatMap((b) => [lookup(b.id).label, ...aliases(b)]))]
  if (!tags.includes(event ? 'Reaction' : 'Action')) throw Error('Wrong declaration window')
  const candidates = eligible(applied, who, field, event)
  const ids = lockTargets(applied, who, candidates, choice.targets, choice.zones, choice.includeSelf)
  if (choice.interpose && (!event || event.resolved || !tags.includes('Interpose') || ids.length !== 1))
    throw Error('Expected one unresolved Interpose target')
  const damages = applied
    .map((b) => lookup(b.id))
    .filter((t) => t.category === 'Damage')
    .map((t) => t.label)
  const damage = choice.damage ?? (damages.length === 1 ? damages[0] : undefined)
  if (damage ? !damages.includes(damage) : damages.length) throw Error('Declare one Damage Tag')
  if (Object.keys(choice.remove ?? {}).some((id) => !ids.includes(id)))
    throw Error('Unknown removal target')
  const effects: Part[] = []
  if (damage) effects.push({ effect: { kind: 'Damage', label: damage } })
  for (const b of applied) {
    const { category, label } = lookup(b.id)
    if (category === 'Bane' || category === 'Boon') {
      const c = conditionFromTag(b, who.id, choice.compulsion)
      effects.push({
        effect: { kind: category, condition: c.condition, cumulative: c.cumulative },
        wait: c.delay,
      })
    } else if (label === 'Recover' || label === 'Oppose' || label === 'Defend' || label === 'Support')
      effects.push({ effect: { kind: label } })
    else if (label === 'Move') effects.push({ effect: { kind: 'Move', destination: 0 } })
    else if (label === 'Remove X') tags.push('Remove ' + b.x)
  }
  const parts = ids.map((id) => {
    const target = candidates.find((c) => c.id === id)!
    return { id, effects: [...effects, ...selectRemovals(target, applied, choice)] }
  })
  return structuredClone({
    source: who.id,
    redirect: choice.interpose ? ids[0] : undefined,
    tags: tags.filter((t) => !damages.includes(t) || t === damage),
    penalty,
    parts,
  })
}
type Adjustment = { opposition: number[]; support: number[] }
type Pending = Frame & {
  detached?: boolean
  waitingFor?: string
  use: Use
  critical: boolean
  adjustments: Map<string, Adjustment>
}
export function rolledUse(
  use: Use,
  skill: string,
  roll: { degrees: number; critical: boolean },
  parent?: Pending,
  detached = false
): Pending {
  if (parent?.waitingFor) throw Error('Resolve the pending Reaction first')
  const { tags, parts, source } = use
  if ((!!parent || detached) !== tags.includes('Reaction')) throw Error('Missing or unexpected trigger')
  const effects = parts.flatMap((p) =>
    p.effects.map(({ effect: e }) => ({
      kind: e.kind,
      label: e.kind === 'Damage' ? e.label : 'condition' in e ? nameOf(e.condition) : e.kind,
    }))
  )
  const event: Event = {
    kind: parent || detached ? 'Reaction' : 'Action',
    source,
    tags,
    targets: parts.map((p) => p.id),
    effects,
    initial: roll.degrees,
  }
  // Interpose changes the trigger, not the target of the Reaction itself.
  // A merged target with conflicting earlier selections needs adjudication.
  let redirect
  if (parent && use.redirect !== undefined) {
    const replaced = affected(parent.event, use.redirect)
    const parts = parent.use.parts.filter((p) => replaced.includes(p.id) || p.id === source)
    const first = parts[0]
    if (
      parent.event.resolved ||
      !first ||
      parts.some(
        (p) =>
          JSON.stringify(p.effects) !== JSON.stringify(first.effects) ||
          JSON.stringify(parent.adjustments.get(p.id)) !==
            JSON.stringify(parent.adjustments.get(first.id))
      )
    )
      throw Error('Conflicting Interpose selections')
    redirect = { event: interpose(parent.event, use.redirect, source), parts, first }
  }
  const frame = parent
    ? react(parent, skill, event, tags.includes('Innate'))
    : { skill, event, used: [], innateEdges: [] }
  if (parent && redirect) {
    parent.event = redirect.event
    const { first, parts: replaced } = redirect
    const adjustments = parent.adjustments.get(first.id)!
    for (const part of replaced) parent.adjustments.delete(part.id)
    parent.adjustments.set(source, adjustments)
    parent.use.parts = parent.use.parts.flatMap((p) =>
      p === first ? [{ ...p, id: source }] : replaced.includes(p) ? [] : [p]
    )
  }
  if (parent) parent.waitingFor = skill
  return {
    ...frame,
    detached,
    use,
    critical: roll.critical,
    adjustments: new Map(parts.map((p) => [p.id, { opposition: [], support: [] }])),
  }
}
type Decisions = {
  destinations?: Record<string, number>
  order?: Record<string, number[]>
  turn?: number
}
type Deferred = { condition: Condition; cumulative: boolean }
export function releaseCondition(item: Delayed<Deferred>, target: Recipient) {
  if (item.targets?.[0] !== target.id) throw Error('Wrong delayed target')
  return apply(target.conditions, item.rolled.condition, item.rolled.cumulative)
}
// Commit on copies. Each effect sees the same pre-resolution adjustments even if
// another effect in this use adds or removes a condition. Invalid choices commit nothing.
export function resolveUse(
  frame: Pending,
  field: Recipient[],
  choices: Decisions = {},
  parent?: Pending
) {
  if (frame.waitingFor) throw Error('Resolve the pending Reaction first')
  if (frame.event.resolved) throw Error('Already resolved')
  if (
    !frame.detached &&
    frame.event.kind === 'Reaction' &&
    (!parent || parent.waitingFor !== frame.skill)
  )
    throw Error('Missing parent event')
  const { source, tags, parts } = frame.use
  const delayed: Delayed<Deferred>[] = []
  const modifiers: { id: string; kind: keyof Adjustment; value: number }[] = []
  const staged = parts.map(({ id, effects }) => {
    const target = field.find((a) => a.id === id)
    if (!target) throw Error('Unknown target')
    const next = structuredClone(target)
    const r: Resolution = {
      initial: frame.event.initial!,
      critical: frame.critical,
      own: id === source,
      tags,
      ...frame.adjustments.get(id)!,
    }
    const order = choices.order?.[id] ?? effects.map((_, i) => i)
    if (
      order.length !== effects.length ||
      new Set(order).size !== order.length ||
      order.some((i) => !Number.isInteger(i) || !effects[i])
    )
      throw Error('Invalid effect order')
    const results = order.map((i) => {
      const { effect, wait } = effects[i]
      const e =
        effect.kind === 'Move'
          ? { ...effect, destination: choices.destinations?.[id] ?? next.zone }
          : effect
      const value = outcome(target.conditions, r, e)
      if (wait && 'condition' in e) {
        if (!Number.isSafeInteger(choices.turn) || choices.turn! < 0) throw Error('Missing source turn')
        if (value.success && value.final > 0)
          delayed.push(
            delay(
              source,
              {
                condition: { ...e.condition, magnitude: Math.ceil(value.final / 5) },
                cumulative: !!e.cumulative,
              },
              { type: 'turnStart', owner: source, number: choices.turn! + wait },
              [id]
            )
          )
        return value
      }
      if (
        (e.kind === 'Oppose' || e.kind === 'Defend' || e.kind === 'Support') &&
        parent &&
        !parent.event.resolved &&
        value.success
      )
        for (const recipient of affected(parent.event, frame.use.redirect === id ? source : id))
          modifiers.push({
            id: recipient,
            kind: e.kind === 'Support' ? 'support' : 'opposition',
            value: value.final,
          })
      return resolveEffect(next, e, r, target.conditions)
    })
    return { target, next, results }
  })
  for (const change of modifiers) parent!.adjustments.get(change.id)![change.kind].push(change.value)
  for (const { target, next } of staged) {
    target.zone = next.zone
    target.damage = next.damage
    target.defeated = next.defeated
    target.conditions = next.conditions
  }
  if (parent) delete parent.waitingFor
  frame.event.resolved = Object.fromEntries(
    staged.map(({ next, results }) => [next.id, results.map((r) => r.success)])
  )
  return { delayed, results: staged.map(({ next, results }) => ({ id: next.id, results })) }
}

// SRD 33, Trigger Events and [On Health]/[On Stamina]. Universals can
// receive Support or Opposition. Their outcomes are specific to the roll.
export function universalFrame(
  id: string,
  name: 'Health' | 'Stamina',
  roll: { degrees: number; critical: boolean }
): Pending {
  const tags = ['Universal', name]
  return {
    skill: JSON.stringify([id, name]),
    used: [],
    innateEdges: [],
    critical: roll.critical,
    event: { kind: 'Other', tags, effects: [], source: id, targets: [id], initial: roll.degrees },
    use: { source: id, tags, penalty: 0, parts: [{ id, effects: [] }] },
    adjustments: new Map([[id, { opposition: [], support: [] }]]),
  }
}

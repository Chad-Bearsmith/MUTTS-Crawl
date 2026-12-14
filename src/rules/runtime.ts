// SRD 33 Skill Rules, Independent Skills, Banes & Boons, R10–12, R15.
// The encounter supplies its turn, explicit player choices and one seeded die.
// Preview and invalid decisions never change the event or a payer's resources.
import { resolveRoll } from '../dice.ts'
import {
  active,
  advance,
  nameOf,
  priorities,
  reduce,
  rollEffects,
  startPulses,
  type Pulse,
} from './conditions.ts'
import { concrete } from './bindings.ts'
import type { Purchase } from './construction.ts'
import {
  blockedByDamage,
  costOfUse,
  declaration,
  payUse,
  type Recipient,
  type Uses,
} from './declaration.ts'
import { conditionFromTag, resolveEffect } from './effects.ts'
import { declareUse, rolledUse, resolveUse, releaseCondition } from './resolution.ts'
import {
  activated,
  availableTo,
  beginningOfTurn,
  delay,
  deploymentUse,
  due,
  endOfScene,
  independentPlacement,
  payers,
  restoration,
  type Delayed,
} from './timing.ts'
import { lookup, type Binding } from './library.ts'
import { flawActive, increase, type Notice } from './flaws.ts'
import { react } from './events.ts'

type Frame = ReturnType<typeof rolledUse>
type Choice = Parameters<typeof declareUse>[3]
type Tracker = Uses & { deployment?: boolean }
type Instance = { purchase: Purchase; uses: Tracker; inherited: boolean }
export type Unit = Recipient & {
  ap: number
  mode: number
  marks: string[]
  catalog: Instance[]
  body?: Purchase
  owner?: string
  removed?: boolean
  recoveryLocked?: boolean
  grantTurn?: number
  complied?: boolean
}
export function unit(
  base: Recipient,
  ap: number,
  own: Purchase[],
  parent?: { id: string; body: Purchase; skills: Purchase[] }
): Unit {
  if (parent && parent.body.fn !== 'Independent') throw Error('Invalid Independent')
  const catalog: Instance[] = []
  function add(p: Purchase, inherited: boolean) {
    if (p.fn === 'Flaw') {
      if (
        inherited
          ? !p.labels.some((t) => t === 'Inherited' || t === 'Inherited Only')
          : p.labels.includes('Inherited Only')
      )
        return
    } else if (!availableTo(p.labels, inherited)) return
    if (catalog.some((i) => i.purchase.name === p.name)) throw Error('Duplicate Skill')
    catalog.push({ purchase: p, inherited, uses: { count: 0, permanent: 0, free: 0 } })
  }
  for (const p of own) add(p, false)
  for (const p of parent?.skills ?? []) add(p, true)
  const actor: Unit = {
    ...structuredClone(base),
    ap,
    catalog,
    marks: [],
    mode: 0,
    owner: parent?.id,
    body: parent?.body,
  }
  for (const { purchase: p } of catalog) {
    if (p.fn !== 'Passive' && p.fn !== 'Flaw') continue
    for (const b of p.bindings) {
      if (!['Bane', 'Boon'].includes(lookup(b.id).category)) continue
      const { condition, cumulative } = conditionFromTag(concrete(b), actor.id)
      actor.conditions.push({
        ...condition,
        origin: p.name,
        static: p.magnitude,
        magnitude: p.magnitude!,
        permanent: p.labels.includes('Permanent'),
        stackable: cumulative || p.labels.includes('Stackable'),
        noReset: p.labels.includes('No Reset'),
        off: p.labels.includes('Activated'),
      })
    }
  }
  refresh(actor)
  return actor
}
function instance(u: Unit, name: string) {
  const found = u.catalog.find((i) => i.purchase.name === name)
  if (!found) throw Error('Unknown Skill ' + name)
  return found
}
function enabled(list: Binding[], u: Unit) {
  return list.every(
    (b) =>
      !blockedByDamage(lookup(b.id).label, u.damage, u.threshold, u.defeated, b.n) &&
      (b.id !== 'restriction.if-x' || active(u.conditions).some((c) => nameOf(c) === b.x))
  )
}
export function refresh(u: Unit, events: Notice[] = []) {
  const staticEffects = u.conditions.filter((c) => c.origin)
  for (const c of staticEffects) {
    const { purchase: p } = instance(u, c.origin!)
    if (p.fn === 'Flaw' && !c.inactive)
      for (const e of events) c.magnitude += increase(p.bindings.map(concrete), e)
  }
  const states = staticEffects.map((c) => {
    const { purchase: p, inherited } = instance(u, c.origin!)
    const list = p.bindings.map(concrete)
    return (
      c.off ||
      (p.fn === 'Flaw'
        ? !flawActive(list, u, inherited)
        : !enabled(list, u) ||
          active(u.conditions).some((d) => d.label === 'Disable X' && d.x === p.name))
    )
  })
  staticEffects.forEach((c, i) => {
    c.inactive = !!states[i]
  })
  for (const c of staticEffects)
    if (c.label === 'Erase X' && !c.inactive && c.magnitude > 0) {
      reduce(u.conditions, 'Boon', c.x!, c.magnitude)
      c.magnitude = 0
    }
  const health =
    u.body ??
    u.catalog.find((i) => i.purchase.fn === 'Universal' && i.purchase.name === 'Health')?.purchase
  if (health?.total) {
    u.threshold =
      Math.max(0, health.total + rollEffects(u.conditions, ['Health', 'Universal'], false).delta) * 3
    u.damage = Math.min(u.damage, u.threshold)
    if (u.damage === u.threshold) u.defeated = true
  }
  if (u.defeated) u.ap = 0
}
function restrict(u: Unit, b: Binding[], uses: Tracker, round: number) {
  if (!enabled(b, u)) throw Error('Ineligible activation')
  const cost = costOfUse(
    b,
    uses,
    round,
    u,
    u.ap + Number(!b.some((t) => t.id === 'restriction.exhausting-n'))
  )
  if (!b.some((t) => t.id === 'restriction.exhausting-n')) cost.required = 0
  u.ap -= payUse(cost, uses, u)
}
export function activate(
  u: Unit,
  name: string,
  boons: string[],
  enable: boolean,
  round: number,
  deployment = false
) {
  const { purchase: p, uses } = instance(u, name)
  const selected = u.conditions.filter((c) => c.origin === name && boons.includes(nameOf(c)))
  if (
    !selected.length ||
    selected.length !== boons.length ||
    (!deployment && selected.some((c) => !!c.off !== enable))
  )
    throw Error('Invalid activation')
  const bindings = p.bindings.map(concrete)
  activated(bindings, selected, enable, deployment)
  if (enable) {
    const restrictions = bindings
      .filter((b) => b.id === 'restriction.x-activation')
      .map((b) => b.x as Binding)
    if (restrictions.length) restrict(u, restrictions, uses, round)
  }
  for (const c of selected) c.off = !enable
  refresh(u)
}
export function deploy(
  owner: Unit,
  u: Unit,
  zone: number | undefined,
  round: number,
  turn: number,
  initial = false
) {
  const body = u.body
  if (!body || owner.id !== u.owner || (!initial && !body.labels.includes('Summon')))
    throw Error('Invalid deployment')
  if (zone === undefined) {
    if (!body.labels.includes('Summon') || (!initial && u.removed)) throw Error('Cannot withdraw')
    u.removed = true
    return
  }
  if (u.recoveryLocked && !body.labels.includes('Revive')) throw Error('Removed from combat')
  if (!initial && !u.removed) throw Error('Already deployed')
  const labels = body.bindings.map((b) => lookup(b.id).label)
  independentPlacement(labels, owner.zone, zone, initial)
  const restrictions = body.bindings
    .filter((b) => b.id === 'independent.x-summon')
    .map((b) => concrete(b).x as Binding)
  if (restrictions.length) restrict(owner, restrictions, instance(owner, body.name).uses, round)
  delete u.recoveryLocked
  u.removed = false
  u.zone = zone
  restoration(labels, u, 'deployment')
  if (!initial) {
    grant(u, turn)
    refresh(owner, [{ type: 'summon', labels: [body.name] }])
  }
  for (const c of u.conditions)
    if (c.origin && instance(u, c.origin).purchase.labels.includes('Activated')) c.off = true
  refresh(u)
}
function grant(u: Unit, turn: number) {
  if (u.body && !u.defeated && !u.removed && u.grantTurn !== turn) {
    u.grantTurn = turn
    u.ap = u.body.bindings.find((b) => b.id === 'independent.autonomous-n')?.n ?? 0
  }
}
function pulse(u: Unit, p: Pulse) {
  return resolveEffect(
    u,
    p.effect === 'Damage' ? { kind: 'Damage', label: p.x! } : { kind: 'Recover' },
    { initial: p.degrees, critical: false, opposition: [], support: [], own: true, tags: [] }
  )
}
export function beginTurn(u: Unit, turn: number) {
  if (u.removed) return
  u.complied = false
  for (const { uses } of u.catalog) beginningOfTurn(uses)
  grant(u, turn)
  applyPulses(u, startPulses(u.conditions))
  refresh(u)
}
export function finishScene(u: Unit) {
  for (const { uses } of u.catalog) {
    endOfScene(uses)
    delete uses.deployment
  }
  if (u.body) restoration(u.body.labels, u, 'sceneEnd')
  const lost = new Set(
    u.catalog
      .filter(
        ({ purchase: p }) =>
          p.labels.includes('No Reset') &&
          !u.conditions.some((c) => c.origin === p.name && c.magnitude > 0)
      )
      .map((i) => i.purchase.name)
  )
  u.catalog = u.catalog.filter((i) => !lost.has(i.purchase.name))
  u.conditions = u.conditions.filter(
    (c) => c.static !== undefined && !c.environment && (!c.origin || !lost.has(c.origin))
  )
  for (const c of u.conditions) if (!c.noReset) c.magnitude = c.static!
  if (u.recoveryLocked) {
    delete u.recoveryLocked
    u.removed = false
  }
  delete u.grantTurn
  refresh(u)
}
type Command = Choice & {
  round: number
  turn: number
  active: string
  free?: boolean
  deployment?: boolean
  ownAP?: number
  lose?: 'own' | 'owner'
  critical?: 'double' | 'free' | 'flair' | 'narrative'
  controller?: string
  forced?: boolean
  comply?: string
  delayUntil?: Delayed<unknown>['due']
}
function prepare(field: Unit[], u: Unit, name: string, cmd: Command, parent?: Frame) {
  const { purchase: p, uses } = instance(u, name)
  if (p.fn !== 'Action' && p.fn !== 'Reaction') throw Error('Expected Action or Reaction')
  const { applied } = declaration(p.bindings, cmd.omit, p.uncredited)
  const list = applied.map(concrete)
  const labels = list.map((b) => lookup(b.id).label)
  const has = (s: string) => labels.includes(s)
  if (
    !field.includes(u) ||
    u.removed ||
    !p.total ||
    (u.defeated && !(has('Automatic') && has('Innate')))
  )
    throw Error('Cannot act')
  if (cmd.deployment && parent) throw Error('Invalid Deployment use')
  if (!parent && !cmd.deployment && cmd.active !== (u.owner ?? u.id)) throw Error('Not your turn')
  const present = field.filter((t) => !t.removed).map((t) => ({ ...t, allied: t.allied === u.allied }))
  const use = declareUse(p.bindings, u, present, cmd, parent?.event, p.uncredited)
  const ids = use.parts.map((a) => a.id)
  if (
    cmd.deployment &&
    !deploymentUse(
      list,
      present.filter((t) => ids.includes(t.id)),
      u.id,
      !!uses.deployment
    )
  )
    throw Error('Invalid Deployment use')
  const key = JSON.stringify([u.id, name])
  if (parent) {
    if (parent.waitingFor) throw Error('Pending Reaction')
    react({ ...parent, used: [...parent.used] }, key, parent.event, has('Innate'))
  }
  if (
    u.owner &&
    field.find((a) => a.id === u.owner)?.defeated &&
    !u.body?.bindings.some((b) => b.id === 'independent.autonomous-n') &&
    !(has('Innate') && has('Automatic'))
  )
    throw Error('Owner Defeated')
  const owner =
    u.body && !u.body.labels.includes('Self-Directed')
      ? field.find((a) => a.id === u.owner && !a.defeated)
      : undefined
  const cost = costOfUse(
    list,
    uses,
    cmd.round,
    u,
    u.ap + (owner?.ap ?? 0) + Number(!!cmd.deployment),
    cmd.free
  )
  if (cmd.deployment) cost.required = 0
  const splits = payers(cost.required, u.ap, owner?.ap ?? 0, !owner)
  const split =
    cmd.ownAP === undefined && splits.length === 1 ? splits[0] : splits.find((s) => s.own === cmd.ownAP)
  if (!split) throw Error('Choose AP split')
  const controllers = priorities(u.conditions, 'Controlled by X')
  if (
    controllers.length &&
    (!has('Automatic') || cost.required) &&
    !controllers.includes(cmd.controller ?? '')
  )
    throw Error('Controller permission required')
  const demands = priorities(u.conditions, 'Compel X')
  if (
    !parent &&
    !u.complied &&
    demands.length &&
    (!cost.required || !demands.includes(cmd.comply ?? ''))
  )
    throw Error('Compulsion decision required')
  const ownerControllers = owner ? priorities(owner.conditions, 'Controlled by X') : []
  if (split.parent && ownerControllers.length && !ownerControllers.includes(cmd.controller ?? ''))
    throw Error('Owner permission required')
  const removed = cmd.remove?.[u.id]?.find((c) => c.kind === 'Bane')?.name
  const mods = rollEffects(
    u.conditions,
    [name, ...use.tags],
    ids.some((id) => id !== u.id),
    false,
    removed
  )
  if (mods.disabled) throw Error('Disabled Skill')
  const up = has('Lucky') || mods.fortune.length || u.mode === 1
  const down = has('Unlucky') || mods.misfortune.length || u.mode === -1
  const mode = !!up === !!down ? 'ordinary' : up ? 'advantage' : 'disadvantage'
  const n = list.find((b) => b.id === 'restriction.delayed-n')?.n
  if (cmd.delayUntil && !has('Delay')) throw Error('Missing Delay')
  const when = n ? { type: 'turnStart' as const, owner: u.id, number: cmd.turn + n } : cmd.delayUntil
  if (when && cmd.interpose) throw Error('Cannot redirect before delayed resolution')
  return {
    use,
    key,
    cost,
    uses,
    owner,
    split,
    mods,
    mode,
    total: p.total + mods.delta - use.penalty,
    when,
  }
}
export function useSkill(
  field: Unit[],
  u: Unit,
  name: string,
  cmd: Command,
  die: number,
  parent?: Frame
) {
  if (!Number.isInteger(die) || die < 1 || die > 100) throw Error('Invalid die')
  const { use, key, cost, uses, owner, split, mods, mode, total, when } = prepare(
    field,
    u,
    name,
    cmd,
    parent
  )
  const roll = resolveRoll(die, total, mode)
  if (
    roll.critical &&
    roll.degrees >= 0 &&
    !['free', 'flair', 'narrative', 'double'].includes(cmd.critical ?? '')
  )
    throw Error('Choose Critical Success')
  if (roll.critical && roll.degrees >= 0 && cmd.critical === 'double') roll.degrees *= 2
  const lost = roll.critical && roll.degrees < 0
  const own = u.ap - split.own,
    shared = (owner?.ap ?? 0) - split.parent
  if (lost && own && shared && !cmd.lose) throw Error('Choose AP loss')
  const waived = roll.critical && roll.degrees >= 0 && cmd.critical === 'free'
  const frame = when ? undefined : rolledUse(use, key, roll, parent)
  const scheduled = when
    ? delay(
        u.id,
        { use, key, roll, parent: parent?.event },
        when,
        use.parts.map((t) => t.id)
      )
    : undefined
  if (scheduled && parent) react(parent, key, parent.event, use.tags.includes('Innate'))
  for (const c of mode === 'ordinary' ? [] : mode === 'advantage' ? mods.fortune : mods.misfortune)
    reduce(u.conditions, c.kind, nameOf(c), 1, 'self')
  u.mode = roll.critical && roll.degrees >= 0 && cmd.critical === 'flair' ? 1 : 0
  if (roll.critical && !u.marks.includes(name) && !use.tags.includes('No Improvement'))
    u.marks.push(name)
  payUse(cost, uses, u, waived)
  if (cmd.deployment) uses.deployment = true
  if (!waived) {
    u.ap = own
    if (owner) owner.ap = shared
  }
  if (lost) {
    if (own && (!shared || cmd.lose === 'own')) u.ap--
    else if (shared && owner) owner.ap--
    else u.mode = -1
  }
  if (
    cmd.comply &&
    cost.required &&
    !waived &&
    priorities(u.conditions, 'Compel X').includes(cmd.comply)
  ) {
    advance(u.conditions, 'comply')
    u.complied = true
  }
  if (
    cmd.forced &&
    cmd.controller &&
    priorities(u.conditions, 'Controlled by X').includes(cmd.controller)
  )
    advance(u.conditions, 'forced')
  refresh(u, [{ type: 'use', labels: [name, ...use.tags] }])
  return { roll, frame, scheduled, total, mode }
}

// Enumerate mandatory Reactions before presenting optional ones. If more
// than one payer split exists, retain the decision for the acting entity.
export function automatic(
  field: Unit[],
  parent: Frame,
  time: Pick<Command, 'round' | 'turn' | 'active'>
) {
  const options: { actor: string; name: string; commands: Command[] }[] = []
  for (const u of field)
    for (const { purchase: p } of u.catalog) {
      if (!p.labels.includes('Automatic')) continue
      const commands: Command[] = []
      const owner = u.body ? field.find((a) => a.id === u.owner) : undefined
      const n = p.bindings.find((b) => b.id === 'restriction.exhausting-n')?.n ?? 1
      for (const free of [true, false]) {
        for (const split of payers(
          free ? 0 : n,
          u.ap,
          owner?.ap ?? 0,
          !!u.body?.labels.includes('Self-Directed')
        )) {
          const cmd = { ...time, targets: [], free, ownAP: split.own }
          try {
            prepare(field, u, p.name, cmd, parent)
            commands.push(cmd)
          } catch (e) {
            if (!(e instanceof Error)) throw e
          }
        }
      }
      if (commands.length) options.push({ actor: u.id, name: p.name, commands })
    }
  return options
}
type Scheduled = NonNullable<ReturnType<typeof useSkill>['scheduled']>
type At = Parameters<typeof due>[1]
export function release(queue: Scheduled[], item: Scheduled, at: At) {
  if (!queue.includes(item) || !due(item, at)) throw Error('Skill is not due')
  const { use, key, roll, parent } = item.rolled
  const frame = rolledUse(use, key, roll, undefined, !!parent)
  queue.splice(queue.indexOf(item), 1)
  return frame
}
function applyPulses(u: Unit, pulses: Pulse[]) {
  for (const p of pulses) {
    const result = pulse(u, p)
    if (p.effect === 'Damage')
      refresh(u, [{ type: 'receive', kind: 'Damage', success: result.success, labels: [p.x!] }])
  }
}
type Deferred = ReturnType<typeof resolveUse>['delayed'][number]
export function releaseBaneOrBoon(queue: Deferred[], item: Deferred, at: At, u: Unit) {
  if (!queue.includes(item) || !due(item, at) || u.removed) throw Error('Condition is not due')
  const pulses = releaseCondition(item, u)
  queue.splice(queue.indexOf(item), 1)
  const c = item.rolled.condition
  refresh(u, [{ type: 'receive', kind: c.kind, success: true, labels: [nameOf(c)] }])
  applyPulses(u, pulses)
}
export function finish(
  field: Unit[],
  frame: Frame,
  choices: Parameters<typeof resolveUse>[2] = {},
  parent?: Frame
) {
  const source = field.find((u) => u.id === frame.event.source)
  if (!source) throw Error('Missing source')
  const locked = field.filter((u) => !u.removed)
  for (const { id } of frame.use.parts) {
    const u = locked.find((t) => t.id === id)
    if (
      u?.body?.labels.some((t) => t === 'Anchored' || t === 'Stationary') &&
      choices.destinations?.[id] !== undefined &&
      choices.destinations[id] !== u.zone
    )
      throw Error('Cannot move')
  }
  const resolved = resolveUse(frame, locked, choices, parent)
  for (const { id, results } of resolved.results) {
    const u = locked.find((t) => t.id === id)!
    const { effects } = frame.use.parts.find((t) => t.id === id)!
    const events: Notice[] = []
    for (const [index, result] of results.entries()) {
      const { effect, wait } = effects[choices.order?.[id]?.[index] ?? index]
      if (!wait && (effect.kind === 'Damage' || 'condition' in effect)) {
        const label = effect.kind === 'Damage' ? effect.label : nameOf(effect.condition)
        events.push({ type: 'receive', kind: effect.kind, success: result.success, labels: [label] })
      }
    }
    refresh(u, events)
    for (const result of results)
      if ('pulses' in result && Array.isArray(result.pulses)) applyPulses(u, result.pulses)
    for (const child of locked)
      if (child.owner === u.id && child.body?.labels.includes('Anchored')) child.zone = u.zone
    if (u.defeated) for (const a of locked) advance(a.conditions, 'controllerTurnOrDefeat', id)
  }
  const outcomes = new Set(resolved.results.flatMap((t) => t.results.map((r) => r.success)))
  refresh(
    source,
    [...outcomes].map((success) => ({
      type: 'resolve',
      success,
      labels: [JSON.parse(frame.skill)[1], ...frame.use.tags],
    }))
  )
  return resolved
}

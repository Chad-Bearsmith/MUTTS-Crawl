// SRD Trigger Events, Delay, R11–12. Reserve an event's mandatory work
// before opening its optional window. Nested events have their own ledger.
import { random } from '../random.ts'
import {
  unit,
  refresh,
  automatic,
  finish,
  release,
  releaseBaneOrBoon,
  useSkill,
  prepare,
  grant,
  type Unit,
} from './runtime.ts'
import {
  spendPoint,
  payMovement,
  completeMovement,
  finishUniversal,
  startUniversal,
  startTurn,
  endTurn,
} from './rounds.ts'
import { movementFrame, pulseFrame, type TargetChoice } from './resolution.ts'
import { due } from './timing.ts'
import { occupy, type Environment } from './effects.ts'
import { advance, priorities, type Pulse } from './conditions.ts'

type Command = Parameters<typeof useSkill>[3]
type Frame = Parameters<typeof finish>[1]
type Scheduled = Parameters<typeof release>[0]
type Conditions = Parameters<typeof releaseBaneOrBoon>[0]
type At = Parameters<typeof release>[2]
type Time = Pick<Command, 'round' | 'turn' | 'active'>
type Item = Scheduled[number] | Conditions[number]
type Job = { depth: number } & (
  { kind: 'pulse'; target: string; pulse: Pulse } | { kind: 'delay'; item: Item; at: At }
)
export type Encounter = {
  // Only while reconstructing previously recorded choices. Never a command input.
  pre41?: true
  legacyEconomy?: true
  field: Unit[]
  time: Time
  rng: number
  stack: Frame[]
  skills: Scheduled
  conditions: Conditions
  suspended: { item: Conditions[number]; at: At }[]
  jobs: Job[]
  turns: Map<string, number>
  lastRound: Map<string, number>
  environments: Record<string, Environment>
  recovery: Set<string>
  stamina: boolean
  ended: boolean
}
export function encounter(
  field: Unit[],
  time: Time,
  seed: number,
  environments: Record<string, Environment> = {}
): Encounter {
  const excluded = (label: string) => ['Fatigue', 'Reduce Fatigue', 'Amplify Fatigue'].includes(label)
  if (
    field.some((u) => u.conditions.some((c) => excluded(c.label))) ||
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff ||
    field.some((u) => !u.id) ||
    new Set(field.map((u) => u.id)).size !== field.length ||
    !field.some((u) => u.id === time.active && !u.owner)
  )
    throw Error('Invalid encounter')
  // Initially inside a turn. Other counters are relative to this checkpoint.
  for (const [id, env] of Object.entries(environments)) {
    if (
      !id ||
      field.some((u) => u.id === id) ||
      !env.zones.length ||
      env.zones.some((z) => !Number.isInteger(z) || z < 1 || z > 5) ||
      env.effects.some((c) => excluded(c.label) || c.label.includes('Environmental'))
    )
      throw Error('Invalid Environmental Zone')
  }
  const state: Encounter = {
    field,
    environments,
    time: { ...time },
    rng: seed,
    stack: [],
    skills: [],
    conditions: [],
    suspended: [],
    jobs: [],
    turns: new Map([[time.active, time.turn]]),
    lastRound: new Map([[time.active, time.round]]),
    recovery: new Set(),
    stamina: true,
    ended: false,
  }
  syncEnvironment(state)
  return state
}
// Expose [Interactable] zones only to targeting. Each occupies all its
// listed zones with one ID and one shared set of Magnitudes.
export function targets(s: Encounter) {
  const field = s.field.slice()
  for (const [id, env] of Object.entries(s.environments)) {
    if (!env.interactable || !env.effects.length) continue
    const proxy = unit(
      {
        id,
        environmentalZones: env.zones,
        zone: env.zones[0],
        conditions: [],
        allied: false,
        damage: 0,
        threshold: 1,
        defeated: false,
      },
      0,
      []
    )
    proxy.conditions = env.effects
    field.push(proxy)
  }
  return field
}
export function syncEnvironment(s: Encounter) {
  const areas = Object.values(s.environments)
  if (!areas.length) return
  for (const u of s.field) {
    if (u.removed) continue
    u.conditions = occupy(u.conditions, u.zone, areas)
    refresh(u)
  }
}
function find(s: Encounter, id: string) {
  const u = s.field.find((a) => a.id === id)
  if (!u) throw Error('Unknown entity')
  return u
}
function turnOf(s: Encounter, id: string) {
  if (!id) return 0
  return s.turns.get(find(s, id).owner ?? id) ?? 0
}
function schedule(s: Encounter, at: At) {
  for (const item of [...s.skills, ...s.conditions]) {
    if (!due<unknown>(item, at) || s.jobs.some((job) => job.kind === 'delay' && job.item === item))
      continue
    if ('condition' in item.rolled && suspend(s, item as Conditions[number], at)) continue
    s.jobs.push({ kind: 'delay', item, at, depth: s.stack.length })
  }
}
// A previously resolved Skill already fixed this Magnitude. A withdrawn
// Summon suspends application only. Keep the original due signal so the
// duration cannot restart or charge the caster again.
function suspend(s: Encounter, item: Conditions[number], at: At) {
  const target = find(s, item.targets![0])
  if (!target.removed || !target.body?.labels.includes('Summon')) return false
  s.conditions.splice(s.conditions.indexOf(item), 1)
  s.suspended.push({ item, at })
  return true
}
export function onRedeploy(s: Encounter, u: Unit) {
  if (u.removed || !s.field.includes(u)) throw Error('Missing deployment')
  const ready = s.suspended.filter((q) => q.item.targets![0] === u.id)
  s.suspended = s.suspended.filter((q) => q.item.targets![0] !== u.id)
  for (const { item, at } of ready) {
    s.conditions.push(item)
    if (ready.length === 1) releaseBaneOrBoon(s.conditions, item, at, u, collect(s))
    else s.jobs.push({ kind: 'delay', item, at, depth: s.stack.length })
  }
  if (ready.length) afterEffects(s)
}
function push(s: Encounter, frame: Frame) {
  s.stack.push(frame)
  schedule(s, { type: 'event', event: frame.event })
}
function collect(s: Encounter) {
  return (u: Unit, pulses: Pulse[]) => {
    for (const pulse of pulses)
      s.jobs.push({ kind: 'pulse', pulse, target: u.id, depth: s.stack.length })
  }
}
function availableUniversals(s: Encounter) {
  const owner = find(s, s.time.active)
  const health = [...s.recovery].filter((id) => {
    const u = find(s, id)
    return u.defeated && !u.removed
  })
  const stamina =
    !s.stamina &&
    !owner.removed &&
    !owner.defeated &&
    owner.catalog.some((i) => i.purchase.fn === 'Universal' && i.purchase.name === 'Stamina')
  return { health, stamina }
}
// A lower-level checkpoint may count rounds relative to an ongoing turn.
// Only the full combat driver starts at turn zero.
function deployment(s: Encounter) {
  return s.time.round === 1 && s.time.turn === 0
}
// Crawl ruling. After turn-start events and Stamina, waste one AP on
// Compel before actions. Reactions retain their normal timing. Only the
// choice of two legal AP pools needs input, never a narrative instruction.
function compulsion(s: Encounter) {
  if (s.ended || s.stack.length || s.jobs.length || deployment(s)) return
  const { health, stamina } = availableUniversals(s)
  if (health.length || stamina) return
  const owner = find(s, s.time.active)
  for (const u of [owner, ...s.field.filter((t) => t.owner === owner.id)]) {
    if (u.removed || u.defeated || u.complied || !priorities(u.conditions, 'Compel X').length) continue
    const payers: string[] = []
    if (u.ap > 0) payers.push(u.id)
    if (
      u.owner &&
      !u.body?.labels.includes('Self-Directed') &&
      owner.ap > 0 &&
      !owner.removed &&
      !owner.defeated
    )
      payers.push(owner.id)
    if (payers.length) return { id: u.id, payers }
  }
}
export function payCompel(s: Encounter, id: string, payer: string) {
  const due = compulsion(s)
  if (!due || due.id !== id || !due.payers.includes(payer)) throw Error('Invalid Compel payment')
  const u = find(s, id)
  spendPoint(u, find(s, payer))
  u.complied = true
  advance(u.conditions, 'comply')
  refresh(u)
}
export function settleCompel(s: Encounter) {
  for (let due = compulsion(s); due?.payers.length === 1; due = compulsion(s))
    payCompel(s, due.id, due.payers[0])
}
export function windowFor(s: Encounter) {
  const current = s.stack.at(-1)
  const pending = s.jobs.filter((j) => j.depth === s.stack.length)
  const required = current && !deployment(s) ? automatic(targets(s), current, s.time, s.pre41) : []
  const phase = current ? (current.event.resolved ? 'after' : 'before') : 'idle'
  return { phase, required, pending, compel: compulsion(s), ...availableUniversals(s) }
}
function idle(s: Encounter) {
  if (s.stack.length || s.jobs.length) throw Error('Pending event')
  const { health, stamina } = availableUniversals(s)
  if (health.length || stamina) throw Error('Pending Universal')
  if (compulsion(s)) throw Error('Pending Compel payment')
}
export type Declaration = Omit<Command, keyof Time>
function inputs(s: Encounter, id: string, name: string, choice: Declaration) {
  if (deployment(s) ? !choice.deployment || s.stack.length : choice.deployment)
    throw Error('Outside Deployment window')
  const { required, pending } = windowFor(s)
  if (required.length && !required.some((r) => r.actor === id && r.name === name))
    throw Error('Automatic Reaction pending')
  if (!required.length && pending.length) throw Error('Scheduled event pending')
  if (!s.stack.length) {
    idle(s)
    if (s.ended && !choice.deployment) throw Error('Turn ended')
  }
  const when = choice.delayUntil
  if (when && 'number' in when) {
    if (when.type === 'roundStart' || when.type === 'roundEnd') {
      if (
        when.owner !== undefined ||
        when.number < s.time.round ||
        (when.type === 'roundStart' && when.number === s.time.round)
      )
        throw Error('Invalid round delay')
    } else {
      if (!when.owner) throw Error('Specify the turn owner')
      const entity = find(s, when.owner)
      const turn = turnOf(s, entity.id)
      if (
        when.number < turn ||
        (when.number === turn &&
          (when.type === 'turnStart' || s.ended || (entity.owner ?? entity.id) !== s.time.active))
      )
        throw Error('Invalid turn delay')
    }
  }
  return [targets(s), find(s, id), name, { ...choice, ...s.time, turn: turnOf(s, id) }] as const
}
// Same gates as declare, with no dice drawn and no event claimed.
export function preview(s: Encounter, id: string, name: string, choice: Declaration) {
  const { total, mode, cost, use } = prepare(...inputs(s, id, name, choice), s.stack.at(-1), s.pre41)
  return { total, mode, ap: cost.required, parts: use.parts }
}
export function declare(s: Encounter, id: string, name: string, choice: Declaration) {
  const next = { rng: s.rng }
  const result = useSkill(...inputs(s, id, name, choice), random(next, 100) + 1, s.stack.at(-1), s.pre41)
  s.rng = next.rng
  if (result.frame) push(s, result.frame)
  if (result.scheduled) s.skills.push(result.scheduled)
  return result.roll
}
export function universal(s: Encounter, id: string, name: 'Health' | 'Stamina') {
  if (s.stack.length) throw Error('Pending event')
  const next = { rng: s.rng }
  const u = find(s, id)
  const { health, stamina } = availableUniversals(s)
  if (name === 'Health' ? !health.includes(id) : !stamina || id !== s.time.active)
    throw Error('Universal not due')
  push(s, startUniversal(u, name, random(next, 100) + 1))
  if (name === 'Health') s.recovery.delete(id)
  else s.stamina = true
  s.rng = next.rng
}
function afterEffects(s: Encounter) {
  for (const u of s.field) {
    if (!u.defeated || u.removed) s.recovery.delete(u.id)
    if (u.owner === s.time.active && !s.ended && !deployment(s)) grant(u, s.time.turn)
  }
}
export function beginMovement(s: Encounter, id: string, to: number, payer = id) {
  idle(s)
  const actor = find(s, id)
  if (s.ended || (actor.owner ?? id) !== s.time.active) throw Error('Not your turn')
  payMovement(actor, to, find(s, payer))
  push(s, movementFrame(id, to))
}
export function pass(s: Encounter, choices: Parameters<typeof finish>[2] = {}) {
  const frame = s.stack.at(-1)
  if (!frame) throw Error('No event')
  const { required, pending } = windowFor(s)
  if (required.length) throw Error('Automatic Reaction pending')
  if (pending.length) throw Error('Scheduled event pending')
  if (frame.event.resolved) {
    s.stack.pop()
    settleCompel(s)
    return
  }
  if (frame.movement !== undefined) {
    const id = frame.event.targets[0]
    const u = find(s, id)
    const success = completeMovement(s.field, u, frame.movement)
    // Designer ruling: fully prevented movement satisfies [If Failure].
    frame.event.resolved = { [id]: [success] }
    refresh(u)
    syncEnvironment(s)
    afterEffects(s)
    return
  }
  if (frame.event.kind === 'Other' && frame.event.tags.includes('Universal')) {
    const result = finishUniversal(find(s, frame.event.source), frame)
    afterEffects(s)
    return result
  }
  const field = targets(s)
  const result = finish(
    field,
    frame,
    { ...choices, turn: turnOf(s, frame.event.source) },
    frame.detached || frame.event.kind !== 'Reaction' ? undefined : s.stack.at(-2),
    collect(s)
  )
  for (const t of field) if (t.environmentalZones) s.environments[t.id].effects = t.conditions
  syncEnvironment(s)
  s.conditions.push(...result.delayed)
  afterEffects(s)
  return result
}
// The caller chooses among simultaneous effects. Invalid selections leave
// the pending job and its original roll intact.
export function resolveNext(s: Encounter, job: Job, choice?: TargetChoice) {
  let outcome: 'noEffect' | undefined
  if (!s.jobs.includes(job) || job.depth !== s.stack.length) throw Error('Event is not due')
  if (job.kind === 'pulse') {
    if (choice) throw Error('Targets already locked')
    if (find(s, job.target).removed) outcome = 'noEffect'
    else push(s, pulseFrame(job.target, job.pulse))
  } else if ('condition' in job.item.rolled) {
    if (choice) throw Error('Targets already locked')
    const u = find(s, job.item.targets![0])
    if (u.removed) {
      if (!suspend(s, job.item as Conditions[number], job.at)) {
        s.conditions.splice(s.conditions.indexOf(job.item as Conditions[number]), 1)
        outcome = 'noEffect'
      }
    } else releaseBaneOrBoon(s.conditions, job.item as Conditions[number], job.at, u, collect(s))
    afterEffects(s)
  } else {
    const frame = release(s.skills, job.item as Scheduled[number], job.at, targets(s), choice)
    if (frame) push(s, frame)
    else outcome = 'noEffect'
  }
  s.jobs.splice(s.jobs.indexOf(job), 1)
  settleCompel(s)
  return outcome
}
export function resume(s: Encounter, at: At, item: Item, choice?: TargetChoice) {
  if (at.type === 'release') {
    idle(s)
    const u = find(s, item.owner)
    if (s.ended || u.defeated || u.removed || (u.owner ?? u.id) !== s.time.active)
      throw Error('Not your turn')
    if ('condition' in item.rolled) throw Error('Cannot release a condition early')
    const frame = release(s.skills, item as Scheduled[number], at, targets(s), choice)
    if (!frame) return 'noEffect' as const
    push(s, frame)
    return
  }
  const job = s.jobs.find(
    (j) => j.kind === 'delay' && j.item === item && j.at.type === at.type && due<unknown>(item, at)
  )
  if (!job) throw Error('Event is not due')
  return resolveNext(s, job, choice)
}
// Ruling on Delayed N after removal: count a granted Surprise or normal
// slot once per round, including the former position of a removed caster.
function signalTurn(s: Encounter, type: 'turnStart' | 'turnEnd') {
  for (const u of s.field)
    if ((u.owner ?? u.id) === s.time.active) schedule(s, { type, owner: u.id, number: s.time.turn })
}
export function closeTurn(s: Encounter) {
  idle(s)
  if (s.ended) throw Error('Turn ended')
  const owner = find(s, s.time.active)
  endTurn(s.field, owner)
  s.ended = true
  signalTurn(s, 'turnEnd')
}
export function roundBoundary(s: Encounter, type: 'roundStart' | 'roundEnd', number: number) {
  idle(s)
  if (!s.ended || !Number.isSafeInteger(number) || number < s.time.round)
    throw Error('Invalid round boundary')
  schedule(s, { type, number })
}
export function openTurn(s: Encounter, id: string, round: number) {
  idle(s)
  const owner = find(s, id)
  if (
    !s.ended ||
    owner.owner ||
    !Number.isSafeInteger(round) ||
    round < s.time.round ||
    s.lastRound.get(id) === round
  )
    throw Error('Invalid turn slot')
  const turn = turnOf(s, id) + 1
  s.turns.set(id, turn)
  s.lastRound.set(id, round)
  s.time = { round, turn, active: id }
  s.ended = false
  s.stamina = false
  s.recovery = new Set(startTurn(s.field, owner, turn, collect(s)).map((u) => u.id))
  signalTurn(s, 'turnStart')
  settleCompel(s)
}

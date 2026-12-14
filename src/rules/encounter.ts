// SRD Reaction Skills, Trigger Events, R11–12. Keep one ledger per event
// through both windows. Only commit the die after a legal declaration.
import { random } from '../random.ts'
import { automatic, finish, release, releaseBaneOrBoon, useSkill, type Unit } from './runtime.ts'
import { finishUniversal, startUniversal } from './rounds.ts'

type Command = Parameters<typeof useSkill>[3]
type Frame = Parameters<typeof finish>[1]
type Scheduled = Parameters<typeof release>[0]
type Conditions = Parameters<typeof releaseBaneOrBoon>[0]
type At = Parameters<typeof release>[2]
type Time = Pick<Command, 'round' | 'turn' | 'active'>
export type Encounter = {
  field: Unit[]
  time: Time
  rng: number
  stack: Frame[]
  skills: Scheduled
  conditions: Conditions
}
export function encounter(field: Unit[], time: Time, seed: number): Encounter {
  if (
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff ||
    new Set(field.map((u) => u.id)).size !== field.length
  )
    throw Error('Invalid encounter')
  return { field, time, rng: seed, stack: [], skills: [], conditions: [] }
}
function find(s: Encounter, id: string) {
  const u = s.field.find((a) => a.id === id)
  if (!u) throw Error('Unknown entity')
  return u
}
export function windowFor(s: Encounter) {
  const current = s.stack.at(-1)
  if (!current) return { phase: 'idle' as const, required: [] }
  const required = automatic(s.field, current, s.time)
  return { phase: current.event.resolved ? ('after' as const) : ('before' as const), required }
}
export function declare(s: Encounter, id: string, name: string, choice: Omit<Command, keyof Time>) {
  const { required } = windowFor(s)
  if (required.length && !required.some((r) => r.actor === id && r.name === name))
    throw Error('Automatic Reaction pending')
  const next = { rng: s.rng }
  const result = useSkill(
    s.field,
    find(s, id),
    name,
    { ...choice, ...s.time },
    random(next, 100) + 1,
    s.stack.at(-1)
  )
  s.rng = next.rng
  if (result.frame) s.stack.push(result.frame)
  if (result.scheduled) s.skills.push(result.scheduled)
  return result.roll
}
export function universal(s: Encounter, id: string, name: 'Health' | 'Stamina') {
  if (s.stack.length) throw Error('Pending event')
  const next = { rng: s.rng }
  const u = find(s, id)
  if ((u.owner ?? u.id) !== s.time.active) throw Error('Not your turn')
  s.stack.push(startUniversal(u, name, random(next, 100) + 1))
  s.rng = next.rng
}
export function pass(s: Encounter, choices: Parameters<typeof finish>[2] = {}) {
  const frame = s.stack.at(-1)
  if (!frame) throw Error('No event')
  if (windowFor(s).required.length) throw Error('Automatic Reaction pending')
  // Keep the resolved frame on top for post-resolution Reactions until
  // the caller passes that window too.
  if (frame.event.resolved) {
    s.stack.pop()
    return
  }
  if (frame.event.kind === 'Other') return finishUniversal(find(s, frame.event.source), frame)
  const result = finish(
    s.field,
    frame,
    { ...choices, turn: s.time.turn },
    frame.detached || frame.event.kind !== 'Reaction' ? undefined : s.stack.at(-2)
  )
  s.conditions.push(...result.delayed)
  return result
}
export function resume(s: Encounter, at: At, item: Scheduled[number] | Conditions[number]) {
  if ('condition' in item.rolled) {
    const u = find(s, item.targets![0])
    releaseBaneOrBoon(s.conditions, item as Conditions[number], at, u)
    return
  }
  if (at.type === 'release' && (find(s, item.owner).owner ?? item.owner) !== s.time.active)
    throw Error('Not your turn')
  if (windowFor(s).required.length) throw Error('Automatic Reaction pending')
  s.stack.push(release(s.skills, item as Scheduled[number], at))
}

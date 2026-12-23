// SRD 42, Skill Rules → Trigger Events, Reaction Skills and Order of Operations.
// One event can have several effects. All checks use the declaration, never display names.
export type EventEffect = { kind: string; label: string; removed?: { kind: string; name: string } }
export type Trigger = { label: string; x?: string }
export type Event = {
  kind: 'Action' | 'Reaction' | 'Other'
  tags: string[]
  effects: EventEffect[]
  source: string
  targets: string[]
  initial?: number
  resolved?: Record<string, (EventEffect & { success: boolean })[]>
}
export function triggers(trigger: string, e: Event, x?: string) {
  const has = (t: string) => e.tags.includes(t)
  const applies = (family: string) => e.effects.some((f) => f.kind === family)
  switch (trigger) {
    case 'On All':
      return true
    case 'On Action':
    case 'On Reaction':
    case 'On Other':
      return e.kind === trigger.slice(3)
    case 'On Attack':
      return has('Attack') || applies('Damage') || applies('Bane')
    case 'On Move':
      return has('Move') || applies('Move')
    case 'On Recover':
      return has('Recover') || applies('Recover')
    case 'On Damage':
    case 'On Bane':
    case 'On Boon':
      return applies(trigger.slice(3))
    case 'On X':
      return !!x && (has(x) || e.effects.some((f) => f.label === x))
    case 'On Remove X':
      return !!x && has('Remove ' + x)
    case 'On Defend':
    case 'On Oppose':
    case 'On Remove':
    case 'On Remove Bane':
    case 'On Remove Boon':
    case 'On Support':
    case 'On Stamina':
    case 'On Health':
      return has(trigger.slice(3))
    default:
      throw Error('Unknown Trigger')
  }
}
// SRD 42 [If Success] / [If Failure]. Event-wide triggers allow any result.
// An alternative trigger grants access only if it also matched this event.
function relevant(e: Event, f: EventEffect, { label, x }: Trigger) {
  if (!triggers(label, e, x)) return false
  switch (label) {
    case 'On All':
    case 'On Action':
    case 'On Reaction':
    case 'On Other':
      return true
    case 'On Attack':
      return f.kind === 'Damage' || f.kind === 'Bane'
    case 'On Remove Bane':
    case 'On Remove Boon':
      return f.removed?.kind === label.slice(10)
    case 'On Remove X':
      return f.removed?.name === x
    case 'On X':
      // Damage and condition Tags have their own results. A Unique or
      // Restriction Tag on the declaration describes the whole event.
      return f.label === x || !e.effects.some((effect) => effect.label === x)
    default:
      return f.kind === label.slice(3)
  }
}
function outcomesMatch(e: Event, tags: string[], target?: string, bound?: Trigger[]) {
  const yes = tags.includes('If Success'),
    no = tags.includes('If Failure')
  if (!yes && !no) return true
  if (!e.resolved) return false
  const tests = bound ?? tags.filter((t) => t.startsWith('On ')).map((label) => ({ label }))
  const results = target === undefined ? Object.values(e.resolved).flat() : (e.resolved[target] ?? [])
  const matches = (success: boolean) =>
    results.some((f) => f.success === success && (!tests.length || tests.some((t) => relevant(e, f, t))))
  return (!yes || matches(true)) && (!no || matches(false))
}
export function reactionWindow(e: Event, tags: string[], source: string, bound?: Trigger[]) {
  const has = (t: string) => tags.includes(t)
  const attack = triggers('On Attack', e)
  if (e.tags.includes('Unreactable') && !has('Defend') && !has('Oppose')) return false
  if (has('Defend') && (!attack || e.tags.includes('Undefendable'))) return false
  if (has('Oppose') && (attack || e.tags.includes('Unopposable'))) return false
  if (
    (has('If Targeted') && !e.targets.includes(source)) ||
    (has('If Not Targeted') && e.targets.includes(source))
  )
    return false
  if ((has('Reactive') && e.source === source) || (has('Self-Active') && e.source !== source))
    return false
  if (
    (has('If Initial Success') && !(e.initial !== undefined && e.initial >= 0)) ||
    (has('If Initial Failure') && !(e.initial !== undefined && e.initial < 0))
  )
    return false
  return outcomesMatch(e, tags, undefined, bound)
}
export function reactionTarget(
  e: Event,
  tags: string[],
  source: string,
  target: string,
  bound?: Trigger[]
) {
  if (!reactionWindow(e, tags, source, bound)) return false
  const has = (t: string) => tags.includes(t)
  // R12: the initiator can itself be a recipient of a mixed event.
  if (!has('Source Only') && e.targets.includes(target) && !outcomesMatch(e, tags, target, bound))
    return false
  if (
    (has('Recipient Only') && !e.targets.includes(target)) ||
    (has('Source Only') && target !== e.source)
  )
    return false
  if (has('Self Only') && target !== source) return false
  return (
    has('Dynamic') ||
    (has('Target Self') && source === target) ||
    e.source === target ||
    e.targets.includes(target)
  )
}
export function inRange(tags: string[], distance: number, self: boolean) {
  return (
    tags.includes('Any') ||
    (self && ['Self', 'Self Only', 'Target Self'].some((t) => tags.includes(t))) ||
    tags.includes(String(distance))
  )
}
// The final adjustment is specific to one target and one effect. A Critical
// Failure still fails even if the adjusted degrees reach zero.
export function degrees(
  initial: number,
  critical: boolean,
  opposition: number[],
  adjust: number,
  tags: readonly string[]
) {
  const base = tags.includes('Weak') && initial > 0 ? Math.ceil(initial / 2) : initial
  let final = base - opposition.reduce((sum, d) => sum + Math.max(0, d), 0) + adjust
  if (critical) final = initial < 0 ? Math.min(0, final) : Math.max(0, final)
  if (tags.includes('Minimal')) final = Math.min(1, final)
  return { final, success: final >= 0 && !(critical && initial < 0) }
}

// The caller supplies one frame per declaration, including multi-target Skills.
// Reusing the frame after resolution preserves the once-per-event ledger.
export type Frame = { event: Event; skill: string; used: string[]; innateEdges: string[] }
export function react(frame: Frame, skill: string, event: Event, innate: boolean): Frame {
  const edge = JSON.stringify([frame.skill, skill])
  if (
    frame.skill === skill ||
    frame.used.includes(skill) ||
    (innate && frame.innateEdges.includes(edge))
  )
    throw Error('Repeated Reaction')
  frame.used.push(skill)
  return { event, skill, used: [], innateEdges: innate ? [...frame.innateEdges, edge] : [] }
}
export function affected(e: Event, target: string) {
  if (target === e.source) return e.targets.slice()
  if (!e.targets.includes(target)) throw Error('Invalid Reaction target')
  return [target]
}
export function interpose(e: Event, target: string, interposer: string) {
  const replaced = affected(e, target)
  return { ...e, targets: [...new Set(e.targets.map((t) => (replaced.includes(t) ? interposer : t)))] }
}

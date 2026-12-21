// Presentation records are rebuilt from reportStep. Never roll the next die
// for a preview or infer effects by parsing the text of a log message.
import type { Combat, Input, reportStep } from '../rules/combat.ts'
import { active, adjustment, nameOf } from '../rules/conditions.ts'
import { outcome } from '../rules/effects.ts'
import { roman } from './generate.ts'

type Frame = Combat['state']['stack'][number]
type Step = ReturnType<typeof reportStep>
export type Change = {
  id: string
  kind: 'Damage' | 'AP' | 'Zone' | 'Bane' | 'Boon' | 'Defeated' | 'Recovered'
  name?: string
  before?: number
  after?: number
  threshold?: number
  inactive?: boolean
  activated?: boolean
}
export type EffectResult = {
  id: string
  kind: string
  label: string
  value: number
  success: boolean
  delayed?: number
  modifiers?: string[]
}
export type Entry = {
  source: string
  targets: string[]
  title: string
  round: number
  turn: string
  depth: number
  parent?: number
  pending?: boolean
  delayed?: boolean
  roll?: number
  initial?: number
  critical?: string
  changes: Change[]
  forecast: EffectResult[]
  results: EffectResult[]
  // Opposition is displayed with the action it modified.
  modifier?: boolean
  action?: boolean
}

function differences(prev: Combat, next: Combat) {
  const changes: Change[] = []
  for (const [id, source] of Object.entries(prev.state.environments)) {
    for (const e of source.effects) {
      const name = nameOf(e)
      const after = next.state.environments[id]?.effects.find(
        (t) => t.kind === e.kind && nameOf(t) === name
      )?.magnitude
      if (after !== e.magnitude) changes.push({ id, kind: e.kind, name, before: e.magnitude, after })
    }
  }
  for (const u of next.state.field) {
    const id = u.id,
      old = prev.state.field.find((t) => t.id === id)
    if (!old) continue
    if (old.zone !== u.zone) changes.push({ id, kind: 'Zone', before: old.zone, after: u.zone })
    if (old.ap !== u.ap) changes.push({ id, kind: 'AP', before: old.ap, after: u.ap })
    if (old.damage !== u.damage)
      changes.push({ id, kind: 'Damage', before: old.damage, after: u.damage, threshold: u.threshold })
    if (old.defeated !== u.defeated) changes.push({ id, kind: u.defeated ? 'Defeated' : 'Recovered' })
    const before = active(old.conditions),
      after = active(u.conditions)
    for (const x of [
      ...before,
      ...after.filter((t) => !before.some((o) => o.kind === t.kind && nameOf(o) === nameOf(t))),
    ]) {
      const name = nameOf(x),
        kind = x.kind
      const same = (t: typeof x) => t.kind === kind && nameOf(t) === name
      const a = before.find(same)?.magnitude,
        b = after.find(same)?.magnitude
      // A source reduction is recorded once, even when several occupants
      // lose a copy. Keep changes caused by entering or leaving the terrain.
      if (
        old.zone === u.zone &&
        changes.some(
          (t) =>
            prev.state.environments[t.id]?.zones.includes(u.zone) && t.kind === kind && t.name === name
        )
      )
        continue
      if (a !== b)
        changes.push({
          id,
          kind,
          name,
          before: a,
          after: b,
          inactive: b === undefined && u.conditions.some((t) => same(t) && t.magnitude > 0),
          activated: a === undefined && old.conditions.some((t) => same(t) && t.magnitude > 0),
        })
    }
  }
  return changes
}

export function frameName(frame: Frame) {
  const [id, name, kind] = JSON.parse(frame.skill)
  return !id ? (kind === 'Damage' ? 'Recurring' : 'Regenerate') : (name ?? 'Move')
}
function labels(frame: Frame, id: string, index: number) {
  const p = frame.use.parts.find((t) => t.id === id)!.effects[index]
  const e = p.effect
  return {
    id,
    kind: e.kind,
    label:
      e.kind === 'Damage'
        ? e.label + ' Damage'
        : 'condition' in e
          ? nameOf(e.condition)
          : e.kind === 'Remove'
            ? e.selected.name
            : e.kind,
    delayed: p.wait,
  }
}
// The same target snapshot and per-target adjustments as resolution.finish.
// No private enemy loadout or future decisions are exposed.
export function forecast(c: Combat, frame = c.state.stack.at(-1)): EffectResult[] {
  if (
    !frame ||
    frame.event.resolved ||
    frame.event.initial === undefined ||
    frame.event.tags.includes('Universal')
  )
    return []
  const initial = frame.event.initial
  return frame.use.parts.flatMap(({ id, effects }) => {
    const u = c.state.environments[id] ? { conditions: [] } : c.state.field.find((t) => t.id === id)
    const adjustments = frame.adjustments.get(id)
    if (!u || !adjustments) return []
    return effects.map(({ effect }, i) => {
      const r = outcome(
        u.conditions,
        {
          initial,
          critical: frame.critical,
          own: frame.event.kind === 'Other' || id === frame.event.source,
          tags: frame.use.tags,
          ...adjustments,
        },
        effect
      )
      const modifiers =
        effect.kind === 'Damage'
          ? active(u.conditions).flatMap((x) => {
              const value = adjustment(
                [x],
                'Damage',
                effect.label,
                frame.event.kind === 'Other' || id === frame.event.source,
                frame.use.tags.includes('Unreducable')
              )
              return value ? [x.kind + ' · [' + nameOf(x) + '] ' + x.magnitude] : []
            })
          : undefined
      return { ...labels(frame, id, i), value: r.final, success: r.success, modifiers }
    })
  })
}
export function freshEntry(c: Combat, source: string, title: string): Entry {
  return {
    source,
    targets: [],
    title,
    round: c.state.time.round,
    turn: c.state.time.active,
    depth: c.state.stack.length,
    changes: [],
    forecast: [],
    results: [],
  }
}
export function record(log: Entry[], prev: Combat, cmd: Input, { next, result }: Step) {
  const stack = prev.state.stack,
    frame = stack.at(-1)
  const pushed = next.state.stack.length > stack.length ? next.state.stack.at(-1) : undefined
  const used = cmd.type === 'use' ? cmd : prev.critical?.use
  const source = pushed?.event.source ?? used?.id ?? ('id' in cmd ? cmd.id : prev.state.time.active)
  const purchase =
    used &&
    prev.state.field.find((u) => u.id === used.id)?.catalog.find((i) => i.purchase.name === used.name)
      ?.purchase
  const changes = differences(prev, next)
  if (cmd.type === 'pass' && frame && !frame.event.resolved) {
    const index = log.findLastIndex((e) => e.pending && e.depth === stack.length - 1)
    const orig = log[index] ?? freshEntry(prev, frame.event.source, frameName(frame))
    const entry: Entry = {
      ...orig,
      targets: frame.event.targets,
      pending: false,
      changes: [...orig.changes, ...changes],
      results: [],
    }
    if (result && typeof result === 'object' && 'results' in result) {
      for (const g of result.results) {
        for (const [i, out] of g.results.entries()) {
          const k = cmd.choices?.order?.[g.id]?.[i] ?? i
          entry.results.push({ ...labels(frame, g.id, k), success: out.success, value: out.final })
        }
      }
    } else if (result && typeof result === 'object' && 'success' in result) {
      entry.results.push({
        id: entry.source,
        kind: 'Universal',
        label: entry.title,
        value: result.final,
        success: result.success,
      })
    }
    if (frame.movement !== undefined && !changes.some((t) => t.kind === 'Zone'))
      entry.title = 'Move prevented'
    if (index >= 0) log[index] = entry
    else log.push(entry)
    return entry
  }
  if (next.critical) return
  let title = used ? (purchase?.displayName ?? used.name) : pushed ? frameName(pushed) : ''
  if (!title)
    switch (cmd.type) {
      case 'deploy':
        title = 'Deployment'
        break
      case 'activate':
        title = cmd.name + (cmd.enable ? ' activated' : ' deactivated')
        break
      case 'transfer':
        title = cmd.name + ' transferred'
        break
      case 'summon':
        title = cmd.zone ? 'Summoned' : 'Withdrawn'
        break
      case 'end':
        if (prev.stage === 'turn') title = 'Turn ended'
        break
      case 'task':
        title = cmd.name
        break
      case 'accept':
        title = prev.offer?.name ?? 'Survived'
        break
      case 'confirm':
        title = 'Death confirmed'
        break
      case 'resolve':
        title = 'Delayed effect'
        break
      case 'reduceDisable':
        title = 'Reduce Disable'
        break
      case 'compel':
        title = 'Compel'
        break
    }
  if (!title && !changes.length) return
  const entry = freshEntry(prev, source, title || 'Status')
  entry.changes = changes
  entry.targets = pushed?.event.targets ?? used?.choice.targets ?? []
  entry.pending = !!pushed
  entry.initial = pushed?.event.initial
  entry.forecast = pushed ? forecast(next, pushed) : []
  if (pushed) {
    const parent = log.findLastIndex((e) => e.pending && e.depth === stack.length - 1)
    entry.modifier =
      parent >= 0 &&
      pushed.event.effects.length > 0 &&
      pushed.event.effects.every((e) => ['Defend', 'Support', 'Oppose'].includes(e.kind))
    if (parent >= 0) entry.parent = parent
    entry.action =
      !entry.modifier &&
      (!pushed.event.tags.includes('Universal') || pushed.event.tags.includes('Health')) &&
      (pushed.movement === undefined ||
        (prev.stage === 'turn' && !prev.state.field.find((u) => u.id === source)?.allied))
  } else if (used || cmd.type === 'resolve') {
    entry.delayed = !!used
    entry.action = true
  }
  if (used) {
    const roll = result && typeof result === 'object' && 'degrees' in result ? result : undefined
    entry.roll = roll?.used
    entry.initial ??= roll?.degrees
    if (cmd.type === 'critical')
      entry.critical = {
        double: 'Double Degrees',
        free: 'Spend No AP',
        flair: 'Advantage',
        own: 'Lose Own AP',
        owner: 'Lose Owner AP',
      }[cmd.effect]
  }
  log.push(entry)
  return entry
}

export function changeValue(c: Change) {
  const asZone = (n?: number) => (n ? roman[n] : 'Off field')
  if (c.kind === 'Zone') return c.before ? asZone(c.before) + ' → ' + asZone(c.after) : asZone(c.after)
  if (c.kind === 'Damage') return c.before + ' → ' + c.after + ' / ' + c.threshold
  if (c.after === undefined) return String(c.before ?? '')
  return c.before === undefined ? String(c.after) : c.before + ' → ' + c.after
}

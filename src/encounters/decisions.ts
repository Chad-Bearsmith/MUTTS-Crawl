// SRD 33 Combat Rules, Reaction Skills, Skill Costs and Objectives.
// The interface and replay expose the same actions. Preview never consumes a roll.
import {
  deploymentZones,
  finished,
  previewUse,
  stepCombat,
  type Combat,
  type Input,
} from '../rules/combat.ts'
import { active, nameOf } from '../rules/conditions.ts'
import type { Purchase } from '../rules/construction.ts'
import { windowFor } from '../rules/encounter.ts'
import type { Unit } from '../rules/runtime.ts'
import { choose, decide } from '../rules/simulation.ts'
import { roman, zones } from './generate.ts'

type Use = Extract<Input, { type: 'use' }>
export type Option = {
  cmd: Input
  label: string
  skill?: Purchase
  target?: string
  preview?: ReturnType<typeof previewUse>
}
export type Decision = { title: string; options: Option[]; auto?: Input }
const automatic = (auto: Input): Decision => ({ auto, title: '', options: [] })
export const member = (c: Combat, id: string) => c.state.field.find((u) => u.id === id)!
const available = (u: Unit) => !u.removed && !u.defeated

// Non-roll decisions only. A rejected move/payment never changes the live state.
function legal(c: Combat, cmd: Input) {
  try {
    stepCombat(c, cmd)
    return true
  } catch (e) {
    if (!(e instanceof Error)) throw e
    return false
  }
}
function placements(c: Combat) {
  const parts = c.state.field.filter((u) => u.owner === 'player')
  const options: Option[] = []
  const allowed = deploymentZones(c)
  for (const zone of allowed) {
    let setups: Record<string, number | null>[] = [{}]
    for (const u of parts) {
      const tags = u.body!.labels
      const choices: (number | null)[] = tags.includes('Detached') ? [...allowed] : [zone]
      if (tags.includes('Summon')) choices.push(null)
      setups = setups.flatMap((s) => choices.map((z) => ({ ...s, [u.id]: z })))
    }
    for (const independents of setups) {
      const placements = parts
        .filter((u) => u.body!.labels.some((t) => ['Summon', 'Detached'].includes(t)))
        .map((u) => u.body!.name + ' ' + (roman[independents[u.id] ?? 0] || '—'))
      options.push({
        label: ['Deploy · ' + roman[zone], ...placements].join(' · '),
        cmd: { type: 'deploy', zone, independents },
      })
    }
  }
  return { title: 'Deployment', options }
}
function uses(c: Combat, u: Unit, reaction: boolean) {
  const options: Option[] = []
  for (const { purchase: p } of u.catalog) {
    if (p.fn !== (reaction ? 'Reaction' : 'Action')) continue
    const has = (tag: string) => p.labels.includes(tag)
    if (has('Automatic')) continue
    if (c.stage === 'deploymentSkills' && !has('Deployment')) continue
    const targets = has('Self Only') || has('Self') ? [u] : c.state.field.filter((t) => !t.removed)
    for (const target of targets) {
      const candidates: Use['choice'][] = []
      const base = { targets: [target.id] }
      if (has('Remove Bane')) {
        for (const b of active(target.conditions.filter((b) => !b.environment && !b.permanent)))
          if (b.kind === 'Bane')
            candidates.push({ ...base, remove: { [target.id]: [{ kind: b.kind, name: nameOf(b) }] } })
      } else candidates.push(base)
      if (has('Ignore')) {
        p.bindings.forEach((b, i) => {
          if (b.id.startsWith('restriction.')) candidates.push({ ...base, omit: [i] })
        })
      }
      if (has('Delay')) {
        candidates.push(
          { ...base, delayUntil: { type: 'roundEnd', number: c.state.time.round } },
          { ...base, delayUntil: { type: 'indefinite' } }
        )
      }
      for (const choice of candidates) {
        const free = has('Innate') ? [true] : has('1 Free') ? [true, false] : [false]
        for (const f of free)
          for (const ownAP of u.owner ? [1, 0] : [undefined]) {
            const cmd: Use = {
              type: 'use',
              id: u.id,
              name: p.name,
              choice: { ...choice, free: f, ownAP },
            }
            let preview
            try {
              preview = previewUse(c, cmd)
            } catch (e) {
              if (!(e instanceof Error)) throw e
              continue
            }
            const detail = choice.omit
              ? 'Ignore ' + p.labels[choice.omit[0]]
              : (choice.remove?.[target.id][0].name ??
                (choice.delayUntil?.type === 'indefinite'
                  ? 'Hold'
                  : choice.delayUntil
                    ? 'Round End'
                    : ''))
            options.push({
              cmd,
              label: [p.name, detail].filter(Boolean).join(' · '),
              skill: p,
              preview,
              target: target.id,
            })
          }
      }
    }
  }
  return options
}
function actions(c: Combat) {
  const options: Option[] = []
  const deployment = c.stage === 'deploymentSkills'
  for (const u of c.state.field.filter((u) => u.allied)) {
    const id = u.id
    if (!deployment && u.body?.labels.includes('Summon')) {
      const destinations = !u.removed
        ? [null]
        : u.body.labels.includes('Detached')
          ? zones
          : [member(c, 'player').zone]
      for (const zone of destinations) {
        const cmd: Input = { type: 'summon', id, zone }
        if (legal(c, cmd))
          options.push({
            cmd,
            label:
              zone === null
                ? 'Withdraw'
                : destinations.length > 1
                  ? 'Summon · ' + roman[zone]
                  : 'Summon',
          })
      }
    }
    if (!available(u)) continue
    options.push(...uses(c, u, false))
    if (deployment) continue
    for (const payer of u.owner ? [id, u.owner] : [id]) {
      if (!member(c, payer).ap) continue
      for (const zone of [u.zone - 1, u.zone + 1]) {
        const cmd: Input = { type: 'move', id, zone, payer }
        if (legal(c, cmd)) options.push({ cmd, label: 'Move · ' + roman[zone] })
      }
      for (const g of c.objectives)
        if (g.kind === 'task' && g.status === 'open' && g.zone === u.zone) {
          const cmd: Input = { type: 'task', name: g.name, id, payer }
          if (legal(c, cmd)) options.push({ cmd, label: g.name })
        }
    }
  }
  if (deployment && !options.length) return automatic({ type: 'end' })
  c.state.skills.forEach((s, index) => {
    const cmd: Input = { type: 'release', index }
    if (s.due.type === 'indefinite' && legal(c, cmd))
      options.push({ cmd, label: 'Release · ' + JSON.parse(s.rolled.key)[1] })
  })
  options.push({ label: deployment ? 'Finish Deployment' : 'End Turn', cmd: { type: 'end' } })
  return { title: deployment ? 'Deployment Skills' : 'Your Turn', options }
}

function enemyTurn(c: Combat, actor: Unit): Input {
  const targets = c.state.field.filter((t) => t.allied && available(t))
  // Prefer a finishing opportunity, then use distance and current defenses.
  const weight = (t: Unit) =>
    t.threshold - t.damage + 14 * Math.abs(actor.zone - t.zone) + (t.owner ? 45 : 0)
  targets.sort((a, b) => weight(a) - weight(b))
  const target = targets[0]
  if (!target || !actor.ap) return { type: 'end' }
  const selected = choose(c, actor, target, false)
  const watch = c.objectives.find((g) => g.kind === 'protect' && g.status === 'open')
  if (
    watch?.kind === 'protect' &&
    actor.id === 'enemy0' &&
    actor.zone !== watch.zone &&
    !active(actor.conditions).some((b) => b.label === 'Immobile')
  ) {
    const move: Input = {
      type: 'move',
      id: actor.id,
      zone: actor.zone + Math.sign(watch.zone - actor.zone),
    }
    if (legal(c, move)) return move
  }
  const gap = Math.abs(actor.zone - target.zone)
  if (
    gap > 1 &&
    actor.ap > 1 &&
    (!selected ||
      actor.catalog.some(
        ({ purchase: p }) =>
          p.name === selected.name &&
          p.labels.includes('Attack') &&
          p.labels.includes('Any') &&
          !p.bindings.some((b) => b.id.startsWith('bane.'))
      )) &&
    !active(actor.conditions).some((b) => b.label === 'Immobile')
  ) {
    const move: Input = {
      type: 'move',
      id: actor.id,
      zone: actor.zone + Math.sign(target.zone - actor.zone),
    }
    if (legal(c, move)) return move
  }
  if (selected) return selected
  for (const other of targets.slice(1)) {
    const next = choose(c, actor, other, false)
    if (next) return next
  }
  return { type: 'end' }
}

export function decision(c: Combat): Decision {
  const s = c.state,
    actor = member(c, s.time.active)
  if (finished(c)) return { title: 'Encounter Complete', options: [] }
  if (c.stage === 'defeat')
    return {
      title: 'Death or Consequence',
      options: [
        { cmd: { type: 'death' }, label: 'Death' },
        { cmd: { type: 'accept' }, label: 'Accept Flaw' },
      ],
    }
  if (c.stage === 'confirm')
    return {
      title: 'End This Run?',
      options: [
        { cmd: { type: 'cancel' }, label: 'Go Back' },
        { cmd: { type: 'confirm' }, label: 'Confirm Death' },
      ],
    }
  if (c.critical) {
    if (!member(c, c.critical.use.id).allied) return automatic(decide(c))
    return c.critical.roll.degrees >= 0
      ? {
          title: 'Critical Success',
          options: [
            { cmd: { type: 'critical', effect: 'double' }, label: 'Double Degrees' },
            { cmd: { type: 'critical', effect: 'free' }, label: 'Spend No AP' },
            { cmd: { type: 'critical', effect: 'flair' }, label: 'Next Roll Advantage' },
          ],
        }
      : {
          title: 'Critical Failure',
          options: [
            { cmd: { type: 'critical', effect: 'own' }, label: 'Lose Own AP' },
            { cmd: { type: 'critical', effect: 'owner' }, label: 'Lose Rowan’s AP' },
          ],
        }
  }
  if (c.stage === 'deploy') {
    if (actor.allied) return placements(c)
    const free = deploymentZones(c)
    const preferred = [5, 4, 3, 2, 1][Number(actor.id.slice(5)) % 5]
    const zone = free.find((z) => z === preferred) ?? free.at(-1)!
    return automatic({ type: 'deploy', zone })
  }
  const w = windowFor(s)
  if (w.required.length || w.compel) return automatic(decide(c))
  if (w.pending.length > 1)
    return {
      title: 'Resolve First',
      options: w.pending.map((j, index): Option => {
        const cmd: Input = { type: 'resolve', index }
        if (j.kind === 'pulse') {
          const effect = [j.pulse.x, j.pulse.effect].filter(Boolean).join(' ')
          return { cmd, label: effect + ' · ' + j.pulse.degrees + ' Degrees', target: j.target }
        }
        const { rolled, targets, owner } = j.item
        if ('condition' in rolled)
          return {
            cmd,
            label: 'Delayed ' + nameOf(rolled.condition) + ' · Magnitude ' + rolled.condition.magnitude,
            target: targets?.[0],
          }
        return { cmd, label: 'Delayed · ' + JSON.parse(rolled.key)[1], target: targets?.[0] ?? owner }
      }),
    }
  if (w.pending.length) return automatic({ type: 'resolve', index: 0 })
  const frame = s.stack.at(-1)
  if (frame) {
    const event = frame.event
    const options = s.field.filter((u) => u.allied && available(u)).flatMap((u) => uses(c, u, true))
    // Resolve an Enemy response as a new declaration, with its own Reaction window.
    let advance: Input = { type: 'pass' }
    for (const target of event.targets) {
      const t = member(c, target)
      if (!t || t.allied || !available(t)) continue
      const response = choose(c, t, member(c, event.source) ?? t, true)
      if (response) {
        advance = response
        break
      }
    }
    if (advance.type === 'use') return automatic(advance)
    if (options.length)
      return {
        title: w.phase === 'before' ? 'Reaction' : 'After Resolution',
        options: [...options, { label: 'Pass', cmd: { type: 'pass' } }],
      }
    if (
      w.phase === 'before' &&
      frame.movement === undefined &&
      event.tags.includes('Move') &&
      member(c, event.source)?.allied
    ) {
      const id = event.targets[0]
      const steps: Option[] = zones
        .map((zone) => ({
          cmd: { type: 'pass' as const, choices: { destinations: { [id]: zone } } },
          label: 'Zone ' + roman[zone],
        }))
        .filter((x) => legal(c, x.cmd))
      // Failure accepts any destination but cannot actually move.
      if (steps.some((x) => member(stepCombat(c, x.cmd), id).zone !== member(c, id).zone))
        return { title: 'Move To', options: steps }
    }
    return automatic(advance)
  }
  if (w.health.length > 1)
    return {
      title: 'Roll Health First',
      options: w.health.map((id) => ({
        cmd: { type: 'universal', id, name: 'Health' },
        label: 'Roll Health',
      })),
    }
  if (w.health.length || w.stamina) return automatic(decide(c))
  if (actor.allied) return actions(c)
  return automatic(c.stage === 'deploymentSkills' ? { type: 'end' } : enemyTurn(c, actor))
}

// Build Review 07. Rank legal declarations without querying the next die or
// the opponent's purchases. The rules engine supplies recipients and costs.
import { hazard, classic, removalValue } from './terrain.ts'
import { resolveRoll } from '../dice.ts'
import type { Combat, Input } from '../rules/combat.ts'
import { active, adjustment, nameOf } from '../rules/conditions.ts'
import { previewUse } from '../rules/combat.ts'
import { syncEnvironment } from '../rules/encounter.ts'
import { inRange } from '../rules/events.ts'
import type { Unit } from '../rules/runtime.ts'
import type { Option } from './decisions.ts'

const hp = (u: Unit) => u.threshold - u.damage
const live = (u: Unit) => !u.removed && !u.defeated
const at = (c: Combat, id: string) => c.state.field.find((u) => u.id === id)!
const known = (u: Unit, x: string) => active(u.conditions).some((b) => nameOf(b) === x)
function expected(total: number, mode: string) {
  let degrees = 0
  for (let die = 1; die <= 100; die++) degrees += Math.max(0, resolveRoll(die, total, mode).degrees)
  return degrees / 100
}
// Distance from a usable firing position, including point-blank blind spots.
function gap(u: Unit, from: number, to: number) {
  const distances = u.catalog.flatMap(({ purchase: p }) =>
    p.fn === 'Action' && p.labels.includes('Attack')
      ? [0, 1, 2, 3, 4].filter(
          (d) =>
            inRange(p.labels, d, false) &&
            (d !== 0 ||
              !p.labels.includes('Self-Destructive') ||
              !p.bindings.some((b) => b.id === 'unique.explosive-n'))
        )
      : []
  )
  return Math.min(5, ...distances.map((d) => Math.abs(d - Math.abs(from - to))))
}
function danger(c: Combat, u: Unit, z: number) {
  const targets = c.state.field.filter((v) => v.allied !== u.allied && live(v))
  return hazard(c, u, z) + 14 * Math.min(5, ...targets.map((t) => gap(u, z, t.zone)))
}

export function rank(c: Combat, o: Option) {
  const { cmd, preview: v, skill: p } = o
  if (cmd.type !== 'use' || !v || !p || cmd.choice.deferTargets || cmd.choice.delayUntil)
    return -Infinity
  const s = c.state,
    actor = at(c, cmd.id),
    frame = s.stack.at(-1),
    event = frame?.event
  const has = (tag: string) => p.labels.includes(tag)
  const reaction = p.fn === 'Reaction'
  const before = !!event && !event.resolved
  const source = event && at(c, event.source)
  const incoming = event?.initial ?? 0
  const magnitude = expected(v.total, v.mode)
  const cost = v.ap
  // Keep an observer from answering its own answer, even on a new nested event.
  if (reaction && s.stack.some((f) => f.skill === JSON.stringify([cmd.id, cmd.name]))) return -Infinity
  if (
    !reaction &&
    !cost &&
    c.stage === 'turn' &&
    actor.catalog.find((i) => i.purchase === p)?.uses.round === s.time.round
  )
    return -Infinity
  if (reaction && (has('Support') || has('Oppose') || has('Defend')) && !before) return -Infinity
  if (reaction && has('Oppose') && cost && magnitude < 24) return -Infinity
  if (reaction && cmd.choice.interpose && hp(actor) <= Math.max(0, incoming - magnitude))
    return -Infinity
  const drain = p.bindings.find((b) => b.id === 'restriction.draining-n')?.n ?? 0
  if (drain && hp(actor) <= drain) return -Infinity
  let score = 0
  for (const part of v.parts) {
    const t = at(c, part.id)
    if (!t) {
      const chosen = part.effects.flatMap(({ effect: e }) => (e.kind === 'Remove' ? [e.selected] : []))
      const gain = removalValue(c, actor, part.id, chosen, Math.ceil(magnitude / 5))
      // A gain across several occupied positions can outweigh one attack.
      score += gain * 2.5
      continue
    }
    const friend = t.allied === actor.allied
    for (const { effect: e } of part.effects) {
      switch (e.kind) {
        case 'Damage': {
          if (!live(t)) break
          const effective = Math.max(
            0,
            magnitude + adjustment(t.conditions, 'Damage', e.label, actor === t, has('Unreducable'))
          )
          if (t === actor && effective >= hp(actor)) return -Infinity
          const hit = 8 + effective + (effective >= hp(t) ? 24 : 0)
          score += friend ? -hit * 1.35 : hit + (t.owner ? 0 : 4)
          break
        }
        case 'Bane':
          score += friend ? -14 : known(t, nameOf(e.condition)) ? 1 : 8
          break
        case 'Boon':
          if (!friend) score -= 25
          else if (!known(t, nameOf(e.condition)) || e.cumulative) score += 12 + magnitude * 0.35
          break
        case 'Remove':
          // A named cleanse with a follow-up is worth setting up before the attack.
          if (
            t === actor &&
            actor.ap > 1 &&
            e.selected.kind === 'Bane' &&
            has('Remove ' + e.selected.name) &&
            actor.catalog.some((i) => i.purchase.labels.includes('On Remove ' + e.selected.name))
          )
            score += 90
          score += (friend === (e.selected.kind === 'Bane') ? 1 : -1) * (6 + Math.min(10, magnitude / 5))
          break
        case 'Recover':
          if (t.damage)
            score += friend
              ? t.defeated && has('Resuscitate')
                ? 75
                : Math.min(t.damage, magnitude) * (hp(t) * 2 <= t.threshold ? 2.25 : 0.55)
              : -80
          break
        case 'Move':
          if (
            friend &&
            [t.zone - 1, t.zone + 1].some(
              (z) => z >= 1 && z <= 5 && danger(c, t, z) < danger(c, t, t.zone)
            )
          )
            score += 14
          break
        case 'Defend':
        case 'Oppose': {
          if (!source || source.allied === actor.allied || incoming < 1) break
          const victim = event?.targets.map((id) => at(c, id)).find((v) => v?.allied === actor.allied)
          if (e.kind === 'Defend' && !victim) break
          if (
            e.kind === 'Oppose' &&
            !event?.tags.some((l) =>
              ['Support', 'Bolster', 'Recover', 'Remove', 'Remove Boon', 'Move'].includes(l)
            )
          )
            break
          if (cmd.choice.interpose && victim && hp(actor) <= hp(victim)) break
          score += Math.min(incoming, magnitude) * 2 + (cost ? 0 : 6) + (cmd.choice.interpose ? 10 : 0)
          break
        }
        case 'Support':
          if (source && source.allied === actor.allied && t.allied === actor.allied)
            score += magnitude + 8
          break
      }
    }
  }
  if (score <= 0) return -Infinity
  if (!reaction && actor.ap > 1 && has('Bolster') && v.parts.length > 1) score += 24
  const own = cmd.choice.ownAP ?? 0
  return score - Math.max(0, cost - 1) * 15 - (reaction ? cost * 10 : 0) + own * 2 - drain
}

export function best(c: Combat, options: Option[]) {
  let top = 0,
    choice: Input | undefined
  for (const o of options) {
    const score = rank(c, o)
    if (score > top) {
      choice = o.cmd
      top = score
    }
  }
  return choice
}

export function planTurn(c: Combat, actor: Unit, options: Option[]): Input {
  const field = c.state.field,
    family = field.filter((t) => t === actor || t.owner === actor.id)
  // An X Summon starts withdrawn. Keep an injured Summon in reserve until
  // bringing it back can change its situation. Never loop on free switches.
  for (const { cmd } of options) {
    if (cmd.type === 'activate' && cmd.enable) {
      const u = at(c, cmd.id)
      const p = u.catalog.find((i) => i.purchase.name === cmd.name)!
      const restriction = p.purchase.bindings.find((b) => b.id === 'restriction.x-activation')?.x
      const cost = typeof restriction === 'object' ? restriction : undefined
      if (cost?.id === 'restriction.draining-n' && hp(u) <= cost.n! + 20) continue
      if (cost?.id === 'restriction.exhausting-n' && actor.ap <= cost.n!) continue
      if (!p.uses.count || p.uses.round !== c.state.time.round) {
        // Prefer one activation covering the full set over paying once per Boon.
        return options
          .map((o) => o.cmd)
          .findLast((a) => a.type === 'activate' && a.id === u.id && a.name === cmd.name && a.enable)!
      }
    }
    if (cmd.type !== 'summon') continue
    const u = at(c, cmd.id),
      weak = hp(u) * 3 <= u.threshold
    const cost = u.body!.bindings.find((b) => b.id === 'independent.x-summon')?.x
    if (cmd.zone === null) {
      if (weak && !u.defeated && !u.body!.labels.includes('Revive') && hazard(c, u, u.zone) > 0)
        return cmd
      continue
    }
    if (weak && !u.body!.labels.includes('Revive')) continue
    if (
      typeof cost === 'object' &&
      ((cost.id === 'restriction.draining-n' && hp(actor) <= cost.n! + 15) ||
        (cost.id === 'restriction.exhausting-n' && actor.ap <= cost.n!))
    )
      continue
    const zones = options
      .map((o) => o.cmd)
      .filter(
        (a): a is Extract<Input, { type: 'summon' }> =>
          a.type === 'summon' && a.id === u.id && a.zone !== null
      )
    const value = (z: number) => hazard(c, u, z) + Math.abs(actor.zone - z) * 3
    return zones.sort((a, b) => value(a.zone!) - value(b.zone!))[0]
  }
  const selected = best(c, options)
  if (selected && classic(c)) return selected
  let approach: Input | undefined,
    improvement = 0
  for (const { cmd } of options) {
    if (cmd.type !== 'move') continue
    const u = family.find((t) => t.id === cmd.id)!
    if (known(u, 'Immobile')) continue
    const gain = danger(c, u, u.zone) - danger(c, u, cmd.zone)
    if (!classic(c)) {
      const payer = at(c, cmd.payer ?? cmd.id)
      const benefit = hazard(c, u, u.zone) - hazard(c, u, cmd.zone)
      // Do not give up a last action, a finishing hit or firing range to
      // chase terrain. Compare the cost of stepping away with cleansing.
      if (selected) {
        if (payer.ap < 2 || selected.type !== 'use' || selected.id !== u.id) continue
        const action = options.find((o) => o.cmd === selected)!
        const value = rank(c, action)
        if (action.preview!.ap >= payer.ap || value >= 45) continue
        // When a step opens a shot, compare that opportunity with spending
        // the turn weakening a shared modifier from outside firing range.
        const advancing =
          action.preview!.ap > 0 &&
          gain > benefit &&
          gain > 0 &&
          action.preview!.parts.some((p) => p.effects.some((e) => e.effect.kind === 'Remove')) &&
          field.some((t) => live(t) && t.allied !== u.allied && gap(u, cmd.zone, t.zone) < payer.ap - 1)
        if (!advancing && (benefit < 8 || gain < 8)) continue
        // Revalidate after moving without rolling, predicting Reactions
        // or changing the real turn. Area targets can change on a step.
        const moved = structuredClone(c)
        at(moved, payer.id).ap--
        at(moved, u.id).zone = cmd.zone
        syncEnvironment(moved.state)
        if (advancing) {
          const shooter = at(moved, u.id)
          const shot = shooter.catalog.some(({ purchase: p }) => {
            if (p.fn !== 'Action' || !p.labels.includes('Attack')) return false
            return field.some((t) => {
              if (!live(t) || u.allied === t.allied) return false
              try {
                const v = previewUse(moved, {
                  type: 'use',
                  id: u.id,
                  name: p.name,
                  choice: { targets: [t.id], free: p.labels.includes('Innate') },
                })
                return expected(v.total, v.mode) + 8 > value
              } catch {
                return false
              }
            })
          })
          if (shot && gain > improvement) {
            improvement = gain
            approach = cmd
            continue
          }
          if (benefit < 8 || gain < 8) continue
        }
        try {
          const after = previewUse(moved, selected)
          if (
            after.parts.map((p) => p.id).join('/') !== action.preview!.parts.map((p) => p.id).join('/')
          )
            continue
        } catch {
          continue
        }
      } else if (gain === benefit && benefit <= 3) continue
    }
    if (gain > improvement) {
      improvement = gain
      approach = cmd
    }
  }
  return approach ?? selected ?? { type: 'end' }
}

export function deployment(c: Combat, actor: Unit, allowed: number[]) {
  const preferred = 5 - ((Number(actor.id.slice(5)) || 0) % 5)
  const children = c.state.field.filter((t) => t.owner === actor.id)
  const forced = (t: Unit) => t.body!.bindings.some((b) => b.id === 'independent.x-summon')
  const detached = (t: Unit) => !classic(c) && t.body!.labels.includes('Detached')
  const attached = classic(c) ? [] : children.filter((t) => !forced(t) && !detached(t))
  const value = (z: number) =>
    Math.abs(preferred - z) + danger(c, actor, z) + attached.reduce((sum, t) => sum + hazard(c, t, z), 0)
  const zone = [...allowed].sort((a, b) => value(a) - value(b))[0]
  const independents = Object.fromEntries(
    children.map((t) => {
      if (forced(t)) return [t.id, null]
      if (!detached(t)) return [t.id, zone]
      const score = (z: number) => danger(c, t, z) + Math.abs(zone - z)
      return [t.id, [...allowed].sort((a, b) => score(a) - score(b))[0]]
    })
  )
  return { type: 'deploy', zone, independents } as const
}

export function moveScore(c: Combat, id: string, z: number) {
  const u = at(c, id)
  const origin = at(c, c.state.stack.at(-1)!.event.source)
  if (!classic(c) && u.allied !== origin.allied) return hazard(c, u, z, false)
  return (u.allied === origin.allied ? -1 : 1) * danger(c, u, z)
}

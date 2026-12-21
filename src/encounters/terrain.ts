// Score only public position and conditions plus the acting side's own
// purchases. A source belongs to neither side. Compare whole sets so duplicate
// effects, overlapping columns and personal modifiers use the rules' stacking.
import type { Combat } from '../rules/combat.ts'
import type { Unit } from '../rules/runtime.ts'
import { active, adjustment, nameOf, rollEffects } from '../rules/conditions.ts'
import { occupy, type Environment } from '../rules/effects.ts'
import { inRange } from '../rules/events.ts'
import { blockedByDamage, canInitiate, costOfUse } from '../rules/declaration.ts'
import { lookup } from '../rules/library.ts'

const live = (t: Unit) => !t.removed && !t.defeated && t.zone > 0
export function classic(c: Combat) {
  // Released Mist-only fights use recorded decision indexes.
  const entries = Object.entries(c.state.environments)
  return (
    !entries.length || (entries.length === 1 && entries[0][0] === 'Mist' && !entries[0][1].interactable)
  )
}
function leverage(c: Combat, u: Unit, z: number, areas: Environment[], own: boolean) {
  const bare = u.conditions.filter((x) => !x.environment)
  const here = occupy(bare, z, areas)
  if (here.length === bare.length) return 0
  const all = active(here)
  const targets = c.state.field.filter((t) => live(t) && t.allied !== u.allied)
  const usable = own
    ? u.catalog.filter(({ purchase: p, uses }) => {
        if (!p.total || (p.fn !== 'Action' && p.fn !== 'Reaction')) return false
        const placed = { ...u, zone: z, conditions: here }
        // Project a normal turn at deployment. Use the actual pool on a
        // live turn, including the controller's AP for an Independent.
        const owner = u.owner ? c.state.field.find((t) => t.id === u.owner) : undefined
        const ap = c.stage === 'deploy' ? 2 : u.ap + (owner?.ap ?? 0)
        const free = p.bindings.some(
          (b) => b.id === 'unique.innate' || (b.id === 'unique.n-free' && uses.free < b.n!)
        )
        try {
          if (
            costOfUse(p.bindings, uses, c.state.time.round, placed, ap, free).drain >=
            u.threshold - u.damage
          )
            return false
        } catch {
          return false
        }
        if (p.fn === 'Action' && !canInitiate(p.bindings, placed, c.state.field)) return false
        if (
          p.fn === 'Reaction' &&
          p.bindings.some((b) => {
            const label = lookup(b.id).label
            return (
              !label.startsWith('If Target ') &&
              blockedByDamage(label, u.damage, u.threshold, u.defeated, b.n)
            )
          })
        )
          return false
        if (
          p.labels.includes('Attack') &&
          targets.length &&
          !targets.some((t) => inRange(p.labels, Math.abs(z - t.zone), false))
        )
          return false
        return !rollEffects(here, p.labels, false).disabled
      })
    : []
  // For the opposite side only estimate common public functions. Never read
  // hidden purchases, the next roll or a pending player selection.
  const lines = own
    ? usable.map(({ purchase: p }) => [p.name, ...p.labels])
    : [
        ['Action', 'Attack'],
        ['Reaction', 'Defend', 'Self Only'],
      ]
  let value = 0
  for (const fn of ['Action', 'Reaction']) {
    const deltas = lines
      .filter((tags) => tags.includes(fn))
      .map((tags) => {
        const other =
          !tags.includes('Self Only') &&
          (!tags.includes('Self') || tags.includes('Attack') || tags.includes('Any'))
        return rollEffects(here, tags, other).delta - rollEffects(bare, tags, other).delta
      })
    if (deltas.length) value += (Math.max(...deltas) + Math.min(...deltas)) / 2
  }
  const base = active(bare)
  for (const e of all) {
    const m =
      e.magnitude - (base.find((t) => t.kind === e.kind && nameOf(t) === nameOf(e))?.magnitude ?? 0)
    // Existing regeneration can change strength even when its own
    // Magnitude stays fixed. Compare both recovery totals after the cap.
    if (!m && e.label !== 'Regenerate') continue
    switch (e.label) {
      case 'Recurring X': {
        const damage = (n: number) =>
          n > 0 ? Math.max(0, n + adjustment(here, 'Damage', e.x!, true)) : 0
        value -= 2 * (damage(e.magnitude) - damage(e.magnitude - m))
        break
      }
      case 'Regenerate': {
        const heal = (n: number, list: Unit['conditions']) =>
          n > 0 ? Math.min(u.damage, Math.max(0, n + adjustment(list, 'Recover', 'Recover', true))) : 0
        value += 1.6 * (heal(e.magnitude, here) - heal(e.magnitude - m, bare))
        break
      }
      case 'Reduce Recover':
      case 'Amplify Recover':
        // Count a regeneration pulse above only once. This term values
        // recovery rolls, and never assumes an opponent bought one.
        if (own && u.damage > 0 && lines.some((tags) => tags.includes('Recover')))
          value += (e.kind === 'Boon' ? 1 : -1) * Math.min(m, u.damage) * 0.65
        break
      case 'Hidden':
        value += m
        break
      case 'Reduce Bane':
      case 'Amplify Bane':
        value += (e.kind === 'Boon' ? 1 : -1) * m * 0.45
        break
      case 'Reduce Boon':
      case 'Amplify Boon':
        if (!own || lines.some((tags) => tags.includes('Bolster')))
          value += (e.kind === 'Boon' ? 1 : -1) * m * 0.65
        break
    }
  }
  return value
}

export function hazard(c: Combat, u: Unit, zone: number, own = true) {
  const areas = Object.values(c.state.environments)
  if (classic(c))
    return areas
      .filter((e) => e.zones.includes(zone))
      .flatMap((e) => e.effects)
      .reduce((v, e) => v + (e.kind === 'Bane' ? 1 : -1) * e.magnitude, 0)
  return 0 - leverage(c, u, zone, areas, own)
}

export function removalValue(
  c: Combat,
  actor: Unit,
  id: string,
  choices: { kind: string; name: string }[],
  reduction: number
) {
  const source = c.state.environments[id]
  if (!source?.interactable || !choices.length || reduction <= 0) return 0
  const areas = Object.values(c.state.environments)
  const after = areas.map((a) =>
    a !== source
      ? a
      : {
          ...a,
          effects: a.effects.map((e) =>
            choices.some((x) => x.kind === e.kind && x.name === nameOf(e))
              ? { ...e, magnitude: Math.max(0, e.magnitude - reduction) }
              : e
          ),
        }
  )
  let gain = 0
  for (const t of c.state.field) {
    if (!live(t) || !source.zones.includes(t.zone)) continue
    const own = t.allied === actor.allied
    gain += (own ? 1 : -1) * (leverage(c, t, t.zone, after, own) - leverage(c, t, t.zone, areas, own))
  }
  return gain
}

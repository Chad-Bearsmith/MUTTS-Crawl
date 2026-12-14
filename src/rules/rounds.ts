// SRD 33 Combat Rules, Trigger Events, Damage & Defeat and designer tie ruling.
import { resolveRoll, initiativeScore, staminaActionPoints } from '../dice.ts'
import { advance, move, nameOf, reduce, rollEffects } from './conditions.ts'
import { stream } from './construction.ts'
import { degrees } from './events.ts'
import { universalFrame } from './resolution.ts'
import { beginTurn, refresh, type Unit } from './runtime.ts'
type Universal = 'Health' | 'Stamina'
export function universalTotal(u: Unit, name: Universal, initiative = false) {
  const p =
    u.body && name === 'Health'
      ? u.body
      : u.catalog.find((i) => i.purchase.fn === 'Universal' && i.purchase.name === name)?.purchase
  if (!p || !p.total || (name === 'Stamina' && u.body)) throw Error('Missing ' + name)
  const mods = rollEffects(u.conditions, ['Universal', name], false, initiative)
  return { total: Math.max(0, p.total + mods.delta), mods }
}
function roll(u: Unit, name: Universal, die: number, initiative = false) {
  if (!Number.isInteger(die) || die <= 0 || die > 100 || u.removed) throw Error('Invalid Universal roll')
  const { total, mods } = universalTotal(u, name, initiative)
  const up = u.mode === 1 || mods.fortune.length > 0,
    down = u.mode === -1 || mods.misfortune.length > 0
  const mode = up === down ? 'ordinary' : up ? 'advantage' : 'disadvantage'
  const result = resolveRoll(die, total, mode)
  u.mode = 0
  for (const c of mode === 'ordinary' ? [] : up ? mods.fortune : mods.misfortune)
    reduce(u.conditions, c.kind, nameOf(c), 1, 'self')
  if (result.critical && !u.marks.includes(name)) u.marks.push(name)
  return { ...result, total }
}
export function initiative(field: Unit[], seed: number) {
  const r = stream(seed)
  const order = field
    .filter((u) => !u.body && !u.removed)
    .map((u) => {
      const die = r.draw(100) + 1
      const result = roll(u, 'Stamina', die, true)
      return { id: u.id, die, score: initiativeScore(result), total: result.total }
    })
    .sort((a, b) => b.score - a.score || b.total - a.total)
  // Only shuffle complete ties, after rolling every combatant's Stamina.
  for (let i = 0; i < order.length;) {
    const first = order[i]
    let j = i + 1
    while (j < order.length && order[j].score === first.score && order[j].total === first.total) j++
    for (let k = j - 1; k > i; k--) {
      const pick = i + r.draw(k - i + 1)
      const next = order[pick]
      order[pick] = order[k]
      order[k] = next
    }
    i = j
  }
  return order
}
export function turnOrder(order: ReturnType<typeof initiative>, surprise?: string[]) {
  if (surprise?.some((id) => !order.some((u) => u.id === id))) throw Error('Unknown combatant')
  return order.map((u) => u.id).filter((id) => !surprise || surprise.includes(id))
}
export function startTurn(
  field: Unit[],
  owner: Unit,
  turn: number,
  emit?: Parameters<typeof beginTurn>[2]
) {
  for (const u of field) if (!u.removed) advance(u.conditions, 'controllerTurnOrDefeat', owner.id)
  const members = field.filter((u) => !u.removed && (u === owner || u.owner === owner.id))
  const recover = members.filter((u) => u.defeated)
  for (const u of members) beginTurn(u, turn, emit)
  return recover
}
export function startUniversal(u: Unit, name: Universal, die: number) {
  if ((name === 'Health') !== u.defeated) throw Error('Wrong Universal')
  const frame = universalFrame(u.id, name, roll(u, name, die))
  refresh(u, [{ type: 'use', labels: frame.event.tags }])
  return frame
}
export function finishUniversal(u: Unit, frame: ReturnType<typeof universalFrame>) {
  if (
    frame.event.source !== u.id ||
    frame.event.kind !== 'Other' ||
    frame.waitingFor ||
    frame.event.resolved
  )
    throw Error('Invalid Universal resolution')
  const a = frame.adjustments.get(u.id)!
  const { success, final } = degrees(
    frame.event.initial!,
    frame.critical,
    a.opposition,
    a.support.reduce((n, v) => n + v, 0),
    []
  )
  if (frame.event.tags.includes('Stamina')) {
    if (!u.defeated) u.ap += staminaActionPoints(success, frame.critical, final)
    if (frame.critical && !success) u.mode = -1
  } else if (frame.critical) {
    if (success) {
      u.damage = Math.max(0, u.damage - final)
      if (u.damage < u.threshold) u.defeated = false
    } else {
      u.defeated = true
      u.removed = true
      u.recoveryLocked = true
    }
  }
  frame.event.resolved = { [u.id]: [success] }
  refresh(u, [{ type: 'resolve', success, labels: frame.event.tags }])
  return { success, final }
}
export function endTurn(field: Unit[], owner: Unit) {
  for (const u of field)
    if (!u.removed && (u === owner || u.owner === owner.id)) {
      advance(u.conditions, 'endTurn')
      refresh(u)
    }
  owner.ap = Math.min(owner.ap, Math.ceil(universalTotal(owner, 'Stamina').total / 10))
}
export function moveAdjacent(field: Unit[], u: Unit, to: number, payer = u) {
  if (
    !Number.isInteger(to) ||
    to < 1 ||
    to > 5 ||
    Math.abs(to - u.zone) !== 1 ||
    u.removed ||
    u.defeated ||
    payer.ap < 1 ||
    payer.defeated ||
    (payer !== u && (payer.id !== u.owner || u.body?.labels.includes('Self-Directed'))) ||
    u.body?.labels.some((l) => l === 'Stationary' || l === 'Anchored')
  )
    throw Error('Invalid movement')
  payer.ap--
  u.zone += move(u.conditions, to - u.zone)
  for (const child of field)
    if (child.owner === u.id && child.body?.labels.includes('Anchored')) child.zone = u.zone
}

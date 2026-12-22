// SRD 35 Damage & Defeat, Scenes & Downtime and Crawl's three-scene ruling.
// Activity declarations are replayable. Only the engine selects rolls and pays costs.
import type { Journey } from '../journey/journey.ts'
import { random } from '../random.ts'
import { rest } from '../rules/advancement.ts'
import { concrete } from '../rules/bindings.ts'
import { personalConsequence } from '../rules/consequences.ts'
import { consequence } from '../rules/combat.ts'
import type { Purchase } from '../rules/construction.ts'
import { inRange } from '../rules/events.ts'
import { lookup } from '../rules/library.ts'
import { collect, outside, scene, takeConsequence, type Party } from '../rules/party.ts'
import { reconcileRewards } from '../rules/rewards.ts'
import { rollUniversal } from '../rules/rounds.ts'
import {
  activate,
  CriticalChoice,
  finish,
  prepare,
  refresh,
  release,
  releaseBaneOrBoon,
  useSkill,
  type Unit,
} from '../rules/runtime.ts'

export const scenes = 3
type Critical = 'double' | 'flair' | 'free'
type Activity = { type: 'activity'; actor: string; skill?: string; targets?: string[] }
export type CampAct =
  | Activity
  | { type: 'beginCamp' | 'endCamp' }
  | { type: 'campCritical'; choice: Critical }
  | { type: 'campDefeat'; choice: 'death' | 'consequence' }
  | { type: 'toggleRegen'; actor: string; skill: string; enable: boolean }
export type Camp = {
  used: Record<string, string | null>
  log: string[]
  critical?: { action: Activity; degrees: number; die: number }
  offer?: Purchase
}
export const memberName = (u: Unit) => u.body?.displayName ?? u.body?.name ?? 'Rowan'
const resource = ['N Uses', 'N Charges', 'Draining N', 'Use N X']
export function recovery(p: Purchase) {
  return (
    p.fn === 'Action' &&
    (p.labels.includes('Recover') || (p.labels.includes('Bolster') && p.labels.includes('Regenerate')))
  )
}
export function limited(p: Purchase) {
  return p.bindings.some((b) => resource.includes(lookup(concrete(b).id).label))
}
// Time and positioning are freely available between fights. Use a temporary
// legal formation and exactly the declaration cost. No combat AP carries over.
function declaration(s: Party, u: Unit, p: Purchase, targets: string[]) {
  const list = p.bindings.map(concrete)
  const labels = list.map((b) => lookup(b.id).label)
  const area = list.find((b) => ['unique.multitarget-n', 'unique.explosive-n'].includes(b.id))
  const zones = [1, 2, 3, 4, 5].filter((z) => inRange(labels, z - 1, false))
  u.ap = list.find((b) => b.id === 'restriction.exhausting-n')?.n ?? 1
  for (const a of s.field) a.zone = a === u ? 1 : (zones[0] ?? 1)
  const round = (u.catalog.find((i) => i.purchase === p)!.uses.round ?? 0) + 2
  const cmd = {
    round,
    turn: 1,
    active: u.owner ?? u.id,
    targets,
    zones: area ? zones.slice(0, area.n) : undefined,
    includeSelf: targets.includes(u.id),
  }
  const parts = prepare(s.field, u, p.name, cmd).use.parts
  if (
    parts.length !== targets.length ||
    parts.some((t) => !targets.includes(t.id) || !s.field.find((a) => a.id === t.id)?.damage)
  )
    throw Error('Choose wounded targets')
  return cmd
}
// A single unlimited activity covers every eligible patient. Limited uses
// expose legal target combinations and require a separate decision per roll.
export function options(party: Party, actor: string, name: string) {
  const s = structuredClone(party),
    u = s.field.find((a) => a.id === actor)!
  const p = u.catalog.find((i) => i.purchase.name === name)?.purchase
  if (!p || !recovery(p)) return []
  const area = p.bindings.some((b) =>
    ['unique.explosive-n', 'unique.multitarget-n', 'restriction.automatic'].includes(b.id)
  )
  const max = area ? s.field.length : (p.bindings.find((b) => b.id === 'unique.n-targets')?.n ?? 1)
  const patients = s.field.filter((t) => t.damage > 0)
  const groups: string[][] = []
  const add = (ids: string[], start: number) => {
    for (let k = start; k < patients.length; k++) {
      const next = [...ids, patients[k].id]
      try {
        declaration(s, u, p, next)
        groups.push(next)
      } catch (e) {
        if (!(e instanceof Error)) throw e
      }
      if (next.length < max) add(next, k + 1)
    }
  }
  add([], 0)
  return limited(p) || !groups.length ? groups : [[...new Set(groups.flat())]]
}
function describe(r: { used: number; degrees: number; critical: boolean }) {
  return (
    (r.critical ? 'Critical ' : '') +
    (r.degrees >= 0 ? 'Success' : 'Failure') +
    ' · rolled ' +
    r.used +
    ' · ' +
    r.degrees +
    ' Degrees'
  )
}
function activity(s: Party, c: Camp, a: Activity, critical?: Critical) {
  const u = s.field.find((v) => v.id === a.actor)
  if (!u || (a.actor in c.used && (!a.skill || c.used[a.actor] !== a.skill)))
    throw Error('Activity already chosen')
  const label = memberName(u) + ' · '
  if (a.skill === undefined) {
    if (a.targets !== undefined) throw Error('Rest has no targets')
    c.used[u.id] = null
    let result = 'No wounds · no Health Roll'
    u.damage = rest(u.damage, u.threshold, () => {
      refresh(u)
      const roll = rollUniversal(u, 'Health', random(s, 100) + 1)
      result = describe(roll)
      return roll
    })
    c.log.push(label + 'Rest · ' + result)
    return
  }
  const p = u.catalog.find((i) => i.purchase.name === a.skill)?.purchase
  if (!p || !options(s, u.id, p.name).some((ids) => JSON.stringify(ids) === JSON.stringify(a.targets)))
    throw Error('Choose eligible wounded targets')
  const title = label + (p.displayName ?? p.name)
  if (!limited(p)) {
    for (const target of s.field) if (a.targets!.includes(target.id)) target.damage = 0
    c.log.push(title + ' · Full Recovery')
    c.used[u.id] = null
    return
  }
  const cmd = declaration(s, u, p, a.targets!)
  const seed = s.rng
  try {
    const r = useSkill(s.field, u, p.name, { ...cmd, critical }, random(s, 100) + 1)
    const item = r.scheduled
    const frame =
      r.frame ?? (item && 'number' in item.due ? release([item], item, item.due, s.field) : undefined)
    if (!frame) throw Error('Missing Recovery resolution')
    const { delayed } = finish(s.field, frame, { turn: 1 })
    for (const d of delayed)
      if ('number' in d.due)
        releaseBaneOrBoon(
          [d],
          d,
          d.due,
          s.field.find((t) => t.id === d.targets![0])!
        )
    c.log.push(title + ' · ' + describe(r.roll))
    c.used[u.id] = p.name
  } catch (e) {
    if (!(e instanceof CriticalChoice)) throw e
    s.rng = seed
    c.critical = { action: structuredClone(a), degrees: e.roll.degrees, die: e.roll.used }
  } finally {
    u.ap = 0
  }
}

export function downtime(j: Journey, a: CampAct, legacyEconomy = false) {
  if (j.place !== 'belfry' || !j.dungeon) throw Error('Enter a dungeon first')
  const s = (j.party = structuredClone(j.party))
  if (a.type === 'beginCamp') {
    if (j.camp || j.dungeon.scenes >= scenes) throw Error('No Downtime Scene available')
    j.dungeon = { ...j.dungeon, scenes: j.dungeon.scenes + 1 }
    for (const u of s.field) {
      u.removed = false
      u.ap = 0
      refresh(u)
    }
    j.camp = { used: {}, log: [] }
    return
  }
  if (!j.camp) throw Error('Begin Downtime first')
  const c = (j.camp = structuredClone(j.camp))
  if (c.offer) {
    if (a.type !== 'campDefeat' || !['death', 'consequence'].includes(a.choice))
      throw Error('Death or Consequence')
    delete j.camp
    delete j.dungeon
    if (a.choice === 'death') {
      j.place = 'dead'
      j.message = j.identity.name + ' fell during Downtime. This Journey has ended.'
      return
    }
    takeConsequence(s, c.offer)
    return c.offer.name
  }
  const before = s.field.map((u) => u.damage)
  if (c.critical) {
    if (a.type !== 'campCritical' || !['free', 'double', 'flair'].includes(a.choice))
      throw Error('Choose Critical Success')
    const { action } = c.critical
    delete c.critical
    activity(s, c, action, a.choice)
  } else if (a.type === 'activity') activity(s, c, a)
  else if (a.type === 'toggleRegen') {
    const u = s.field.find((v) => v.id === a.actor)
    const item = u?.catalog.find((i) => i.purchase.name === a.skill)
    if (!u || !item || typeof a.enable !== 'boolean') throw Error('Choose a Passive')
    const cost = item.purchase.bindings.find((b) => b.id === 'restriction.x-activation')?.x
    if (typeof cost === 'object' && cost.id === 'restriction.exhausting-n') u.ap = cost.n!
    activate(u, a.skill, ['Regenerate'], a.enable, (item.uses.round ?? 0) + 2)
    u.ap = 0
    c.log.push(memberName(u) + ' · ' + a.skill + (a.enable ? ' on' : ' off'))
  } else if (a.type === 'endCamp') {
    scene(s)
    const healed = s.field.filter((u, i) => u.damage < before[i]).map(memberName)
    j.message =
      'Downtime ' +
      j.dungeon.scenes +
      ' / ' +
      scenes +
      (healed.length ? ' · Fully Recovered · ' + healed.join(', ') : ' complete.')
    delete j.camp
  } else throw Error('Invalid Downtime activity')
  if (c.critical) return
  if (j.camp) {
    s.field.forEach((u, i) => {
      outside(u, before[i])
      if (u.damage !== before[i])
        c.log.push(memberName(u) + ' · Damage Value ' + before[i] + ' → ' + u.damage)
    })
    reconcileRewards(s.build, s.field)
    collect(s)
  }
  if (s.field[0].defeated) {
    j.camp = c
    c.offer = s.variedFlaws
      ? personalConsequence(
          s.build,
          s.rng,
          { rest: a.type === 'activity' && !a.skill && a.actor === 'player' },
          s.field[0]
        ).purchase
      : consequence(s.field[0], s.rng, legacyEconomy)
  }
}

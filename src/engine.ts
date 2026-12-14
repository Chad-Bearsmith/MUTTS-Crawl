import { random } from './random.ts'
import { resolveRoll, initiativeScore, staminaActionPoints } from './dice.ts'
import { generatorVersion, generate, type Builds, type Choice, type Generator } from './generation.ts'
import {
  active,
  adjustment,
  apply,
  move,
  nameOf,
  reduce,
  startPulses,
  resetScene,
  rollEffects,
  type Condition,
} from './rules/conditions.ts'
import { flawNotices, flawActive, boundLabel, type Notice } from './rules/flaws.ts'
import { payers } from './rules/timing.ts'
import { conditionFromTag, outcome, type Effect } from './rules/effects.ts'
import { usageBlock, blockedByDamage } from './rules/declaration.ts'
import { degrees, inRange, reactionTarget, triggers, type Event } from './rules/events.ts'
import {
  binding,
  type Tag,
  canStunt,
  stunts,
  stunted,
  type Stunt,
  skills,
  banes,
  boons,
  flaws,
  names,
  duelFlaws,
  type Damage,
  type Skill,
} from './skills.ts'

import { independents, roster, sandboxBudget, type IndependentId } from './independent.ts'

export type Side = 0 | 1
export type Unit = Side | IndependentId
export type Pool = 'own' | 'shared'
type Paid =
  'left' | 'right' | 'defend' | 'strike' | 'fire' | 'selfStrike' | 'selfFire' | 'allyFire' | 'allyStrike'
type Attack = 'strike' | 'fire'
type SkillId = Attack | 'defend' | 'oppose' | number
type Critical = 'double' | 'free' | 'flair' | 'narrative'
type Phase =
  | 'move'
  | 'remove'
  | 'recover'
  | 'loss'
  | 'deploy'
  | 'turn'
  | 'critical'
  | 'counter'
  | 'counterLate'
  | 'react'
  | 'late'
  | 'defeat'
  | 'dead'
  | 'survived'
  | 'won'
export type Command =
  | `remove:${string}`
  | `stunt:${string}`
  | 'zone1'
  | 'zone2'
  | 'zone3'
  | 'zone4'
  | 'zone5'
  | 'left'
  | 'right'
  | 'allyStrike'
  | 'allyFire'
  | `${Pool}:${Paid}`
  | 'oppose'
  | `recover:${IndependentId}`
  | `${'summon' | 'withdraw'}:${IndependentId}`
  | `use:${Unit}:${Unit}:${Unit}:${number}`
  | `act:${Unit}:${Unit}:${Unit}:${SkillId | 'left' | 'right'}`
  | 'summon'
  | 'withdraw'
  | 'lose-own'
  | 'lose-shared'
  | 'end'
  | Attack
  | 'selfStrike'
  | 'selfFire'
  | Critical
  | 'free-defend'
  | 'defend'
  | 'pass'
  | 'death'
  | 'accept'
export const zones = [1, 2, 3, 4, 5] as const
export function zoneCmd(z: (typeof zones)[number]): Command {
  return `zone${z}`
}
export function other(i: Side): Side {
  return i === 0 ? 1 : 0
}
function actor(health: number, stamina: number) {
  return {
    health,
    stamina,
    damage: 0,
    defeated: false,
    zone: 0,
    ap: 0,
    conditions: [] as Condition[],
    uses: {} as Record<number, { round: number; count: number }>,
    mode: 0,
    initiative: 0,
    freeDefenseUsed: false,
    marks: [] as string[],
  }
}
type Actor = ReturnType<typeof actor>
// R03, R09 and R14. Thresholds use continuous modifiers only.
// Defeat persists when Health rises unless a recovery condition is met.
function universal(a: Actor, name: 'Health' | 'Stamina') {
  const base = name === 'Health' ? a.health : a.stamina
  return Math.max(
    0,
    base + (a.conditions.length ? rollEffects(a.conditions, [name, 'Universal'], false).delta : 0)
  )
}
export const threshold = (a: Actor) => universal(a, 'Health') * 3
export const retention = (a: Actor) => Math.ceil(universal(a, 'Stamina') / 10)
export const defeated = (a: Actor) => a.defeated || a.damage >= threshold(a)
export function updateThreshold(a: Actor) {
  const limit = threshold(a)
  if (a.damage >= limit) {
    a.damage = limit
    a.defeated = true
    a.ap = 0
  } else if (a.damage === 0) a.defeated = false
}
type Roll = ReturnType<typeof resolveRoll> & {
  side: Unit
  payer: Unit
  skill: SkillId
  freeDefense?: boolean
  stunt?: Stunt
}
type Pending = {
  distance?: number
  selected?: string
  attack: Roll
  target: Unit
  defense?: Roll
  late?: boolean
  opposition?: Roll
  defenseResolved?: boolean
}
export type Entry = {
  side: Unit | null
  text: string
  kind: 'roll' | 'hit' | 'move' | 'guard' | 'turn' | 'note' | 'miss'
  value?: number
  attack?: { damage: Damage; target: Unit }
}
export type State = {
  seed: number
  builds?: Builds
  rng: number
  actors: [Actor, Actor]
  party: Partial<
    Record<IndependentId, { unit: Actor; deployed: boolean; grantedRound: number; removed: boolean }>
  >
  recovering?: IndependentId[]
  phase: Phase
  first: Side
  turn: Side
  round: number
  events: Entry[]
  removing?: Order
  pending?: Pending
  offer?: number
  flaw?: number
  commands: Command[]
}
function log(s: State, side: Entry['side'], text: string, kind: Entry['kind'] = 'note', value?: number) {
  s.events.push({ side, text, kind, value })
}
export function getActor(s: State, i: Unit) {
  return typeof i === 'string' ? s.party[i]!.unit : s.actors[i]
}
export function unitName(s: State, i: Unit) {
  return typeof i === 'string' ? independents[i].name : names[i]
}
export function bodyOf(s: State, id: IndependentId) {
  return s.builds?.allies[id] ?? independents[id]
}
export function generatedKit(s: State, id: Unit) {
  return id === 0 ? s.builds?.rowan : id === 1 ? s.builds?.frog : s.builds?.allies[id]
}
export function flawsFor(s: State) {
  return s.builds ? duelFlaws(s.builds.rowan.attacks) : flaws
}
export function skillOf(s: State, i: Unit, id: SkillId) {
  const kitForUnit = generatedKit(s, i)
  if (kitForUnit) {
    const skill =
      id === 'defend'
        ? kitForUnit.defend
        : id === 'oppose'
          ? kitForUnit.oppose
          : typeof id === 'number'
            ? actionsOf(kitForUnit)[id]
            : null
    if (!skill) throw Error('Unknown generated Skill')
    return skill
  }
  if (typeof id === 'number' || id === 'oppose') throw Error('No generated Skills')
  if (typeof i === 'number') return skills[id]
  const kit = independents[i]
  if (id === 'defend') return kit.defend
  if (kit.attackId !== id) throw Error('Skill not built for Independent')
  return kit.attack
}
export function rollMode(mode: number, lucky: boolean) {
  if (lucky) return mode === -1 ? 'ordinary' : 'advantage'
  return mode === 1 ? 'advantage' : mode === -1 ? 'disadvantage' : 'ordinary'
}
function roll(
  s: State,
  i: Unit,
  name: string,
  base: number,
  skill?: Skill,
  target: Unit = i,
  selected?: string
) {
  const a = getActor(s, i),
    raw = 1 + random(s, 100)
  const mods = modifiers(s, i, skill, target, name, selected)
  const total = skill ? base + mods.delta : Math.max(0, base + mods.delta)
  const lucky = !!skill?.lucky
  const up = lucky || mods.fortune.length > 0 || a.mode === 1
  const down = skill?.list.includes('Unlucky') || mods.misfortune.length > 0 || a.mode === -1
  const mode = up === down ? 'ordinary' : up ? 'advantage' : 'disadvantage'
  for (const c of mode === 'ordinary' ? [] : up ? mods.fortune : mods.misfortune)
    reduce(a.conditions, c.kind, nameOf(c), 1, 'self')
  a.mode = 0
  const r = resolveRoll(raw, total, mode)
  if (r.critical && !a.marks.includes(name)) a.marks.push(name)
  const swap =
    mode === 'ordinary' ? (lucky ? ' (Lucky cancels Disadvantage)' : '') : ` (${mode} from ${raw})`
  log(
    s,
    i,
    `${name} · ${total} − ${r.used}${swap} = ${r.degrees}${r.critical ? ' · Critical' : ''}`,
    'roll'
  )
  return r
}
export function firstSide(a: Actor, b: Actor, draw: () => number): Side {
  const order = a.initiative - b.initiative || universal(a, 'Stamina') - universal(b, 'Stamina')
  return order === 0 ? (draw() === 0 ? 0 : 1) : order > 0 ? 0 : 1
}
export function start(seed: number, choice: Choice = 0) {
  return restoreDuel(seed, choice)
}
export function restoreDuel(
  seed: number,
  choice?: Choice,
  fixed: readonly IndependentId[] = [],
  generator?: Generator
): State {
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw Error('Invalid seed')
  const s: State = {
    seed,
    rng: seed,
    actors: [actor(45, 55), actor(40, 60)],
    party: {},
    phase: 'deploy',
    first: 0,
    turn: 0,
    round: 1,
    events: [],
    commands: [],
  }
  if (choice !== undefined) {
    if (fixed.length) throw Error('Cannot change a generated build')
    const g = (s.builds = generate(seed, choice, generator))
    s.actors = [actor(g.rowan.health, g.rowan.stamina), actor(g.frog.health, g.frog.stamina)]
  } else {
    if (fixed.some((id) => !roster.includes(id))) throw Error('Unknown Independent Skill')
    sandboxBudget(fixed)
  }
  const ids = s.builds ? (Object.keys(s.builds.allies) as IndependentId[]) : fixed
  for (const id of ids)
    s.party[id] = {
      unit: actor(bodyOf(s, id).health, 0),
      deployed: true,
      removed: false,
      grantedRound: 0,
    }
  for (const id of [0, 1, ...partyIds(s)] as const) {
    const ally = typeof id === 'string' ? s.builds?.allies[id] : undefined
    if (ally?.flaws) {
      const actor = getActor(s, id)
      for (const [flawIndex, f] of ally.flaws.entries()) {
        const { condition } = conditionFromTag(f.bane, String(id))
        actor.conditions.push({
          ...condition,
          flawIndex,
          static: f.magnitude,
          magnitude: f.magnitude,
          permanent: f.tags.some((t) => t.id === 'flaw.permanent'),
          inactive: !flawActive(f.tags, recipient(s, id), false),
        })
      }
    }
    if (ally?.flaw) {
      const magnitude = ally.flaw.magnitude
      apply(getActor(s, id).conditions, {
        kind: 'Bane',
        label: 'Hinder X',
        x: ally.attacks[0].name,
        static: magnitude,
        magnitude,
      })
    }
    const p = generatedKit(s, id)?.passive
    if (p)
      apply(getActor(s, id).conditions, {
        ...effect(p.list[1], p.magnitude, 'Boon'),
        static: p.magnitude,
      })
  }
  for (const i of [0, 1] as const) {
    const a = s.actors[i]
    a.initiative = initiativeScore(roll(s, i, 'Stamina', a.stamina))
    log(s, i, `Initiative ${a.initiative}`)
  }
  const [a, b] = s.actors
  s.first = s.turn = firstSide(a, b, () => random(s, 2))
  log(s, null, names[s.first] + ' deploys first.', 'turn')
  return s
}
// Turn ownership never changes when the Independent acts. The resolving unit
// and the payer are kept on the roll, including during Critical decisions.
function currentRoll(p: Pending) {
  return p.opposition ?? p.defense ?? p.attack
}
export function decidingUnit(s: State): Unit {
  if (s.phase === 'move') return s.pending!.target
  if (s.phase === 'remove') return s.removing!.source
  if (s.phase === 'counter' || s.phase === 'counterLate') return 0
  if (s.phase === 'critical' || s.phase === 'loss') return currentRoll(s.pending!).side
  if (s.phase === 'react' || s.phase === 'late') return s.pending!.target
  return s.phase === 'turn' || s.phase === 'deploy' ? s.turn : 0
}
export function controller(s: State): Side {
  return decidingUnit(s) === 1 ? 1 : 0
}
export function partyIds(s: State) {
  return Object.keys(s.party) as IndependentId[]
}
export function present(s: State, id: IndependentId) {
  const c = s.party[id]
  return !!c?.deployed && !c.removed
}
export function onField(s: State) {
  return partyIds(s).filter((id) => present(s, id))
}
export function pools(s: State, id: Unit): Pool[] {
  if (typeof id === 'number' || !present(s, id)) return []
  const a = getActor(s, id)
  if (defeated(a)) return []
  const kit = bodyOf(s, id)
  const parent = s.actors[0]
  return payers(1, kit.autonomous ? a.ap : 0, !defeated(parent) ? parent.ap : 0, kit.directed).map(
    (p) => (p.own ? 'own' : 'shared')
  )
}
function grant(s: State, id: IndependentId) {
  const c = s.party[id]!
  if (!present(s, id) || c.grantedRound === s.round || defeated(c.unit)) return
  const { autonomous } = bodyOf(s, id)
  if (!autonomous) return
  c.unit.ap = autonomous
  c.grantedRound = s.round
  log(s, id, `Autonomous · +${autonomous} AP`)
}
function deployIndependent(s: State, id: IndependentId) {
  const c = s.party[id]!
  c.unit.zone = s.actors[0].zone
  c.deployed = true
  log(s, id, `Deployed in Zone ${c.unit.zone}.`, 'move')
  // Deployment grants are separate from start-of-turn effects.
  grant(s, id)
}
function recover(s: State, id: IndependentId) {
  const c = s.party[id]!
  const r = roll(s, id, independents[id].name, c.unit.health)
  if (r.critical && r.degrees < 0) {
    c.removed = true
    log(s, id, 'Critical Failure · removed for this combat.')
  } else if (r.critical && r.degrees > 0) {
    const healed = Math.max(0, r.degrees + adjustment(c.unit.conditions, 'Recover', 'Recover', true))
    c.unit.damage = Math.max(0, c.unit.damage - healed)
    c.unit.defeated = c.unit.damage >= threshold(c.unit)
    log(s, id, c.unit.defeated ? 'Still Defeated.' : `Recovered · ${healed} Damage removed.`)
    grant(s, id)
  } else log(s, id, 'Still Defeated.')
  notifyFlaws(s, id, [
    { type: 'use', labels: ['Health'] },
    { type: 'resolve', labels: ['Health'], success: r.degrees >= 0 },
  ])
}
export function summons(s: State): { id: IndependentId; cmd: Command }[] {
  if (s.turn !== 0 || (s.phase !== 'deploy' && s.phase !== 'turn')) return []
  const ids = partyIds(s)
  return ids
    .filter((id) => bodyOf(s, id).summon && !s.party[id]!.removed)
    .map((id) => {
      const action = s.party[id]!.deployed ? 'withdraw' : 'summon'
      return { id, cmd: ids.length === 1 ? action : `${action}:${id}` }
    })
}

// SRD Skill Costs and Restriction Tags. Uses belong to the acting Skill, never its payer.
export function actionsOf(kit: { attacks: Skill[]; bolster?: Skill; utility?: Skill[] }) {
  return [...kit.attacks, ...(kit.bolster ? [kit.bolster] : []), ...(kit.utility ?? [])]
}
function modifiers(
  s: State,
  id: Unit,
  k: Skill | undefined,
  target: Unit,
  name: string,
  selected?: string
) {
  return rollEffects(
    getActor(s, id).conditions,
    [name, ...(k?.list ?? (typeof id === 'string' ? ['Health', 'Independent'] : ['Universal']))],
    target !== id,
    s.round === 1 && name === 'Stamina',
    k?.list.includes('Remove Hinder Attack') ? 'Hinder Attack' : selected
  )
}
export function adjustedTotal(s: State, id: Unit, k: Skill, target: Unit = id) {
  return k.total + modifiers(s, id, k, target, k.name).delta
}
export function restriction(s: State, source: Unit, index: number, target: Unit) {
  const a = getActor(s, source),
    usage = a.uses[index]
  const k = skillOf(s, source, index)
  if (k.list.includes('Remove Bane') && !active(a.conditions).some((c) => c.kind === 'Bane'))
    return 'No Bane'
  for (const tag of k.list) {
    const affected = tag.startsWith('If Target ') ? getActor(s, target) : a
    if (blockedByDamage(tag, affected.damage, threshold(affected), defeated(affected)))
      return 'Requires [' + tag + ']'
    const reason = usageBlock(
      tag.endsWith(' Charges') ? 'N Charges' : tag,
      s.round,
      usage,
      parseInt(tag)
    )
    if (reason) return reason
  }
}
export function usedSkill(s: State, r: Roll) {
  const k = skillOf(s, r.side, r.skill)
  return r.stunt ? stunted(k, r.stunt) : k
}
type Order = {
  stunt?: Stunt
  cmd: Command
  source: Unit
  payer: Unit
  action: SkillId | 'left' | 'right'
  target: Unit
}
export function orders(s: State) {
  return enumerate(s)
}
function enumerate(s: State, includeStunts = false): Order[] {
  const out: Order[] = []
  const multiple = partyIds(s).length > 1
  const targets: Unit[] = [0, 1, ...onField(s)]
  function add(source: Unit, payer: Unit, action: Order['action'], target: Unit) {
    if (typeof action === 'number' || action === 'strike' || action === 'fire') {
      const distance = Math.abs(getActor(s, source).zone - getActor(s, target).zone)
      if (typeof action === 'number' && restriction(s, source, action, target)) return
      const k = skillOf(s, source, action)
      const valid = inRange(k.list, distance, target === source)
      if (includeStunts && k.list.includes('Attack')) {
        for (const stunt of stunts) {
          if (!canStunt(k, stunt) || (!valid && stunt !== 'Any')) continue
          out.push({
            cmd: `stunt:${source}:${payer}:${target}:${action}:${stunt}`,
            source,
            payer,
            action,
            target,
            stunt,
          })
        }
      }
      if (!valid) return
    }
    if (typeof action === 'number') {
      out.push({ cmd: `use:${source}:${payer}:${target}:${action}`, source, payer, action, target })
      return
    }
    if (action === 'oppose') {
      out.push({ cmd: 'oppose', source, payer, action, target })
      return
    }
    let verb: Paid = action
    if (action === 'strike' || action === 'fire') {
      if (source === target) verb = action === 'strike' ? 'selfStrike' : 'selfFire'
      else if (typeof target === 'string' || (typeof source === 'string' && target === 0))
        verb = action === 'strike' ? 'allyStrike' : 'allyFire'
    }
    // Keep revision 1 and 2 command streams stable for existing duels.
    const cmd: Command =
      multiple && (typeof source === 'string' || typeof target === 'string')
        ? `act:${source}:${payer}:${target}:${action}`
        : typeof source === 'string'
          ? `${payer === source ? 'own' : 'shared'}:${verb}`
          : verb
    out.push({ cmd, source, payer, action, target })
  }
  function from(source: Unit) {
    const actor = getActor(s, source)
    if ((s.phase === 'react' || s.phase === 'late') && freeDefense(s, source))
      out.push({ cmd: 'free-defend', source, payer: source, target: source, action: 'defend' })
    const payers: Unit[] =
      typeof source === 'string'
        ? pools(s, source).map((p) => (p === 'own' ? source : 0))
        : actor.ap > 0
          ? [source]
          : []
    for (const payer of payers) {
      if (s.phase === 'react' || s.phase === 'late') {
        add(source, payer, 'defend', source)
        continue
      }
      const kit = typeof source === 'string' ? bodyOf(s, source) : null
      const generated = generatedKit(s, source)
      if (!kit?.anchored && !kit?.stationary) {
        if (actor.zone > 1) add(source, payer, 'left', source)
        if (actor.zone < 5) add(source, payer, 'right', source)
      }
      for (const target of targets) {
        if (generated) actionsOf(generated).forEach((_, index) => add(source, payer, index, target))
        else if (typeof source === 'string') add(source, payer, independents[source].attackId, target)
        else {
          add(source, payer, 'strike', target)
          add(source, payer, 'fire', target)
        }
      }
    }
  }
  if (s.phase === 'turn') {
    from(s.turn)
    if (s.turn === 0) onField(s).forEach(from)
  } else if (s.phase === 'react' || s.phase === 'late') from(s.pending!.target)
  else if (s.phase === 'counter' || s.phase === 'counterLate')
    add(0, 0, 'oppose', s.pending!.defense!.side)
  return out
}
export function legal(s: State): Command[] {
  switch (s.phase) {
    case 'remove':
      return active(getActor(s, s.removing!.source).conditions)
        .filter((c) => c.kind === 'Bane')
        .map((c) => ('remove:' + nameOf(c)) as Command)
    case 'move':
      return zones
        .filter((z) => Math.abs(getActor(s, s.pending!.target).zone - z) <= s.pending!.distance!)
        .map(zoneCmd)
    case 'deploy': {
      const list: Command[] = zones.filter((z) => z !== s.actors[other(s.turn)].zone).map(zoneCmd)
      if (s.turn === 0) {
        list.push(...summons(s).map((x) => x.cmd))
      }
      return list
    }
    case 'recover':
      return s.recovering!.map((id) => `recover:${id}` as const)
    case 'counter':
    case 'counterLate':
    case 'react':
    case 'late':
      return [...orders(s).map((o) => o.cmd), 'pass']
    case 'critical':
      return ['double', 'free', 'flair', 'narrative']
    case 'loss':
      return ['lose-own', 'lose-shared']
    case 'defeat':
      return ['accept', 'death']
    case 'turn': {
      const list: Command[] = ['end', ...orders(s).map((o) => o.cmd)]
      list.push(...summons(s).map((x) => x.cmd))
      return list
    }
    default:
      return []
  }
}

function recipient(s: State, id: Unit) {
  const a = getActor(s, id)
  return {
    id: String(id),
    conditions: a.conditions,
    damage: a.damage,
    threshold: threshold(a),
    defeated: defeated(a),
    zone: a.zone,
    allied: id !== 1,
  }
}
// The generated Independent owns its Flaws directly. Growth affects subsequent
// events, never the Final Degrees that caused the increase.
function notifyFlaws(s: State, id: Unit, events: Notice[] = [], silent = false) {
  if (typeof id !== 'string') return
  const flaws = s.builds?.allies[id]?.flaws
  if (!flaws || (!silent && !present(s, id))) return
  const changes = flawNotices(flaws, recipient(s, id), events)
  if (silent) return
  for (const { flaw, before, after, applied } of changes) {
    const name = boundLabel(flaw.bane)
    const status = applied ? 'active' : before === after ? 'inactive' : '+' + (after - before)
    log(s, id, flaw.name + ' · ' + name + ' ' + after + ' · ' + status)
    if (applied && flaw.bane.id === 'bane.recurring-x' && after > 0)
      recurring(s, id, String(flaw.bane.x), after)
  }
}
function recurring(s: State, id: IndependentId, label: string, initial: number) {
  const a = getActor(s, id)
  const { final, success } = outcome(
    a.conditions,
    { initial, critical: false, opposition: [], support: [], own: false, tags: [] },
    { kind: 'Damage', label }
  )
  if (success) {
    a.damage = Math.min(threshold(a), a.damage + final)
    updateThreshold(a)
  }
  log(
    s,
    id,
    'Recurring ' + label + ' · ' + (success ? final + ' Damage' : 'no effect'),
    success ? 'hit' : 'miss',
    success ? final : 0
  )
  notifyFlaws(s, id, [{ type: 'receive', kind: 'Damage', labels: [label], success }])
}
function pulse(s: State, id: Unit, degrees: number) {
  const a = getActor(s, id)
  const amount = Math.min(
    a.damage,
    Math.max(0, degrees + adjustment(a.conditions, 'Recover', 'Recover', true, false))
  )
  a.damage -= amount
  if (amount) log(s, id, 'Regenerate · Damage Value reduced by ' + amount)
}
function beginTurn(s: State) {
  s.actors[s.turn].freeDefenseUsed = false
  for (const p of startPulses(s.actors[s.turn].conditions))
    if (p.effect === 'Recover') pulse(s, s.turn, p.degrees)
  if (s.turn === 0) {
    const waiting: IndependentId[] = []
    for (const id of partyIds(s)) {
      const unit = getActor(s, id)
      unit.ap = 0
      if (!present(s, id)) continue
      const alreadyDefeated = defeated(unit)
      for (const p of startPulses(unit.conditions))
        if (p.effect === 'Damage') recurring(s, id, p.x!, p.degrees)
      if (alreadyDefeated) waiting.push(id)
      else grant(s, id)
    }
    if (waiting.length > 1) {
      s.phase = 'recover'
      s.recovering = waiting
      return
    }
    if (waiting.length) recover(s, waiting[0])
  }
  rollStamina(s)
}
function rollStamina(s: State) {
  const i = s.turn,
    a = s.actors[i]
  const r = roll(s, i, 'Stamina', a.stamina)
  const gain = staminaActionPoints(r.degrees >= 0, r.critical, r.degrees)
  a.ap += gain
  if (r.critical && r.degrees < 0) a.mode = -1
  s.phase = 'turn'
  log(s, i, `Round ${s.round} · +${gain} AP${a.mode === -1 ? ' · Disadvantage next roll' : ''}`, 'turn')
}
export function failure(remaining: number) {
  return remaining > 0 ? 'ap' : 'disadvantage'
}
export function finalDegrees(attack: number, defense: number, critical: boolean) {
  return degrees(attack, critical, [defense], 0, []).final
}
function close(s: State) {
  s.pending = undefined
  if (defeated(s.actors[0])) {
    s.phase = 'defeat'
    s.offer = random(s, flaws.length)
    log(s, 0, 'Defeated · choose your fate.')
  } else if (defeated(s.actors[1])) {
    s.phase = 'won'
    log(s, 1, 'Defeated · removed from combat.')
  } else s.phase = 'turn'
  if (s.phase !== 'turn')
    for (const id of [0, 1, ...partyIds(s)] as const) {
      const actor = getActor(s, id)
      actor.conditions = resetScene(actor.conditions)
      actor.uses = {}
      notifyFlaws(s, id, [], true)
      updateThreshold(actor)
    }
}
function effect(t: Tag, magnitude: number, kind: Condition['kind']): Condition {
  const { condition } = conditionFromTag(binding(t), '')
  if (condition.kind !== kind) throw Error('Invalid condition source')
  return { ...condition, magnitude }
}
function result(s: State, p: Pending, effect: Effect) {
  const r = p.attack,
    k = usedSkill(s, r)
  return outcome(
    getActor(s, p.target).conditions,
    {
      initial: r.degrees,
      critical: r.critical,
      opposition: [p.defense?.degrees ?? 0],
      support: [],
      own: r.side === p.target,
      tags: k.list,
    },
    effect
  )
}
function applyEffects(s: State, p: Pending, kind: Condition['kind']) {
  const notices: Notice[] = []
  const k = usedSkill(s, p.attack)
  const all = getActor(s, p.target).conditions
  for (const t of k.list.filter((t) => (kind === 'Boon' ? boons : banes).includes(t))) {
    const { success, final } = result(s, p, { kind, condition: effect(t, 0, kind) })
    notices.push({ type: 'receive', kind, labels: [t], success })
    if (!success || final <= 0) {
      log(s, p.target, t + ' · no effect')
      continue
    }
    for (const p0 of apply(all, effect(t, Math.ceil(final / 5), kind)))
      if (p0.effect === 'Recover') pulse(s, p.target, p0.degrees)
    log(s, p.target, t + ' · Magnitude ' + active(all).find((c) => nameOf(c) === t)?.magnitude)
  }
  return notices
}
function resolve(s: State) {
  const p = s.pending!,
    a = p.attack,
    b = getActor(s, p.target)
  const k = usedSkill(s, a)
  const { final, success } = result(s, p, { kind: 'Damage', label: k.damage })
  const incoming = applyEffects(s, p, 'Bane')
  updateThreshold(b)
  if (!success) log(s, p.target, `No hit · ${final} Final Degrees`, 'miss')
  else {
    b.damage = Math.min(threshold(b), b.damage + final)
    log(
      s,
      p.target,
      `${final} ${skillOf(s, a.side, a.skill).damage} Damage · ${b.damage}/${threshold(b)}`,
      'hit',
      final
    )
    updateThreshold(b)
  }
  incoming.push({ type: 'receive', kind: 'Damage', labels: [k.damage], success })
  const resolved: Notice = {
    type: 'resolve',
    labels: [k.name, ...k.list],
    success: incoming.some((n) => n.success),
  }
  if (p.target === a.side) incoming.push(resolved)
  else notifyFlaws(s, a.side, [resolved])
  notifyFlaws(s, p.target, incoming)
  if (defeated(b) && typeof p.target === 'string') log(s, p.target, 'Defeated · Health roll next turn.')
  // A passed window can reopen once after resolution. Defend cannot rewind it.
  if (!p.defense && canDefend(s, p)) s.phase = 'late'
  else close(s)
}
function freeDefense(s: State, id: Unit) {
  if (typeof id !== 'number' || defeated(s.actors[id])) return false
  const tags = skillOf(s, id, 'defend').list
  return tags.includes('Innate') || (tags.includes('1 Free') && !s.actors[id].freeDefenseUsed)
}
function canDefend(s: State, p: Pending) {
  const k = usedSkill(s, p.attack)
  const e: Event = {
    kind: 'Action',
    tags: k.list,
    source: String(p.attack.side),
    targets: [String(p.target)],
    effects: [{ kind: 'Damage', label: k.damage }],
    initial: p.attack.degrees,
  }
  if (s.builds && !generatedKit(s, p.target)?.defend) return false
  const guard = skillOf(s, p.target, 'defend')
  return (
    triggers(guard.list.includes('On Damage') ? 'On Damage' : 'On Attack', e) &&
    reactionTarget(e, guard.list, String(p.target), String(p.target)) &&
    (typeof p.target === 'string'
      ? pools(s, p.target).length > 0
      : s.actors[p.target].ap > 0 || freeDefense(s, p.target))
  )
}
function pay(s: State, r: Roll, choice?: Critical) {
  const a = getActor(s, r.side)
  const cost = choice === 'free' || r.freeDefense ? 0 : 1
  if (r.freeDefense) {
    const innate = usedSkill(s, r).list.includes('Innate')
    if (!innate) a.freeDefenseUsed = true
    log(s, r.side, innate ? 'Defend · [Innate]' : 'Defend · [1 Free]')
  }
  if (choice) {
    if (choice === 'double') r.degrees *= 2
    if (choice === 'flair') a.mode = 1
    log(
      s,
      r.side,
      {
        double: `Doubled to ${r.degrees}`,
        free: 'No AP spent',
        flair: 'Advantage next roll',
        narrative: 'Ignore narrative consequences',
      }[choice]
    )
  }
  const id = r.skill,
    side = r.side
  if (typeof id === 'number') {
    const skill = skillOf(s, side, id)
    const charges = skill.list.find((t) => t.endsWith(' Charges'))
    if (charges || skill.list.includes('Cooldown 1') || skill.list.includes('Cooldown 2')) {
      const a = getActor(s, side)
      a.uses[id] = { round: s.round, count: (a.uses[id]?.count ?? 0) + 1 }
      if (charges)
        log(
          s,
          side,
          skill.name + ' [' + charges + '] · ' + (parseInt(charges) - a.uses[id].count) + ' remaining'
        )
    }
  }
  getActor(s, r.payer).ap -= cost
  if (cost && typeof r.side === 'string') log(s, r.side, `1 AP from ${unitName(s, r.payer)}.`)
  if (r.critical && r.degrees < 0) {
    const remaining = typeof r.side === 'string' ? pools(s, r.side) : a.ap > 0 ? ['own'] : []
    if (remaining.length === 2) {
      s.phase = 'loss'
      return
    }
    if (failure(remaining.length) === 'ap') {
      const loser = remaining[0] === 'shared' ? 0 : r.side
      getActor(s, loser).ap--
      log(s, loser, 'Critical Failure · lost 1 extra AP')
    } else {
      a.mode = -1
      log(s, r.side, 'Critical Failure · Disadvantage next roll')
    }
  }
  afterPayment(s, r)
}
function afterPayment(s: State, r: Roll) {
  const p = s.pending!
  if (p.opposition) {
    if (!p.defenseResolved) resolveDefense(s, p)
    finishDefense(s, p)
  } else if (p.defense) {
    // One supported [On Defend] Skill, owned by Rowan. The defender is both
    // initiator and recipient of [Self Only]. No supported Tag triggers on Oppose.
    const counter = s.builds?.rowan.oppose
    if (
      counter &&
      s.actors[0].ap > 0 &&
      !usedSkill(s, r).list.includes('Unopposable') &&
      counter.range.includes(Math.abs(s.actors[0].zone - getActor(s, r.side).zone))
    ) {
      s.phase = 'counter'
      return
    }
    resolveDefense(s, p)
    finishDefense(s, p)
  } else if (usedSkill(s, r).list.includes('Self')) {
    const k = usedSkill(s, r),
      a = getActor(s, p.target)
    if (k.list.includes('Bolster')) applyEffects(s, p, 'Boon')
    else if (k.list.includes('Move')) {
      const { success, final } = result(s, p, { kind: 'Move', destination: a.zone })
      if (success && final > 0) {
        s.phase = 'move'
        p.distance = Math.ceil(final / 25)
        return
      }
      log(s, p.target, 'Move · no movement')
    } else if (k.list.includes('Recover')) {
      const { final, success } = result(s, p, { kind: 'Recover' })
      const amount = success ? Math.min(a.damage, final) : 0
      a.damage -= amount
      log(s, p.target, 'Recover · Damage Value reduced by ' + amount)
    } else {
      const selected = p.selected ?? 'Hinder Attack'
      const { final, success } = result(s, p, {
        kind: 'Remove',
        selected: { kind: 'Bane', name: selected },
      })
      if (success) reduce(a.conditions, 'Bane', selected, Math.ceil(final / 5))
      log(
        s,
        p.target,
        'Remove ' +
          selected +
          ' · Magnitude ' +
          (active(a.conditions).find((c) => nameOf(c) === selected)?.magnitude ?? 0)
      )
    }
    close(s)
  } else if (canDefend(s, p)) {
    s.phase = 'react'
    // Only a single self-only guard per target is admitted by this builder.
    if (skillOf(s, p.target, 'defend').list.includes('Automatic')) {
      const order = orders(s).find((o) => o.cmd === 'free-defend')
      if (!order) throw Error('Automatic Defend needs Innate')
      execute(s, order)
    }
  } else resolve(s)
}
function resolveDefense(s: State, p: Pending) {
  const r = p.defense!
  const opp = p.opposition
  if (opp)
    opp.degrees = degrees(
      opp.degrees,
      opp.critical,
      [],
      adjustment(getActor(s, r.side).conditions, 'Other', 'Oppose', opp.side === r.side),
      []
    ).final
  r.degrees = finalDegrees(r.degrees, opp?.degrees ?? 0, r.critical)
  p.defenseResolved = true
  log(
    s,
    r.side,
    p.late ? 'Late Defend · no effect' : `Defend · ${Math.max(0, r.degrees)} opposition`,
    'guard'
  )
}
function finishDefense(s: State, p: Pending) {
  if (p.late) close(s)
  else resolve(s)
}
function execute(s: State, order: Order, selected?: string) {
  const { source: side, action: id, target, payer } = order
  if (id === 'left' || id === 'right') {
    const a = getActor(s, side)
    const distance = move(a.conditions, id === 'left' ? -1 : 1)
    a.zone += distance
    getActor(s, payer).ap--
    if (side === 0)
      for (const id of onField(s)) if (bodyOf(s, id).anchored) getActor(s, id).zone = a.zone
    log(
      s,
      side,
      !distance
        ? 'Immobile · movement prevented · −1 AP'
        : `Moved to Zone ${a.zone} · −1 AP${payer === side ? '' : ' from Rowan'}`,
      'move'
    )
    return
  }
  const base = skillOf(s, side, id)
  const skill = order.stunt ? stunted(base, order.stunt) : base
  if (skill.list.includes('Remove Bane') && !selected) {
    s.phase = 'remove'
    s.removing = order
    return
  }
  if (order.stunt)
    log(s, side, 'Skill Stunting · [' + order.stunt + '] · −' + (base.total - skill.total))
  const r: Roll = {
    ...roll(s, side, skill.name, skill.total, skill, target, selected),
    side,
    payer,
    skill: id,
  }
  if (order.cmd === 'free-defend') r.freeDefense = true
  if (order.stunt) r.stunt = order.stunt
  const entry = s.events.at(-1)!
  if (id === 'oppose') s.pending!.opposition = r
  else if (skill.reaction) {
    s.pending!.defense = r
    s.pending!.late = s.phase === 'late'
  } else {
    s.pending = { attack: r, target }
    if (selected) s.pending.selected = selected
    if (skill.list.includes('Attack')) entry.attack = { damage: skill.damage, target }
  }
  notifyFlaws(s, side, [{ type: 'use', labels: [skill.name, ...skill.list] }])
  if (r.critical && r.degrees >= 0) s.phase = 'critical'
  else pay(s, r)
}
export function step(prev: State, cmd: Command): State {
  return transition(prev, cmd, false)
}
// Old saves are command histories. Only their pre-v3 builds can replay a Stunt.
export function restoreCommand(prev: State, cmd: Command) {
  return transition(
    prev,
    cmd,
    prev.builds?.generator !== generatorVersion &&
      prev.builds?.generator !== 'bellwater-3' &&
      cmd.startsWith('stunt:')
  )
}
function transition(prev: State, cmd: Command, historical: boolean) {
  const order = enumerate(prev, historical).find((o) => o.cmd === cmd)
  if (!(historical && order?.stunt) && !legal(prev).includes(cmd))
    throw Error(`Illegal ${cmd} in ${prev.phase}`)
  const s: State = {
    ...prev,
    actors: structuredClone(prev.actors),
    party: structuredClone(prev.party),
    pending: structuredClone(prev.pending),
    events: prev.events.slice(),
    commands: [...prev.commands, cmd],
  }
  const i = controller(s),
    a = s.actors[i]

  if (order) {
    execute(s, order)
    return s
  }
  const summon = summons(s).find((x) => x.cmd === cmd)
  if (summon) {
    const id = summon.id
    const c = s.party[id]!
    c.deployed = !c.deployed
    if (s.phase === 'turn') {
      if (c.deployed) deployIndependent(s, id)
      else log(s, id, 'Withdrawn · effects suspended.')
    }
    return s
  }
  switch (s.phase) {
    case 'remove': {
      const order = s.removing!
      delete s.removing
      s.phase = 'turn'
      execute(s, order, cmd.slice(7))
      break
    }
    case 'move': {
      const id = s.pending!.target,
        actor = getActor(s, id)
      const requested = Number(cmd.at(-1)) - actor.zone
      const actual = move(actor.conditions, requested)
      actor.zone += actual
      if (id === 0)
        for (const unit of onField(s)) if (bodyOf(s, unit).anchored) getActor(s, unit).zone = actor.zone
      log(s, id, 'Move · Zone ' + actor.zone + (actual !== requested ? ' · Immobile' : ''), 'move')
      close(s)
      break
    }
    case 'recover': {
      const id = cmd.slice(8) as IndependentId
      recover(s, id)
      const remaining = s.recovering!.filter((x) => x !== id)
      if (remaining.length === 1) {
        recover(s, remaining[0])
        delete s.recovering
        rollStamina(s)
      } else s.recovering = remaining
      break
    }
    case 'deploy':
      a.zone = Number(cmd.at(-1))
      log(s, i, `Deployed in Zone ${a.zone}.`, 'move')
      if (i === 0) for (const id of onField(s)) deployIndependent(s, id)
      s.turn = other(i)
      if (s.turn === s.first) {
        s.round = 3
        log(s, null, 'Surprise · no ambush.', 'turn')
        beginTurn(s)
      }
      break
    case 'turn':
      if (cmd === 'end') {
        const kept = Math.min(retention(a), a.ap)
        log(s, i, `Turn ended · kept ${kept} AP.`)
        a.ap = kept
        s.turn = other(i)
        if (s.turn === s.first) s.round++
        beginTurn(s)
      }
      break
    case 'counter':
      resolveDefense(s, s.pending!)
      s.phase = 'counterLate'
      break
    case 'counterLate':
      finishDefense(s, s.pending!)
      break
    case 'react':
    case 'late':
      log(s, decidingUnit(s), 'Passed Reaction.')
      if (s.phase === 'react') resolve(s)
      else close(s)
      break
    case 'loss': {
      const loser = cmd === 'lose-own' ? decidingUnit(s) : 0
      getActor(s, loser).ap--
      log(s, loser, 'Critical Failure · lost 1 extra AP')
      afterPayment(s, currentRoll(s.pending!))
      break
    }
    case 'critical':
      pay(s, currentRoll(s.pending!), cmd as Critical)
      break
    case 'defeat':
      s.phase = cmd === 'accept' ? 'survived' : 'dead'
      if (cmd === 'accept') s.flaw = s.offer
      log(s, 0, cmd === 'accept' ? 'Survived · ' + flaws[s.flaw!].name : 'Run ended.')
  }
  return s
}

export function ai(s: State): Command {
  const opts = legal(s),
    i = controller(s),
    a = s.actors[i],
    b = s.actors[other(i)]
  switch (s.phase) {
    case 'remove':
      return opts[0]
    case 'move':
      return opts.sort((x, y) => Math.abs(+x.at(-1)! - b.zone) - Math.abs(+y.at(-1)! - b.zone))[0]
    case 'deploy':
      return opts.includes('zone4') ? 'zone4' : 'zone5'
    case 'loss':
      return 'lose-own'
    case 'critical':
      return 'double'
    case 'counter':
      return s.pending!.defense!.degrees > 0 ? 'oppose' : 'pass'
    case 'counterLate':
    case 'late':
      return 'pass'
    case 'react':
      return s.pending!.attack.degrees > 0 ? opts[0] : 'pass'
    case 'defeat':
      return 'accept'
    case 'recover':
      return opts[0]
    case 'turn': {
      const actions = orders(s)
      if (s.builds) {
        if (
          a.ap > 1 &&
          !active(a.conditions).some((c) => c.kind === 'Boon' && c.static === undefined) &&
          generatedKit(s, i)?.bolster
        ) {
          const boost = actions.find(
            (o) =>
              o.source === i &&
              typeof o.action === 'number' &&
              skillOf(s, i, o.action).list.includes('Bolster')
          )
          if (boost) return boost.cmd
        }
        const candidates = actions.filter(
          (o) =>
            typeof o.action === 'number' &&
            (i === 0 ? o.target === 1 : o.target !== 1 && !defeated(getActor(s, o.target)))
        )
        const score = (o: Order) => {
          const k = skillOf(s, o.source, o.action as number)
          const total = adjustedTotal(s, o.source, k, o.target)
          const expected = k.list.includes('Minimal')
            ? Math.min(1, total)
            : k.list.includes('Weak')
              ? total / 2
              : total
          return (
            expected +
            (k.lucky ? 10 : k.list.includes('Unlucky') ? -10 : 0) +
            (typeof o.payer === 'string' ? 100 : 0)
          )
        }
        candidates.sort((x, y) => score(y) - score(x))
        const best = candidates[0]
        // Close distance when repeated low-total or [Minimal] rolls stall a duel.
        if (
          s.builds.generator !== 'bellwater-1' &&
          best &&
          a.ap > 1 &&
          a.zone !== b.zone &&
          score(best) < 20 &&
          generatedKit(s, i)!.attacks.some(
            (k) => k.range.includes(0) && adjustedTotal(s, i, k, other(i)) > score(best)
          )
        )
          return a.zone < b.zone ? 'right' : 'left'
        if (best && (typeof best.payer === 'string' || a.ap > 1 || b.ap > 0)) return best.cmd
        if (a.ap > 1 && a.zone !== b.zone) return a.zone < b.zone ? 'right' : 'left'
        return 'end'
      }
      if (i === 0) {
        const free = actions.find(
          (o) => typeof o.source === 'string' && o.source === o.payer && o.target === 1
        )
        if (free) return free.cmd
      }
      if (a.ap <= 1 && b.ap === 0) return 'end'
      if (i === 0) {
        const melee = actions.find(
          (o) => typeof o.source === 'string' && o.action === 'strike' && o.target === 1
        )
        if (melee) return melee.cmd
        const move = actions.find((o) => {
          if (typeof o.source !== 'string') return false
          const zone = getActor(s, o.source).zone
          return zone !== b.zone && o.action === (zone < b.zone ? 'right' : 'left')
        })
        if (a.ap > 1 && move) return move.cmd
      } else {
        const distance = (id: Unit) => Math.abs(a.zone - getActor(s, id).zone)
        const targets = onField(s)
          .filter((id) => {
            const u = getActor(s, id)
            return !defeated(u) && distance(id) <= distance(0)
          })
          .sort((x, y) => distance(x) - distance(y))
        for (const target of targets) {
          const attack = actions.find((o) => o.target === target)
          if (attack) return attack.cmd
        }
      }
      if (opts.includes('strike')) return 'strike'
      if (opts.includes('fire')) return 'fire'
      if (a.ap > 1) return a.zone < b.zone ? 'right' : 'left'
      return 'end'
    }
    default:
      throw Error('Duel finished')
  }
}
export function replay(seed: number, commands: Command[], choice?: Choice) {
  return commands.reduce(step, start(seed, choice))
}

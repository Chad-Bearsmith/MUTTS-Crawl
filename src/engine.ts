import { random } from './random.ts'
import { resolveRoll, initiativeScore, staminaActionPoints } from './dice.ts'
import { generate, type Builds, type Choice } from './generation.ts'
import { skills, flaws, names, duelFlaws, type Damage } from './skills.ts'

import { companions, roster, sandboxBudget, type CompanionId, type Lineup } from './independent.ts'

export type Side = 0 | 1
export type Unit = Side | CompanionId
export type Pool = 'own' | 'shared'
type Paid =
  'left' | 'right' | 'defend' | 'strike' | 'fire' | 'selfStrike' | 'selfFire' | 'allyFire' | 'allyStrike'
type Attack = 'strike' | 'fire'
type SkillId = Attack | 'defend' | number
type Critical = 'double' | 'free' | 'flair' | 'narrative'
type Phase =
  | 'recover'
  | 'loss'
  | 'deploy'
  | 'turn'
  | 'critical'
  | 'react'
  | 'late'
  | 'defeat'
  | 'dead'
  | 'survived'
  | 'won'
export type Command =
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
  | `bring:${Lineup}`
  | `toggle:${CompanionId}`
  | `recover:${CompanionId}`
  | `${'summon' | 'withdraw'}:${CompanionId}`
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
  return { health, stamina, damage: 0, zone: 0, ap: 0, mode: 0, initiative: 0, marks: [] as string[] }
}
type Actor = ReturnType<typeof actor>
export const threshold = (a: Actor) => a.health * 3
export const retention = (a: Actor) => Math.ceil(a.stamina / 10)
type Roll = ReturnType<typeof resolveRoll> & { side: Unit; payer: Unit; skill: SkillId }
type Pending = { attack: Roll; target: Unit; defense?: Roll; late?: boolean }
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
    Record<CompanionId, { unit: Actor; deployed: boolean; grantedRound: number; removed: boolean }>
  >
  recovering?: CompanionId[]
  phase: Phase
  first: Side
  turn: Side
  round: number
  events: Entry[]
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
  return typeof i === 'string' ? companions[i].name : names[i]
}
export function bodyOf(s: State, id: CompanionId) {
  return s.builds?.allies[id] ?? companions[id]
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
      id === 'defend' ? kitForUnit.defend : typeof id === 'number' ? kitForUnit.attacks[id] : null
    if (!skill) throw Error('Unknown generated Skill')
    return skill
  }
  if (typeof id === 'number') throw Error('No generated Skills')
  if (typeof i === 'number') return skills[id]
  const kit = companions[i]
  if (id === 'defend') return kit.defend
  if (kit.attackId !== id) throw Error('Skill not built for Independent')
  return kit.attack
}
export function rollMode(mode: number, lucky: boolean) {
  if (lucky) return mode === -1 ? 'ordinary' : 'advantage'
  return mode === 1 ? 'advantage' : mode === -1 ? 'disadvantage' : 'ordinary'
}
function roll(s: State, i: Unit, name: string, total: number, lucky = false) {
  const a = getActor(s, i),
    raw = 1 + random(s, 100)
  const mode = rollMode(a.mode, lucky)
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
  const order = a.initiative - b.initiative || a.stamina - b.stamina
  return order === 0 ? (draw() === 0 ? 0 : 1) : order > 0 ? 0 : 1
}
export function start(seed: number, choice?: Choice): State {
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
    const g = (s.builds = generate(seed, choice))
    s.actors = [actor(g.rowan.health, g.rowan.stamina), actor(g.frog.health, g.frog.stamina)]
    for (const [id, kit] of Object.entries(g.allies)) {
      s.party[id as CompanionId] = {
        unit: actor(kit.health, 0),
        deployed: true,
        removed: false,
        grantedRound: 0,
      }
    }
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
export function decidingUnit(s: State): Unit {
  if (s.phase === 'critical' || s.phase === 'loss') return (s.pending!.defense ?? s.pending!.attack).side
  if (s.phase === 'react' || s.phase === 'late') return s.pending!.target
  return s.phase === 'turn' || s.phase === 'deploy' ? s.turn : 0
}
export function controller(s: State): Side {
  return decidingUnit(s) === 1 ? 1 : 0
}
export function partyIds(s: State) {
  return Object.keys(s.party) as CompanionId[]
}
export function present(s: State, id: CompanionId) {
  const c = s.party[id]
  return !!c?.deployed && !c.removed
}
export function onField(s: State) {
  return partyIds(s).filter((id) => present(s, id))
}
export function pools(s: State, id: Unit): Pool[] {
  if (typeof id === 'number' || !present(s, id)) return []
  const a = getActor(s, id)
  if (a.damage >= threshold(a)) return []
  const kit = bodyOf(s, id)
  const result: Pool[] = []
  if (kit.autonomous && a.ap > 0) result.push('own')
  if (!kit.directed && s.actors[0].ap > 0 && s.actors[0].damage < threshold(s.actors[0]))
    result.push('shared')
  return result
}
function grant(s: State, id: CompanionId) {
  const c = s.party[id]!
  if (!present(s, id) || c.grantedRound === s.round || c.unit.damage >= threshold(c.unit)) return
  const { autonomous } = bodyOf(s, id)
  if (!autonomous) return
  c.unit.ap = autonomous
  c.grantedRound = s.round
  log(s, id, `Autonomous · +${autonomous} AP`)
}
function deployCompanion(s: State, id: CompanionId) {
  const c = s.party[id]!
  c.unit.zone = s.actors[0].zone
  c.deployed = true
  log(s, id, `Deployed in Zone ${c.unit.zone}.`, 'move')
  // Deployment grants are separate from start-of-turn effects.
  grant(s, id)
}
function recover(s: State, id: CompanionId) {
  const c = s.party[id]!
  const r = roll(s, id, companions[id].name, c.unit.health)
  if (r.critical && r.degrees < 0) {
    c.removed = true
    log(s, id, 'Critical Failure · removed for this combat.')
  } else if (r.critical && r.degrees > 0) {
    c.unit.damage = Math.max(0, c.unit.damage - r.degrees)
    log(s, id, `Recovered · ${r.degrees} Damage removed.`)
    grant(s, id)
  } else log(s, id, 'Still Defeated.')
}
export function summons(s: State): { id: CompanionId; cmd: Command }[] {
  if (s.turn !== 0 || (s.phase !== 'deploy' && s.phase !== 'turn')) return []
  const ids = partyIds(s)
  return ids
    .filter((id) => bodyOf(s, id).summon && !s.party[id]!.removed)
    .map((id) => {
      const action = s.party[id]!.deployed ? 'withdraw' : 'summon'
      return { id, cmd: ids.length === 1 ? action : `${action}:${id}` }
    })
}

type Order = {
  cmd: Command
  source: Unit
  payer: Unit
  action: SkillId | 'left' | 'right'
  target: Unit
}
export function orders(s: State): Order[] {
  const out: Order[] = []
  const multiple = partyIds(s).length > 1
  const targets: Unit[] = [0, 1, ...onField(s)]
  function add(source: Unit, payer: Unit, action: Order['action'], target: Unit) {
    if (typeof action === 'number' || action === 'strike' || action === 'fire') {
      const distance = Math.abs(getActor(s, source).zone - getActor(s, target).zone)
      if (!skillOf(s, source, action).range.includes(distance)) return
    }
    if (typeof action === 'number') {
      out.push({ cmd: `use:${source}:${payer}:${target}:${action}`, source, payer, action, target })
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
        if (generated) generated.attacks.forEach((_, index) => add(source, payer, index, target))
        else if (typeof source === 'string') add(source, payer, companions[source].attackId, target)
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
  return out
}
export function legal(s: State): Command[] {
  switch (s.phase) {
    case 'deploy': {
      const list: Command[] = zones.filter((z) => z !== s.actors[other(s.turn)].zone).map(zoneCmd)
      if (s.turn === 0) {
        if (!s.builds)
          list.push(
            'bring:solo',
            ...roster.map((id) => `bring:${id}` as const),
            ...roster.map((id) => `toggle:${id}` as const)
          )
        list.push(...summons(s).map((x) => x.cmd))
      }
      return list
    }
    case 'recover':
      return s.recovering!.map((id) => `recover:${id}` as const)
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

function beginTurn(s: State) {
  if (s.turn === 0) {
    const waiting: CompanionId[] = []
    for (const id of partyIds(s)) {
      const unit = getActor(s, id)
      unit.ap = 0
      if (!present(s, id)) continue
      if (unit.damage >= threshold(unit)) waiting.push(id)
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
  const result = attack - Math.max(0, defense)
  return critical && attack >= 0 ? Math.max(0, result) : result
}
function close(s: State) {
  s.pending = undefined
  if (s.actors[0].damage >= threshold(s.actors[0])) {
    s.phase = 'defeat'
    s.offer = random(s, flaws.length)
    log(s, 0, 'Defeated · choose your fate.')
  } else if (s.actors[1].damage >= threshold(s.actors[1])) {
    s.phase = 'won'
    log(s, 1, 'Defeated · removed from combat.')
  } else s.phase = 'turn'
}
function resolve(s: State) {
  const p = s.pending!,
    a = p.attack,
    b = getActor(s, p.target)
  const final = finalDegrees(a.degrees, p.defense?.degrees ?? 0, a.critical)
  if (final < 0) log(s, p.target, `No hit · ${final} Final Degrees`, 'miss')
  else {
    b.damage = Math.min(threshold(b), b.damage + final)
    log(
      s,
      p.target,
      `${final} ${skillOf(s, a.side, a.skill).damage} Damage · ${b.damage}/${threshold(b)}`,
      'hit',
      final
    )
    if (b.damage === threshold(b)) {
      b.ap = 0
      if (typeof p.target === 'string') log(s, p.target, 'Defeated · Health roll next turn.')
    }
  }
  // A passed window can reopen once after resolution. Defend cannot rewind it.
  if (!p.defense && canDefend(s, p)) s.phase = 'late'
  else close(s)
}
function canDefend(s: State, p: Pending) {
  return (
    p.target !== p.attack.side &&
    (typeof p.target === 'string' ? pools(s, p.target).length > 0 : s.actors[p.target].ap > 0)
  )
}
function pay(s: State, r: Roll, choice?: Critical) {
  const a = getActor(s, r.side)
  const cost = choice === 'free' ? 0 : 1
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
  if (p.defense) {
    log(
      s,
      r.side,
      p.late ? 'Late Defend · no effect' : `Defend · ${Math.max(0, r.degrees)} opposition`,
      'guard'
    )
    if (p.late) close(s)
    else resolve(s)
  } else if (canDefend(s, p)) s.phase = 'react'
  else resolve(s)
}
function execute(s: State, order: Order) {
  const { source: side, action: id, target, payer } = order
  if (id === 'left' || id === 'right') {
    const a = getActor(s, side)
    a.zone += id === 'left' ? -1 : 1
    getActor(s, payer).ap--
    if (side === 0)
      for (const id of onField(s)) if (bodyOf(s, id).anchored) getActor(s, id).zone = a.zone
    log(s, side, `Moved to Zone ${a.zone} · −1 AP${payer === side ? '' : ' from Rowan'}`, 'move')
    return
  }
  const skill = skillOf(s, side, id)
  const r = { ...roll(s, side, skill.name, skill.total, skill.lucky), side, payer, skill: id }
  if (skill.reaction) {
    s.pending!.defense = r
    s.pending!.late = s.phase === 'late'
  } else {
    s.pending = { attack: r, target }
    s.events.at(-1)!.attack = { damage: skill.damage, target }
  }
  if (r.critical && r.degrees >= 0) s.phase = 'critical'
  else pay(s, r)
}
export function step(prev: State, cmd: Command): State {
  if (!legal(prev).includes(cmd)) throw Error(`Illegal ${cmd} in ${prev.phase}`)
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
  const order = orders(s).find((o) => o.cmd === cmd)
  if (order) {
    execute(s, order)
    return s
  }
  if (cmd.startsWith('bring:') || cmd.startsWith('toggle:')) {
    const id = cmd.split(':')[1] as Lineup
    if (cmd.startsWith('bring:')) s.party = {}
    if (id !== 'solo') {
      if (s.party[id]) delete s.party[id]
      else
        s.party[id] = {
          unit: actor(companions[id].health, 0),
          deployed: true,
          removed: false,
          grantedRound: 0,
        }
    }
    sandboxBudget(partyIds(s))
    return s
  }
  const summon = summons(s).find((x) => x.cmd === cmd)
  if (summon) {
    const id = summon.id
    const c = s.party[id]!
    c.deployed = !c.deployed
    if (s.phase === 'turn') {
      if (c.deployed) deployCompanion(s, id)
      else log(s, id, 'Withdrawn · effects suspended.')
    }
    return s
  }
  switch (s.phase) {
    case 'recover': {
      const id = cmd.slice(8) as CompanionId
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
      if (i === 0) for (const id of onField(s)) deployCompanion(s, id)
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
      afterPayment(s, s.pending!.defense ?? s.pending!.attack)
      break
    }
    case 'critical':
      pay(s, s.pending!.defense ?? s.pending!.attack, cmd as Critical)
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
    case 'deploy':
      return opts.includes('zone4') ? 'zone4' : 'zone5'
    case 'loss':
      return 'lose-own'
    case 'critical':
      return 'double'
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
        const candidates = actions.filter(
          (o) =>
            typeof o.action === 'number' &&
            (i === 0
              ? o.target === 1
              : o.target !== 1 && getActor(s, o.target).damage < threshold(getActor(s, o.target)))
        )
        const score = (o: Order) => {
          const k = skillOf(s, o.source, o.action as number)
          return k.total + (k.lucky ? 10 : 0) + (typeof o.payer === 'string' ? 100 : 0)
        }
        candidates.sort((x, y) => score(y) - score(x))
        const best = candidates[0]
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
            return u.damage < threshold(u) && distance(id) <= distance(0)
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

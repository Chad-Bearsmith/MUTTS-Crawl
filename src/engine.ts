import { resolveRoll, initiativeScore, staminaActionPoints } from './dice.ts'
import { skills, flaws, names } from './skills.ts'

import { companions, roster, type CompanionId, type Lineup } from './independent.ts'

export type Side = 0 | 1
export type Unit = Side | 2
export type Pool = 'own' | 'shared'
type Paid =
  'left' | 'right' | 'defend' | 'strike' | 'fire' | 'selfStrike' | 'selfFire' | 'allyFire' | 'allyStrike'
type Attack = 'strike' | 'fire'
type SkillId = Attack | 'defend'
type Critical = 'double' | 'free' | 'flair' | 'narrative'
type Phase =
  'loss' | 'deploy' | 'turn' | 'critical' | 'react' | 'late' | 'defeat' | 'dead' | 'survived' | 'won'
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
  attack?: { damage: string; target: Unit }
}
export type State = {
  seed: number
  rng: number
  actors: [Actor, Actor]
  companion?: { id: CompanionId; unit: Actor; deployed: boolean; grantedRound: number; removed: boolean }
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
function random(s: State, max: number) {
  // Mulberry32. Only legal commands advance this stream.
  let x = (s.rng = (s.rng + 0x6d2b79f5) >>> 0)
  x = Math.imul(x ^ (x >>> 15), x | 1)
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
  return Math.floor((((x ^ (x >>> 14)) >>> 0) / 4294967296) * max)
}
function log(s: State, side: Entry['side'], text: string, kind: Entry['kind'] = 'note', value?: number) {
  s.events.push({ side, text, kind, value })
}
export function getActor(s: State, i: Unit) {
  return i === 2 ? s.companion!.unit : s.actors[i]
}
export function unitName(s: State, i: Unit) {
  return i === 2 ? companions[s.companion!.id].name : names[i]
}
export function skillOf(s: State, i: Unit, id: SkillId) {
  if (i !== 2) return skills[id]
  const kit = companions[s.companion!.id]
  if (id === 'defend') return kit.defend
  if (kit.attackId !== id) throw Error('Skill not built for Independent')
  return kit.attack
}
function roll(s: State, i: Unit, name: string, total: number) {
  const a = getActor(s, i),
    raw = 1 + random(s, 100)
  const mode = a.mode === 1 ? 'advantage' : a.mode === -1 ? 'disadvantage' : 'ordinary'
  a.mode = 0
  const r = resolveRoll(raw, total, mode)
  if (r.critical && !a.marks.includes(name)) a.marks.push(name)
  const swap = mode === 'ordinary' ? '' : ` (${mode} from ${raw})`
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
export function start(seed: number): State {
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw Error('Invalid seed')
  const s: State = {
    seed,
    rng: seed,
    actors: [actor(45, 55), actor(40, 60)],
    phase: 'deploy',
    first: 0,
    turn: 0,
    round: 1,
    events: [],
    commands: [],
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
export function present(s: State) {
  return !!s.companion?.deployed && !s.companion.removed
}
export function pools(s: State): Pool[] {
  const c = s.companion
  if (!c || !present(s) || c.unit.damage >= threshold(c.unit)) return []
  const kit = companions[c.id]
  const result: Pool[] = []
  if (kit.autonomous && c.unit.ap > 0) result.push('own')
  if (!kit.directed && s.actors[0].ap > 0 && s.actors[0].damage < threshold(s.actors[0]))
    result.push('shared')
  return result
}
function grant(s: State) {
  const c = s.companion
  if (!c || !present(s) || c.grantedRound === s.round || c.unit.damage >= threshold(c.unit)) return
  const { autonomous } = companions[c.id]
  if (!autonomous) return
  c.unit.ap = autonomous
  c.grantedRound = s.round
  log(s, 2, `Autonomous · +${autonomous} AP`)
}
function deployCompanion(s: State) {
  const c = s.companion!
  c.unit.zone = s.actors[0].zone
  c.deployed = true
  log(s, 2, `Deployed in Zone ${c.unit.zone}.`, 'move')
  // Autonomous N specifies an on-deployment grant separate from start-of-turn effects.
  // No commands can spend this grant during the Deployment Round.
  grant(s)
}
function startCompanionTurn(s: State) {
  const c = s.companion
  if (!c) return
  // Expire last turn's private AP, including while off the field.
  c.unit.ap = 0
  if (!present(s)) return
  if (c.unit.damage >= threshold(c.unit)) {
    const r = roll(s, 2, companions[c.id].name, c.unit.health)
    if (r.critical && r.degrees < 0) {
      c.removed = true
      log(s, 2, 'Critical Failure · removed for this combat.')
      return
    }
    if (r.critical && r.degrees > 0) {
      c.unit.damage = Math.max(0, c.unit.damage - r.degrees)
      log(s, 2, `Recovered · ${r.degrees} Damage removed.`)
    } else log(s, 2, 'Still Defeated.')
  }
  grant(s)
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
  function add(source: Unit, payer: Unit, action: Order['action'], target: Unit) {
    let verb: Paid = action
    if (action === 'strike' || action === 'fire') {
      const distance = Math.abs(getActor(s, source).zone - getActor(s, target).zone)
      if (!skillOf(s, source, action).range.includes(distance)) return
      if (source === target) verb = action === 'strike' ? 'selfStrike' : 'selfFire'
      else if (target === 2 || (source === 2 && target === 0))
        verb = action === 'strike' ? 'allyStrike' : 'allyFire'
    }
    const cmd: Command = source === 2 ? `${payer === 2 ? 'own' : 'shared'}:${verb}` : verb
    out.push({ cmd, source, payer, action, target })
  }
  function from(source: Unit) {
    const actor = getActor(s, source)
    const payers: Unit[] =
      source === 2 ? pools(s).map((p) => (p === 'own' ? 2 : 0)) : actor.ap > 0 ? [source] : []
    for (const payer of payers) {
      if (s.phase === 'react' || s.phase === 'late') {
        add(source, payer, 'defend', source)
        continue
      }
      const kit = source === 2 ? companions[s.companion!.id] : null
      if (!kit?.anchored && !kit?.stationary) {
        if (actor.zone > 1) add(source, payer, 'left', source)
        if (actor.zone < 5) add(source, payer, 'right', source)
      }
      for (const target of [0, 1, 2] as const) {
        if (target === 2 && !present(s)) continue
        if (kit) add(source, payer, kit.attackId, target)
        else {
          add(source, payer, 'strike', target)
          add(source, payer, 'fire', target)
        }
      }
    }
  }
  if (s.phase === 'turn') {
    from(s.turn)
    if (s.turn === 0 && present(s)) from(2)
  } else if (s.phase === 'react' || s.phase === 'late') from(s.pending!.target)
  return out
}
export function legal(s: State): Command[] {
  const c = s.companion
  const summon = c && companions[c.id].summon && !c.removed
  switch (s.phase) {
    case 'deploy': {
      const list: Command[] = zones.filter((z) => z !== s.actors[other(s.turn)].zone).map(zoneCmd)
      if (s.turn === 0) {
        list.push('bring:solo', ...roster.map((id) => `bring:${id}` as const))
        if (summon) list.push(c.deployed ? 'withdraw' : 'summon')
      }
      return list
    }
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
      if (s.turn === 0 && summon) list.push(c.deployed ? 'withdraw' : 'summon')
      return list
    }
    default:
      return []
  }
}

function beginTurn(s: State) {
  const i = s.turn,
    a = s.actors[i]
  if (i === 0) startCompanionTurn(s)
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
      if (p.target === 2) log(s, 2, 'Defeated · Health roll next turn.')
    }
  }
  // A passed window can reopen once after resolution. Defend cannot rewind it.
  if (!p.defense && canDefend(s, p)) s.phase = 'late'
  else close(s)
}
function canDefend(s: State, p: Pending) {
  return p.target !== p.attack.side && (p.target === 2 ? pools(s).length > 0 : s.actors[p.target].ap > 0)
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
  if (cost && r.side === 2) log(s, 2, `1 AP from ${unitName(s, r.payer)}.`)
  if (r.critical && r.degrees < 0) {
    const remaining = r.side === 2 ? pools(s) : a.ap > 0 ? ['own'] : []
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
    if (side === 0 && s.companion && companions[s.companion.id].anchored) s.companion.unit.zone = a.zone
    log(s, side, `Moved to Zone ${a.zone} · −1 AP${payer === side ? '' : ' from Rowan'}`, 'move')
    return
  }
  const skill = skillOf(s, side, id)
  const r = { ...roll(s, side, skill.name, skill.total), side, payer, skill: id }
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
    companion: structuredClone(prev.companion),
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
  if (cmd.startsWith('bring:')) {
    const id = cmd.slice(6) as Lineup
    s.companion =
      id === 'solo'
        ? undefined
        : { id, unit: actor(companions[id].health, 0), deployed: true, removed: false, grantedRound: 0 }
    return s
  }
  if (cmd === 'summon' || cmd === 'withdraw') {
    s.companion!.deployed = cmd === 'summon'
    if (s.phase === 'turn') {
      if (cmd === 'summon') deployCompanion(s)
      else log(s, 2, 'Withdrawn · effects suspended.')
    }
    return s
  }
  switch (s.phase) {
    case 'deploy':
      a.zone = Number(cmd.at(-1))
      log(s, i, `Deployed in Zone ${a.zone}.`, 'move')
      if (i === 0 && s.companion?.deployed) deployCompanion(s)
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
      const loser = cmd === 'lose-own' ? 2 : 0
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
    case 'turn':
      if (i === 0) {
        if (opts.includes('own:fire')) return 'own:fire'
        if (opts.includes('own:strike')) return 'own:strike'
      }
      if (a.ap <= 1 && b.ap === 0) return 'end'
      if (i === 0 && present(s)) {
        if (opts.includes('shared:strike')) return 'shared:strike'
        const advance = s.companion!.unit.zone < b.zone ? 'shared:right' : 'shared:left'
        if (a.ap > 1 && s.companion!.unit.zone !== b.zone && opts.includes(advance)) return advance
      }
      if (i === 1 && present(s)) {
        const ally = s.companion!.unit
        if (ally.damage < threshold(ally) && Math.abs(a.zone - ally.zone) <= Math.abs(a.zone - b.zone)) {
          if (opts.includes('allyStrike')) return 'allyStrike'
          if (opts.includes('allyFire')) return 'allyFire'
        }
      }
      if (opts.includes('strike')) return 'strike'
      if (opts.includes('fire')) return 'fire'
      if (a.ap > 1) return a.zone < b.zone ? 'right' : 'left'
      return 'end'
    default:
      throw Error('Duel finished')
  }
}
export function replay(seed: number, commands: Command[]) {
  return commands.reduce(step, start(seed))
}

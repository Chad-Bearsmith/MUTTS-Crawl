import { resolveRoll, initiativeScore, staminaActionPoints } from './dice.ts'
import { skills, flaws, names } from './skills.ts'

export type Side = 0 | 1
type Attack = 'strike' | 'fire'
type SkillId = Attack | 'defend'
type Critical = 'double' | 'free' | 'flair' | 'narrative'
type Phase = 'deploy' | 'turn' | 'critical' | 'react' | 'late' | 'defeat' | 'dead' | 'survived' | 'won'
export type Command =
  | 'zone1'
  | 'zone2'
  | 'zone3'
  | 'zone4'
  | 'zone5'
  | 'left'
  | 'right'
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
type Roll = ReturnType<typeof resolveRoll> & { side: Side; skill: SkillId }
type Pending = { attack: Roll; target: Side; defense?: Roll; late?: boolean }
export type Entry = {
  side: Side | null
  text: string
  kind: 'roll' | 'hit' | 'move' | 'guard' | 'turn' | 'note' | 'miss'
  value?: number
  attack?: { damage: string; target: Side }
}
export type State = {
  seed: number
  rng: number
  actors: [Actor, Actor]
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
function roll(s: State, i: Side, name: string, total: number) {
  const a = s.actors[i],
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
export function controller(s: State): Side {
  if (s.phase === 'critical') return (s.pending!.defense ?? s.pending!.attack).side
  if (s.phase === 'react' || s.phase === 'late') return s.pending!.target
  if (s.phase === 'turn' || s.phase === 'deploy') return s.turn
  return 0
}
export function legal(s: State): Command[] {
  const i = controller(s),
    a = s.actors[i],
    b = s.actors[other(i)]
  switch (s.phase) {
    case 'deploy':
      return zones.filter((z) => z !== b.zone).map(zoneCmd)
    case 'react':
    case 'late':
      return ['defend', 'pass']
    case 'critical':
      return ['double', 'free', 'flair', 'narrative']
    case 'defeat':
      return ['accept', 'death']
    case 'turn': {
      const out: Command[] = ['end']
      if (a.ap < 1) return out
      if (a.zone > 1) out.push('left')
      if (a.zone < 5) out.push('right')
      for (const id of ['strike', 'fire'] as const) {
        if (skills[id].range.includes(Math.abs(a.zone - b.zone))) out.push(id)
        if (skills[id].range.includes(0)) out.push(id === 'strike' ? 'selfStrike' : 'selfFire')
      }
      return out
    }
    default:
      return []
  }
}

function beginTurn(s: State) {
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
    b = s.actors[p.target]
  const final = finalDegrees(a.degrees, p.defense?.degrees ?? 0, a.critical)
  if (final < 0) log(s, p.target, `No hit · ${final} Final Degrees`, 'miss')
  else {
    b.damage = Math.min(threshold(b), b.damage + final)
    log(
      s,
      p.target,
      `${final} ${skills[a.skill].damage} Damage · ${b.damage}/${threshold(b)}`,
      'hit',
      final
    )
    if (b.damage === threshold(b)) b.ap = 0
  }
  // A passed window can reopen once after resolution. Defend cannot rewind it.
  if (!p.defense && p.target !== a.side && b.ap > 0) s.phase = 'late'
  else close(s)
}
function pay(s: State, r: Roll, choice?: Critical) {
  const a = s.actors[r.side]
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
  const penalty = r.critical && r.degrees < 0 ? failure(a.ap - cost) : undefined
  a.ap -= cost
  if (penalty) {
    if (penalty === 'ap') a.ap--
    else a.mode = -1
    log(
      s,
      r.side,
      penalty === 'ap'
        ? 'Critical Failure · lost 1 extra AP'
        : 'Critical Failure · Disadvantage next roll'
    )
  }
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
  } else if (p.target !== r.side && s.actors[p.target].ap > 0) s.phase = 'react'
  else resolve(s)
}
function declare(s: State, side: Side, id: SkillId, self = false) {
  const skill = skills[id]
  const r = { ...roll(s, side, skill.name, skill.total), side, skill: id }
  if (skill.reaction) {
    s.pending!.defense = r
    s.pending!.late = s.phase === 'late'
  } else {
    const target = self ? side : other(side)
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
    pending: structuredClone(prev.pending),
    events: prev.events.slice(),
    commands: [...prev.commands, cmd],
  }
  const i = controller(s),
    a = s.actors[i]
  switch (s.phase) {
    case 'deploy':
      a.zone = Number(cmd.at(-1))
      log(s, i, `Deployed in Zone ${a.zone}.`, 'move')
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
      } else if (cmd === 'left' || cmd === 'right') {
        a.zone += cmd === 'left' ? -1 : 1
        a.ap--
        log(s, i, `Moved to Zone ${a.zone} · −1 AP`, 'move')
      } else
        declare(s, i, cmd === 'fire' || cmd === 'selfFire' ? 'fire' : 'strike', cmd.startsWith('self'))
      break
    case 'react':
    case 'late':
      if (cmd === 'defend') declare(s, i, 'defend')
      else {
        log(s, i, 'Passed Reaction.')
        if (s.phase === 'react') resolve(s)
        else close(s)
      }
      break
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
    case 'critical':
      return 'double'
    case 'late':
      return 'pass'
    case 'react':
      return s.pending!.attack.degrees > 0 ? 'defend' : 'pass'
    case 'defeat':
      return 'accept'
    case 'turn':
      if (a.ap <= 1 && b.ap === 0) return 'end'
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

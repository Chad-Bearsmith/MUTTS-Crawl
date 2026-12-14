// SRD 33 Skill Advancement, Damage & Defeat and Scenes & Downtime.
// The caller defines session boundaries, Difficulty and extended downtime.
// A session does not imply a dungeon, an encounter count or a reward rate.
import { random } from '../random.ts'
import {
  clearFatigue,
  improvementGain,
  intervalWithoutRest,
  learning,
  rest,
  training,
} from './advancement.ts'
import { extend, type Build } from './build.ts'
import { type Context, labelOf } from './bindings.ts'
import { members, afterCombat, type Combat } from './combat.ts'
import { active } from './conditions.ts'
import { compile, type Purchase } from './construction.ts'
import { budget } from './creation.ts'
import type { Binding } from './library.ts'
import { rollUniversal } from './rounds.ts'
import { finishScene, refresh, type Unit } from './runtime.ts'

export type Reference = { name: string; independent?: string }
type Improvement = { skill: Reference; die: number; gain: number }
type Lesson = { skill: Purchase; spent: number; activities: number; wealth: number }
export type Session = {
  build: Build
  field: Unit[]
  rng: number
  wealth: number
  activities: number
  rested: boolean
  intervals: number
  lessons: Lesson[]
  marks: Reference[]
  pending?: Improvement
  phase: 'play' | 'improve' | 'extended'
}
function same(a: Reference, b: Reference) {
  return a.name === b.name && a.independent === b.independent
}
function mark(s: Session, ref: Reference) {
  if (!s.marks.some((m) => same(m, ref))) s.marks.push(ref)
}
function collect(s: Session) {
  for (const u of s.field) {
    for (const name of u.marks) {
      if (name === 'Health' && u.body) mark(s, { name: u.body.name })
      else if (!u.body || u.catalog.some((i) => i.inherited && i.purchase.name === name))
        mark(s, { name })
      else mark(s, { name, independent: u.body.name })
    }
    u.marks = []
  }
}
export function session(
  b: Build,
  seed: number,
  wealth: number = budget('Flexible Basic').wealth
): Session {
  if (
    !Number.isSafeInteger(wealth) ||
    wealth < 0 ||
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff
  )
    throw Error('Invalid session')
  const build = structuredClone(b)
  return {
    build,
    field: members('player', build, true),
    rng: seed,
    wealth,
    activities: 0,
    rested: false,
    intervals: 0,
    lessons: [],
    marks: [],
    phase: 'play',
  }
}
export function fromCombat(c: Combat, seed: number, wealth?: number) {
  if (c.stage === 'dead') throw Error('Run ended')
  const s = session(c.player, seed, wealth)
  s.field = afterCombat(c).filter((u) => u.allied)
  collect(s)
  return s
}
function pool(b: Build, ref: Reference) {
  return ref.independent
    ? (b.independent.find((i) => i.ownerSkill === ref.independent)?.skills ?? [])
    : [...b.universal, ...b.skills]
}
function purchase(s: Session, ref: Reference) {
  const p = pool(s.build, ref).find((p) => p.name === ref.name)
  if (!p || p.fn === 'Flaw' || p.labels.includes('No Improvement')) throw Error('Ineligible Skill')
  return p
}
function context(b: Build, extra: Context = {}) {
  return [...b.universal, ...b.skills, ...b.independent.flatMap((i) => i.skills)].reduce(extend, extra)
}
function sync(s: Session) {
  // Keep accumulated damage, lasting conditions and use counts. Updated
  // Static Magnitudes and inherited copies come from the same purchase.
  const next = members('player', s.build, true)
  for (const u of next) {
    const prior = s.field.find((a) => a.id === u.id)
    if (!prior) continue
    u.damage = prior.damage
    u.defeated = prior.defeated
    u.mode = prior.mode
    u.conditions.push(...prior.conditions.filter((c) => !c.origin))
    for (const i of u.catalog) {
      const old = prior.catalog.find((t) => t.purchase.name === i.purchase.name)
      if (old) i.uses = old.uses
    }
    for (const c of u.conditions) {
      if (!c.origin || !c.noReset) continue
      const old = prior.conditions.find(
        (d) => d.origin === c.origin && d.label === c.label && d.x === c.x
      )
      if (old) c.magnitude = old.magnitude
    }
    refresh(u)
  }
  s.field = next
}
function outside(u: Unit, before: number) {
  refresh(u)
  if (u.damage < u.threshold && (u.damage === 0 || u.damage < before)) u.defeated = false
  refresh(u)
}
function scene(s: Session) {
  for (const u of s.field) {
    const before = u.damage
    if (active(u.conditions).some((c) => c.origin && c.label === 'Regenerate')) u.damage = 0
    finishScene(u)
    outside(u, before)
  }
  collect(s)
}
function activity(s: Session, resting = false) {
  scene(s)
  s.rested ||= resting
  if (++s.activities === 3) {
    if (!s.rested)
      for (const u of s.field) {
        if (u.body?.labels.includes('Reset')) continue
        intervalWithoutRest(u.conditions)
        refresh(u)
      }
    s.intervals++
    s.rested = false
    s.activities = 0
  }
}
function improveNext(s: Session, ref: Reference) {
  const p = purchase(s, ref)
  const die = random(s, 100) + 1
  s.pending = { skill: ref, die, gain: improvementGain(p.points - p.cost, die) }
}
export type SessionCommand =
  | { type: 'rest'; difficulty: number }
  | { type: 'activeScene' | 'idle' }
  | { type: 'learn'; skill: Purchase; context?: Context }
  | { type: 'study'; name: string }
  | { type: 'endSession'; train: Reference[] }
  | { type: 'improve'; skill: Reference }
  | { type: 'upgrade'; remove?: number; add?: Binding; context?: Context; uncredited?: string[] }
  | { type: 'extendedTraining'; skill: Reference }
function act(s: Session, a: SessionCommand) {
  if (s.pending) {
    if (a.type !== 'upgrade') throw Error('Resolve Improvement first')
    const { skill, gain } = s.pending
    const p = purchase(s, skill)
    if (a.remove !== undefined && (!Number.isInteger(a.remove) || !p.bindings[a.remove]))
      throw Error('Unknown Upgrade Tag')
    const bindings = p.bindings.filter((_, i) => i !== a.remove)
    if (a.add) bindings.push(a.add)
    const uncredited = a.uncredited ?? p.uncredited.filter((l) => bindings.some((b) => labelOf(b) === l))
    const upgraded = compile(p.name, p.points + gain, bindings, {
      purpose: p.purpose,
      independent: !!skill.independent,
      context: context(s.build, a.context),
      uncredited,
    })
    if (upgraded.fn !== p.fn) throw Error('Function replacement requires build review')
    if (p.total !== undefined) delete p.total
    Object.assign(p, upgraded)
    sync(s)
    delete s.pending
    if (s.phase === 'improve') {
      s.marks = s.marks.filter((m) => !same(m, skill))
      if (s.marks.length) return
    }
    s.phase = 'play'
    return
  }
  if (s.phase === 'improve') {
    if (a.type !== 'improve' || !s.marks.some((m) => same(m, a.skill)))
      throw Error('Choose a marked Skill')
    return improveNext(s, a.skill)
  }
  switch (a.type) {
    case 'activeScene':
      return scene(s)
    case 'idle':
      return activity(s)
    case 'rest': {
      if (!Number.isSafeInteger(a.difficulty)) throw Error('Invalid Difficulty')
      const resting = s.field.filter((u) => !u.body?.labels.includes('Reset'))
      // R29 clears every participant before the first Health roll.
      for (const u of resting) {
        clearFatigue(u.conditions)
        refresh(u)
      }
      for (const u of resting) {
        const before = u.damage
        u.damage = rest(u.conditions, before, u.threshold, () =>
          rollUniversal(u, 'Health', random(s, 100) + 1, false, a.difficulty)
        )
        outside(u, before)
      }
      return activity(s, true)
    }
    case 'endSession': {
      for (const ref of a.train) {
        const p = purchase(s, ref)
        if (s.marks.some((m) => same(m, ref))) throw Error('Already marked')
        const cost = training(p.points)
        if (cost > s.wealth) throw Error('Insufficient Wealth')
        s.wealth -= cost
        mark(s, ref)
      }
      if (s.marks.length) s.phase = 'improve'
      return
    }
    case 'extendedTraining': {
      const p = purchase(s, a.skill)
      const cost = training(p.points)
      if (cost > s.wealth) throw Error('Insufficient Wealth')
      s.wealth -= cost
      for (let i = 0; i < Math.ceil(cost / 5); i++) activity(s)
      s.phase = 'extended'
      return improveNext(s, a.skill)
    }
    case 'learn': {
      const p = a.skill
      if (p.purpose !== 'Skill' || ['Universal', 'Independent', 'Flaw'].includes(p.fn))
        throw Error('Expected a new individual Skill')
      const owned = [...s.build.universal, ...s.build.skills]
      if ([...owned, ...s.lessons.map((l) => l.skill)].some((t) => t.name === p.name))
        throw Error('Duplicate Skill')
      const skill = compile(p.name, p.points, p.bindings, {
        purpose: 'Skill',
        context: context(s.build, a.context),
        uncredited: p.uncredited,
      })
      const terms = learning(
        skill.points,
        Math.max(...owned.filter((t) => t.fn !== 'Flaw').map((t) => t.points))
      )
      s.lessons.push({ skill, spent: 0, ...terms })
      return
    }
    case 'study': {
      const l = s.lessons.find((l) => l.skill.name === a.name)
      if (!l) throw Error('Unknown lesson')
      if (++l.spent === l.activities) {
        if (s.wealth < l.wealth) throw Error('Insufficient Wealth')
        s.wealth -= l.wealth
        s.build.skills.push(l.skill)
        s.lessons.splice(s.lessons.indexOf(l), 1)
        sync(s)
      }
      return activity(s)
    }
    default:
      throw Error('No pending Improvement')
  }
}
export function stepSession(before: Session, input: SessionCommand) {
  const next = structuredClone(before)
  act(next, structuredClone(input))
  return next
}

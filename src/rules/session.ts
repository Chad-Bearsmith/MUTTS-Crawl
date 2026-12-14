// SRD 33 Skill Advancement, Damage & Defeat and Scenes & Downtime.
// The caller defines session boundaries, Difficulty and extended downtime.
// A session does not imply a dungeon, an encounter count or a reward rate.
import { beginObjective, type Obstacle, type ActiveObjective } from './objectives.ts'
import { handover, reconcileRewards, retainLosses } from './rewards.ts'
import { random } from '../random.ts'
import {
  clearFatigue,
  downtime,
  improvementGain,
  intervalWithoutRest,
  learning,
  rest,
  training,
} from './advancement.ts'
import { extend, type Build } from './build.ts'
import { type Context, labelOf } from './bindings.ts'
import { members, afterCombat, type Combat, type Setup, type Input, replayCombat } from './combat.ts'
import { active } from './conditions.ts'
import { compile, type Purchase } from './construction.ts'
import { budget } from './creation.ts'
import { quote, type Binding } from './library.ts'
import { rollUniversal, untrained } from './rounds.ts'
import { finishScene, refresh, type Unit } from './runtime.ts'

export type Reference = { name: string; independent?: string }
type Improvement = { skill: Reference; die: number; gain: number }
type Independent = Build['independent'][number]
type Lesson = {
  independent?: Independent
  skill: Purchase
  spent: number
  activities: number
  wealth: number
}
type Objective = { name: string; required: number; progress: number; disadvantage: boolean }
type Trial = {
  objective?: string
  roll: ReturnType<typeof untrained>
  gain: number
  complication?: string
}
export type Session = {
  activeObjectives: ActiveObjective[]
  objectives: Objective[]
  extended?: { remaining: number; disadvantage: boolean }
  trial?: Trial
  consequenceDue?: boolean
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
  wealth: number = budget(b.characterPackage ?? 'Flexible Basic').wealth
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
    activeObjectives: [],
    objectives: [],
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
// Replay an explicitly chosen encounter. Taking a consequence never starts
// another battle. Keep accumulated marks, lesson progress and Interval time.
export function fight(s: Session, spec: Omit<Setup, 'player'>, inputs: Input[]) {
  if (s.phase !== 'play' || s.consequenceDue || s.field[0].defeated) throw Error('Not ready for combat')
  const c = replayCombat({ ...spec, player: s.build }, inputs, s.field)
  if (c.stage === 'dead') return { combat: c }
  if (c.stage !== 'objective' && c.stage !== 'won' && c.stage !== 'survived') return { combat: c }
  const next = structuredClone(s)
  next.build = structuredClone(c.player)
  next.field = afterCombat(c).filter((u) => u.allied)
  reconcileRewards(next.build, next.field)
  collect(next)
  return { combat: c, session: next }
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
    retainLosses(u, prior)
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
  reconcileRewards(s.build, s.field)
  collect(s)
}
function activity(s: Session, resting = false) {
  if (s.extended && --s.extended.remaining === 0) delete s.extended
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
  | { type: 'beginExtended'; intervals: number }
  | { type: 'objective'; name: string; required: number }
  | { type: 'pursue'; name: string; requirementsMet: boolean; difficulty: number }
  | { type: 'endeavor'; difficulty: number }
  | { type: 'complication'; narrative?: string }
  | { type: 'reducedLearning'; name: string; costReduction: number; timeReduction: number }
  | { type: 'transfer'; from: string; to: string; name: string }
  | {
      type: 'awardSkill'
      skill: Purchase
      context?: Context
      independent?: Omit<Independent, 'ownerSkill'>
    }
  | { type: 'awardWealth'; amount: number }
  | { type: 'awardTag'; skill: Reference; tag: Binding; context?: Context }
  | { type: 'rest'; difficulty: number }
  | { type: 'beginObjective'; name: string; obstacles: Obstacle[] }
  | { type: 'obstacle'; name: string; obstacle: string; actor: string }
  | { type: 'completeObjective'; name: string; outcome: string }
  | { type: 'activeScene' | 'idle' }
  | { type: 'learn'; skill: Purchase; context?: Context; independent?: Omit<Independent, 'ownerSkill'> }
  | { type: 'study'; name: string }
  | { type: 'endSession'; train: Reference[] }
  | { type: 'improve'; skill: Reference }
  | { type: 'upgrade'; remove?: number; add?: Binding; context?: Context; uncredited?: string[] }
  | { type: 'extendedTraining'; skill: Reference }
function act(s: Session, a: SessionCommand) {
  if (s.consequenceDue) {
    if (a.type !== 'complication') throw Error('Choose Critical Failure consequence')
    const trial = s.trial!
    if (a.narrative !== undefined) {
      if (!a.narrative.trim()) throw Error('Missing narrative consequence')
      trial.complication = a.narrative
    } else if (trial.objective) s.objectives.find((o) => o.name === trial.objective)!.disadvantage = true
    else if (s.extended) s.extended.disadvantage = true
    delete s.consequenceDue
    return
  }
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
    case 'beginExtended': {
      if (s.extended || !Number.isSafeInteger(a.intervals * 3) || a.intervals <= 0)
        throw Error('Invalid Extended Downtime')
      s.extended = { remaining: 3 * a.intervals, disadvantage: false }
      return
    }
    case 'objective': {
      if (
        !a.name.trim() ||
        s.objectives.some((o) => o.name === a.name) ||
        !Number.isSafeInteger(a.required) ||
        a.required <= 0
      )
        throw Error('Invalid Objective')
      s.objectives.push({ name: a.name, required: a.required, progress: 0, disadvantage: false })
      return
    }
    case 'pursue':
    case 'endeavor': {
      const target = a.type === 'pursue' ? s.objectives.find((o) => o.name === a.name) : undefined
      if (a.type === 'pursue' && (!a.requirementsMet || !target || target.progress >= target.required))
        throw Error('Unavailable Objective')
      if (!target && (!s.extended || s.extended.remaining < 10))
        throw Error('Requires 10 Extended Downtime Activities')
      const source = target ?? s.extended!
      const roll = untrained(s.field[0], a.difficulty, random(s, 100) + 1, source.disadvantage)
      source.disadvantage = false
      const { gain, activities, choice } = downtime(roll, target ? 'Objective' : 'Endeavor')
      if (target) target.progress += gain
      else s.wealth += gain
      s.trial = { objective: target?.name, roll, gain }
      if (choice.length) s.consequenceDue = true
      for (let i = 0; i < activities; i++) activity(s)
      return
    }
    case 'reducedLearning': {
      const lesson = s.lessons.find((l) => l.skill.name === a.name)
      if (
        !lesson ||
        ![a.costReduction, a.timeReduction].every((n) => Number.isSafeInteger(n) && n >= 0) ||
        a.costReduction > lesson.wealth ||
        a.timeReduction > lesson.activities - lesson.spent
      )
        throw Error('Invalid Learning reduction')
      lesson.activities -= a.timeReduction
      lesson.wealth -= a.costReduction
      if (lesson.spent === lesson.activities) finishLesson(s, lesson)
      return
    }
    case 'awardWealth':
      if (!Number.isSafeInteger(a.amount) || a.amount <= 0 || !Number.isSafeInteger(s.wealth + a.amount))
        throw Error('Invalid Wealth')
      s.wealth += a.amount
      return
    case 'transfer': {
      const from = s.field.find((u) => u.id === a.from),
        to = s.field.find((u) => u.id === a.to)
      if (!from || !to) throw Error('Unknown entity')
      handover(from, to, a.name, undefined, s.field)
      reconcileRewards(s.build, s.field)
      return
    }
    case 'awardSkill': {
      const p = a.skill
      if (p.purpose !== 'Reward' || ['Universal', 'Flaw'].includes(p.fn))
        throw Error('Expected a Skill Reward')
      const granted = compile(p.name, p.points, p.bindings, {
        purpose: 'Reward',
        context: context(s.build, a.context),
        uncredited: p.uncredited,
      })
      if (granted.fn === 'Universal' || granted.fn === 'Flaw') throw Error('Invalid Reward')
      if (
        [...s.build.universal, ...s.build.skills, ...s.lessons.map((l) => l.skill)].some(
          (q) => q.name === granted.name
        )
      )
        throw Error('Duplicate Reward')
      if (granted.fn === 'Independent')
        s.build.independent.push(createIndependent(s.build, granted, a.independent, a.context))
      else if (a.independent) throw Error('Unexpected Independent purchases')
      s.build.skills.push(granted)
      sync(s)
      return
    }
    case 'awardTag': {
      const p = purchase(s, a.skill)
      const updated = compile(p.name, p.points + Math.abs(quote(a.tag)), [...p.bindings, a.tag], {
        purpose: p.purpose,
        context: context(s.build, a.context),
        independent: !!a.skill.independent,
        uncredited: p.uncredited,
      })
      Object.assign(p, updated)
      sync(s)
      return
    }
    case 'beginObjective': {
      if (s.activeObjectives.some((o) => o.name === a.name)) throw Error('Duplicate Objective')
      s.activeObjectives.push(beginObjective(a.name, a.obstacles))
      return
    }
    case 'completeObjective':
    case 'obstacle': {
      const o = s.activeObjectives.find((o) => o.name === a.name && !o.completed)
      if (!o) throw Error('No open Objective')
      // Narrative completion is an explicit scenario decision. Obstacles
      // can be bypassed and never force a particular route or Skill.
      if (a.type === 'completeObjective') {
        if (!a.outcome.trim()) throw Error('Missing outcome')
        o.completed = true
        o.outcomes.push(a.outcome)
        return
      }
      const t = o.obstacles.find((t) => t.name === a.obstacle)
      const actor = s.field.find((u) => u.id === a.actor)
      if (!t || !actor) throw Error('Invalid Obstacle attempt')
      const roll = untrained(actor, t.difficulty, random(s, 100) + 1)
      o.outcomes.push(roll.degrees >= 0 ? t.success : t.failure)
      o.obstacles.splice(o.obstacles.indexOf(t), 1)
      s.trial = { objective: a.name, roll, gain: 0 }
      return
    }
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
      if (!s.extended || s.extended.remaining < Math.ceil(cost / 5))
        throw Error('Insufficient Extended Downtime')
      for (let i = 0; i < Math.ceil(cost / 5); i++) activity(s)
      s.phase = 'extended'
      return improveNext(s, a.skill)
    }
    case 'learn': {
      const p = a.skill
      if (p.purpose !== 'Skill' || ['Universal', 'Flaw'].includes(p.fn))
        throw Error('Expected a new individual Skill')
      const owned = [...s.build.universal, ...s.build.skills]
      if ([...owned, ...s.lessons.map((l) => l.skill)].some((t) => t.name === p.name))
        throw Error('Duplicate Skill')
      const skill = compile(p.name, p.points, p.bindings, {
        purpose: 'Skill',
        context: context(s.build, a.context),
        uncredited: p.uncredited,
      })
      if (skill.fn === 'Universal' || skill.fn === 'Flaw') throw Error('Invalid lesson')
      if (skill.fn !== 'Independent' && a.independent) throw Error('Unexpected Independent purchases')
      const independent =
        skill.fn === 'Independent'
          ? createIndependent(s.build, skill, a.independent, a.context)
          : undefined
      const terms = learning(
        skill.points,
        Math.max(...owned.filter((t) => t.fn !== 'Flaw').map((t) => t.points))
      )
      s.lessons.push({ skill, independent, spent: 0, ...terms })
      return
    }
    case 'study': {
      const l = s.lessons.find((l) => l.skill.name === a.name)
      if (!l) throw Error('Unknown lesson')
      if (++l.spent === l.activities) finishLesson(s, l)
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

// A learned Independent earns BP once, on creation. Only its own Flaws
// fund these additional purchases. The lesson itself is priced on the body.
function createIndependent(
  b: Build,
  body: Purchase,
  items?: Omit<Independent, 'ownerSkill'>,
  extra?: Context
): Independent {
  const shared = b.skills.filter((p) => p.labels.includes('Shared') || p.labels.includes('Shared Only'))
  const seen = new Set(shared.map((p) => p.name))
  let scope = shared.reduce(extend, extra ?? {})
  function bind(p: Purchase, purpose: 'Skill' | 'Flaw') {
    if (seen.has(p.name)) throw Error('Duplicate Independent purchase')
    seen.add(p.name)
    const next = compile(p.name, p.points, p.bindings, {
      purpose,
      context: scope,
      independent: true,
      uncredited: p.uncredited,
    })
    if (next.fn === 'Universal' || (purpose === 'Skill' && next.points < 10))
      throw Error('Invalid Independent Skill')
    scope = extend(scope, next)
    return next
  }
  const skills = (items?.skills ?? []).map((p) => bind(p, 'Skill'))
  const flaws = (items?.flaws ?? []).map((p) => bind(p, 'Flaw'))
  const total = (list: Purchase[]) => list.reduce((n, p) => n + p.points, 0)
  if (total(skills) > Math.min(body.points, total(flaws)))
    throw Error('Insufficient Independent Flaw Points')
  return { ownerSkill: body.name, skills, flaws }
}

function finishLesson(s: Session, l: Lesson) {
  if (s.wealth < l.wealth) throw Error('Insufficient Wealth')
  s.wealth -= l.wealth
  if (s.build.skills.some((p) => p.name === l.skill.name)) throw Error('Duplicate Skill')
  s.build.skills.push(l.skill)
  if (l.independent) s.build.independent.push(l.independent)
  s.lessons.splice(s.lessons.indexOf(l), 1)
  sync(s)
}

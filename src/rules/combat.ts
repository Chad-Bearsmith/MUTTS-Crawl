// SRD 33 Combat Rules, Enemy Rules, Independent Skills and Trigger Events.
// A deployment, use, decision, or pass is an input. Round boundaries and
// former Initiative slots are consequences of those inputs, never commands.
import { acceptConsequence, personalConsequence, type Evidence } from './consequences.ts'
import { observe } from './defeatEvidence.ts'
import { handover, reconcileRewards, retainLosses } from './rewards.ts'
import { generateBuild, generateEnemy, type Build, type EnemyPackage } from './build.ts'
import { generateSkill, stream, type Purchase } from './construction.ts'
import { activate, deploy, unit, refresh, finishScene, CriticalChoice, type Unit } from './runtime.ts'
import { initiative, spendPoint, turnOrder } from './rounds.ts'
import {
  encounter,
  payCompel,
  settleCompel,
  beginMovement,
  openTurn,
  closeTurn,
  roundBoundary,
  syncEnvironment,
  onRedeploy,
  windowFor,
  declare,
  preview,
  pass,
  resolveNext,
  resume,
  universal,
  type Declaration,
  type Encounter,
} from './encounter.ts'
import type { TargetChoice } from './resolution.ts'
import { active, advance as decay, nameOf, priorities, reduce } from './conditions.ts'

import { assess, objectives, work, type Goal, type Objective } from './objectives.ts'

export type Setup = {
  variedFlaws?: boolean
  objectives?: Goal[]
  seed: number
  player: Build
  enemies: { id: string; build: Build }[]
  surprise?: string[]
  environments?: Encounter['environments']
}
export function setup(seed: number, tier: EnemyPackage = 'Basic Foe'): Setup {
  const r = stream(seed)
  return {
    seed,
    player: generateBuild(seed),
    enemies: [{ id: 'enemy', build: generateEnemy(r.draw(2 ** 32), tier) }],
  }
}
// R24. Controller choices are supplied at the time of
// confirmation, including when two highest Magnitudes are tied.
type Permission = { controller?: string; forced?: boolean; payerController?: string }
type Activation = Record<string, string[]>
type Use = {
  type: 'use'
  id: string
  name: string
  choice: Omit<Declaration, 'critical' | 'lose' | 'deployment' | 'omit'> & { omit?: number[] }
}
type Critical = { type: 'critical'; effect: NonNullable<Declaration['critical']> | 'own' | 'owner' }
export type Input =
  | Use
  | { type: 'compel'; id: string; payer: string }
  | Critical
  | {
      type: 'deploy'
      zone: number
      independents?: Record<string, number | null>
      activated?: Record<string, Activation>
    }
  | (Permission & {
      type: 'transfer'
      from: string
      to: string
      name: string
      payer: string
      recipientController?: string
    })
  | (Permission & { type: 'summon'; id: string; zone: number | null; activated?: Activation })
  | (Permission & {
      type: 'activate'
      id: string
      name: string
      boons: string[]
      enable: boolean
      ownAP?: number
    })
  | (Permission & { type: 'task'; name: string; id: string; payer?: string })
  | (Permission & { type: 'move'; id: string; zone: number; payer?: string })
  | (Permission & { type: 'reduceDisable'; id: string; skill: string; payer?: string })
  | { type: 'universal'; id: string; name: 'Health' | 'Stamina' }
  | { type: 'resolve'; index: number; choice?: TargetChoice }
  | (Permission & { type: 'release'; index: number; choice?: TargetChoice })
  | { type: 'pass'; choices?: Omit<NonNullable<Parameters<typeof pass>[1]>, 'turn'> }
  | { type: 'end' | 'death' | 'confirm' | 'cancel' | 'accept' }
export type Combat = {
  objectives: Objective[]
  state: Encounter
  order: ReturnType<typeof initiative>
  surprise: string[]
  stage:
    | 'deploy'
    | 'deploymentSkills'
    | 'roundStart'
    | 'turn'
    | 'turnEnd'
    | 'roundEnd'
    | 'defeat'
    | 'confirm'
    | 'survived'
    | 'dead'
    | 'objective'
    | 'won'
  slot: number
  seed: number
  player: Build
  evidence?: Evidence
  offer?: Purchase
  critical?: { use: Use; roll: CriticalChoice['roll'] }
}
export function members(id: string, b: Build, allied: boolean) {
  const base = { id, allied, zone: 0, damage: 0, threshold: 0, defeated: false, conditions: [] }
  const skills = [...b.universal, ...b.skills]
  const owner = unit(base, 0, skills)
  if (!owner.threshold || !b.universal.some((p) => p.name === 'Stamina'))
    throw Error('Missing Universal')
  const children = b.independent.map((i) => {
    const body = b.skills.find((p) => p.name === i.ownerSkill && p.fn === 'Independent')
    if (!body) throw Error('Missing Independent')
    return unit({ ...base, id: id + '/' + body.name }, 0, [...i.skills, ...i.flaws], {
      id,
      body,
      skills,
    })
  })
  if (children.length !== b.skills.filter((p) => p.fn === 'Independent').length)
    throw Error('Incomplete Independent')
  return [owner, ...children]
}
export function combat(spec: Setup, prior?: Unit[]): Combat {
  const { seed, player, enemies, surprise, environments, objectives: goals = [] } = structuredClone(spec)
  if (!enemies.length) throw Error('Missing Enemy')
  const field = [
    ...members('player', player, true),
    ...enemies.flatMap((e) => members(e.id, e.build, false)),
  ]
  if (prior) {
    const allies = field.filter((u) => u.allied)
    if (allies.length !== prior.length) throw Error('Invalid party')
    for (const u of allies) {
      const before = prior.find((t) => t.id === u.id && t.allied)
      if (!before || before.recoveryLocked) throw Error('Invalid party member')
      // Rebuild from the purchases. Only scene-persistent state crosses.
      retainLosses(u, before)
      u.damage = before.damage
      u.defeated = before.defeated
      u.mode = before.mode
      for (const i of u.catalog) {
        const old = before.catalog.find((t) => t.purchase.name === i.purchase.name)
        if (!old) throw Error('Missing purchased Skill')
        i.uses.permanent = old.uses.permanent
      }
      u.conditions = structuredClone(
        before.conditions.filter((c) => c.static !== undefined && !c.environment)
      )
      refresh(u)
    }
  }
  const r = stream((seed ^ 0xb462e2c1) >>> 0)
  const order = initiative(field, r.draw(2 ** 32))
  const state = encounter(
    field,
    { active: order[0].id, round: 1, turn: 0 },
    r.draw(2 ** 32),
    environments
  )
  state.turns.clear()
  state.lastRound.clear()
  state.ended = true
  return {
    state,
    objectives: objectives(goals, state),
    ...(spec.variedFlaws ? { evidence: { first: order[0].id === 'player' } } : {}),
    seed,
    order,
    surprise: turnOrder(order, surprise ?? []),
    slot: 0,
    stage: 'deploy',
    player,
  }
}
function find(c: Combat, id: string) {
  const u = c.state.field.find((a) => a.id === id)
  if (!u) throw Error('Unknown combatant')
  return u
}
export function deploymentZones(c: Combat) {
  const u = find(c, c.state.time.active)
  const zones = [1, 2, 3, 4, 5]
  const free = zones.filter(
    (z) => !c.state.field.some((a) => !a.removed && a.allied !== u.allied && a.zone === z)
  )
  return free.length ? free : zones
}
function activation(u: Unit, choices: Activation = {}, round: number) {
  const passives = u.catalog.filter((i) => i.purchase.labels.includes('Activated'))
  if (Object.keys(choices).length !== passives.length) throw Error('Declare Activated Boons')
  for (const { purchase: p } of passives) {
    const on = choices[p.name]
    if (!Array.isArray(on)) throw Error('Declare Activated Boons')
    const off = u.conditions.filter((c) => c.origin === p.name && !on.includes(nameOf(c))).map(nameOf)
    if (on.length) activate(u, p.name, on, true, round, true)
    if (off.length) activate(u, p.name, off, false, round, true)
  }
}
function place(c: Combat, a: Extract<Input, { type: 'deploy' }>) {
  const s = c.state,
    u = find(c, s.time.active),
    zones = deploymentZones(c)
  if (!zones.includes(a.zone)) throw Error('Invalid deployment zone')
  u.zone = a.zone
  activation(u, a.activated?.[u.id], 1)
  const children = s.field.filter((t) => t.owner === u.id)
  if (Object.keys(a.independents ?? {}).some((id) => !children.some((t) => t.id === id)))
    throw Error('Unknown Independent')
  for (const child of children) {
    const selected = a.independents?.[child.id]
    const labels = child.body!.labels
    const forced = child.body!.bindings.some((b) => b.id === 'independent.x-summon')
    if (forced && selected != null) throw Error('Starts removed')
    if (!forced && selected === undefined && (labels.includes('Summon') || labels.includes('Detached')))
      throw Error('Choose Independent deployment')
    const zone = forced || selected === null ? undefined : (selected ?? a.zone)
    if (zone !== undefined && !zones.includes(zone)) throw Error('Occupied deployment zone')
    deploy(u, child, zone, 1, 0, true)
    if (!child.removed) activation(child, a.activated?.[child.id], 1)
  }
  syncEnvironment(s)
  if (++c.slot === c.order.length) {
    c.stage = 'deploymentSkills'
    c.slot = 0
  }
  s.time.active = c.order[c.slot].id
}
export function consequence(pc: Unit, seed: number, legacyEconomy = false) {
  const r = stream((seed ^ 0x1738d49f) >>> 0)
  const names = pc.catalog
    .filter(
      ({ purchase: p }) =>
        ['Action', 'Reaction'].includes(p.fn) &&
        (legacyEconomy ||
          (!p.labels.includes('Transferable') &&
            !p.bindings.some((b) => b.id === 'reward.uses' || b.id === 'reward-restriction.no-reset')))
    )
    .map((i) => i.purchase.name)
  // Replay earlier Journeys and the original duel with their exact purchases.
  const name = 'Rattled'
  let unique = name
  for (let i = 2; pc.catalog.some((p) => p.purchase.name === unique); i++) unique = name + ' ' + i
  return generateSkill(r.draw(2 ** 32), {
    name: unique,
    purpose: 'Flaw',
    points: 55,
    context: { skills: names },
    required: [
      names.length ? { id: 'flaw-bane.hinder-x', x: r.pick(names) } : 'flaw-bane.hinder-initiative',
    ],
  })
}
function outcome(c: Combat) {
  const s = c.state
  const pc = find(c, 'player')
  if (pc.defeated) {
    c.stage = 'defeat'
    if (c.evidence) {
      const e = c.evidence
      if (e.failedRound !== s.time.round) delete e.failed
      if (s.field.some((u) => !u.allied && !u.defeated && !u.removed) === false) e.recurs = false
      c.offer = personalConsequence(c.player, c.seed, e, pc).purchase
    } else c.offer = consequence(pc, c.seed, s.legacyEconomy)
  } else if (c.objectives.some((g) => g.endsCombat && g.status === 'completed')) c.stage = 'objective'
  else if (
    !s.field.some(
      (u) =>
        !u.allied &&
        !u.removed &&
        (!u.owner || u.body?.bindings.some((b) => b.id === 'independent.autonomous-n'))
    )
  )
    c.stage = 'won'
}
// Non-rolled actions have the same permission and priority rules as Skills.
function authorize(u: Unit, a: Permission, payer = u, other?: Unit) {
  const otherBefore = other?.ap ?? 0
  const before = payer.ap
  const controllers = priorities(u.conditions, 'Controlled by X')
  if (controllers.length && !controllers.includes(a.controller ?? ''))
    throw Error('Controller permission required')
  if (a.forced && !controllers.length) throw Error('Missing controller')
  return () => {
    const paid = payer.ap < before || (!!other && other.ap < otherBefore)
    if (paid && payer !== u) {
      const controls = priorities(payer.conditions, 'Controlled by X')
      if (controls.length && !controls.includes(a.payerController ?? ''))
        throw Error('Owner permission required')
    }
    if (a.forced) decay(u.conditions, 'forced')
    refresh(u)
  }
}
function advance(c: Combat) {
  const s = c.state
  for (const u of s.field) {
    if (!u.allied) {
      u.marks = []
      if (u.defeated) {
        u.removed = true
        u.recoveryLocked = true
        u.ap = 0
      }
    }
  }
  for (const source of s.field)
    if (source.removed || source.defeated)
      for (const target of s.field)
        if (!target.removed) decay(target.conditions, 'controllerTurnOrDefeat', source.id)
  if (c.stage !== 'deploy') assess(c.objectives, s)
  while (!s.stack.length && !s.jobs.length && !c.critical) {
    if (c.stage === 'deploy' || c.stage === 'deploymentSkills') return
    if (c.stage === 'roundEnd') assess(c.objectives, s, true)
    outcome(c)
    if (c.offer || finished(c)) {
      s.skills.length = 0
      s.conditions.length = 0
      s.suspended.length = 0
      s.ended = true
      return
    }
    if (c.stage === 'roundEnd') {
      const round = s.time.round + 1
      roundBoundary(s, 'roundStart', round)
      s.time.round = round
      c.stage = 'roundStart'
      c.slot = 0
    } else if (c.stage === 'roundStart' || c.stage === 'turnEnd') {
      const ids = s.time.round === 2 ? c.surprise : turnOrder(c.order)
      if (c.slot === ids.length) {
        roundBoundary(s, 'roundEnd', s.time.round)
        c.stage = 'roundEnd'
      } else {
        openTurn(s, ids[c.slot++], s.time.round)
        c.stage = 'turn'
      }
    } else if (
      c.stage === 'turn' &&
      find(c, s.time.active).removed &&
      !s.field.some((u) => u.owner === s.time.active && !u.removed)
    ) {
      closeTurn(s)
      c.stage = 'turnEnd'
    } else return
  }
}
function choices(c: Combat, a: Use): Declaration {
  const u = find(c, a.id)
  const p = u.catalog.find((i) => i.purchase.name === a.name)?.purchase
  if (!p) throw Error('Unknown Skill')
  if (c.stage === 'deploymentSkills' && (u.owner ?? u.id) !== c.state.time.active)
    throw Error('Deployment order')
  const omit = a.choice.omit?.map((i) => {
    if (!Number.isInteger(i) || !p.bindings[i]) throw Error('Unknown omission')
    return p.bindings[i]
  })
  return {
    ...a.choice,
    omit,
    critical: undefined,
    lose: undefined,
    deployment: c.stage === 'deploymentSkills',
  }
}
export function previewUse(c: Combat, a: Use) {
  if (c.critical || c.stage === 'deploy' || finished(c) || c.offer) throw Error('Not a Skill window')
  return preview(c.state, a.id, a.name, choices(c, a))
}
function use(c: Combat, a: Use, decision?: Critical) {
  const choice = choices(c, a)
  if (decision) {
    const effect = decision.effect
    if (effect === 'own' || effect === 'owner') choice.lose = effect
    else choice.critical = effect
  }
  try {
    const roll = declare(c.state, a.id, a.name, choice)
    delete c.critical
    return roll
  } catch (e) {
    if (!(e instanceof CriticalChoice) || decision) throw e
    c.critical = { use: a, roll: e.roll }
  }
}
export function finished(c: Combat) {
  return c.stage === 'objective' || c.stage === 'won' || c.stage === 'dead' || c.stage === 'survived'
}
// Crawl escape is a Journey decision. A pending Critical must settle its costs first.
export function canFlee(c: Combat) {
  return !finished(c) && !c.offer && !c.critical && !find(c, 'player').defeated
}
function apply(c: Combat, a: Input) {
  const s = c.state
  if (finished(c)) throw Error('Combat over')
  if (c.stage === 'defeat' || c.stage === 'confirm') {
    if (c.stage === 'defeat' && a.type === 'accept') {
      if (c.evidence) acceptConsequence(c.player, c.offer!)
      else c.player.skills.push(c.offer!)
      c.stage = 'survived'
    } else if (c.stage === 'defeat' && a.type === 'death') c.stage = 'confirm'
    else if (c.stage === 'confirm' && a.type === 'cancel') c.stage = 'defeat'
    else if (c.stage === 'confirm' && a.type === 'confirm') c.stage = 'dead'
    else throw Error('Death or Consequence')
    return
  }
  if (c.critical) {
    if (a.type !== 'critical') throw Error('Pending Critical decision')
    return use(c, c.critical.use, a)
  }
  if (c.stage === 'deploy') {
    if (a.type !== 'deploy') throw Error('Deploy first')
    return place(c, a)
  }
  const w = windowFor(s)
  if (w.compel) {
    if (a.type !== 'compel') throw Error('Choose AP payer for Compel')
    return payCompel(s, a.id, a.payer)
  }
  if (a.type === 'use') return use(c, a)
  if (a.type === 'pass') return pass(s, a.choices)
  if (w.required.length) throw Error('Automatic Reaction pending')
  if (a.type === 'resolve') return resolveNext(s, w.pending[a.index], a.choice)
  if (a.type === 'universal') return universal(s, a.id, a.name)
  if (w.pending.length || w.phase !== 'idle' || w.health.length || w.stamina)
    throw Error('Pending event')
  if (c.stage === 'deploymentSkills') {
    if (a.type !== 'end') throw Error('Deployment Skills only')
    if (++c.slot < c.order.length) s.time.active = c.order[c.slot].id
    else {
      roundBoundary(s, 'roundEnd', 1)
      c.stage = 'roundEnd'
    }
    return
  }
  if (c.stage !== 'turn') throw Error('Outside turn')
  if (a.type === 'end') {
    closeTurn(s)
    c.stage = 'turnEnd'
    return
  }
  if (a.type === 'transfer') {
    const from = find(c, a.from),
      to = find(c, a.to),
      payer = find(c, a.payer)
    if ((from.owner ?? from.id) !== s.time.active || from.defeated) throw Error('Cannot transfer')
    const give = authorize(from, a, payer)
    const receive = payer === to ? authorize(to, { controller: a.recipientController }) : undefined
    if (
      !s.legacyEconomy &&
      from.catalog.some(
        ({ purchase: p }) =>
          p.fn === 'Flaw' && p.bindings.some((b) => b.id === 'flaw-bane.hinder-x' && b.x === a.name)
      )
    )
      throw Error('A Flaw requires this Skill')
    handover(from, to, a.name, payer, s.field)
    give()
    receive?.()
    return
  }
  if (a.type === 'release') {
    const item = s.skills[a.index]
    if (!item) throw Error('Unknown delayed Skill')
    const commit = authorize(find(c, item.owner), a)
    resume(s, { type: 'release', owner: item.owner }, item, a.choice)
    return commit()
  }
  if (
    a.type !== 'task' &&
    a.type !== 'move' &&
    a.type !== 'reduceDisable' &&
    a.type !== 'activate' &&
    a.type !== 'summon'
  )
    throw Error('Invalid command')
  const u = find(c, a.id),
    owner = find(c, s.time.active)
  if ((u.owner ?? u.id) !== owner.id) throw Error('Not your turn')
  if (a.type === 'summon') {
    if (owner.defeated || owner.removed) throw Error('Cannot summon')
    const commit = authorize(owner, a)
    deploy(owner, u, a.zone ?? undefined, s.time.round, s.time.turn)
    if (!u.removed) activation(u, a.activated, s.time.round)
    commit()
  } else {
    if (
      u.defeated ||
      u.removed ||
      (owner.defeated && !u.body?.bindings.some((b) => b.id === 'independent.autonomous-n'))
    )
      throw Error('Cannot act')
    const payer = a.type === 'activate' ? u : find(c, a.payer ?? a.id)
    const commit = authorize(u, a, payer, a.type === 'activate' && u.owner ? owner : undefined)
    if (a.type === 'task') work(c.objectives, a.name, u, payer)
    else if (a.type === 'move') beginMovement(s, u.id, a.zone, payer.id)
    else if (a.type === 'reduceDisable') {
      const disabled = active(u.conditions.filter((d) => !d.environment && !d.permanent)).find(
        (d) => d.label === 'Disable X' && d.x === a.skill
      )
      if (!disabled) throw Error('No reducible Disable')
      spendPoint(u, payer)
      reduce(u.conditions, 'Bane', nameOf(disabled), 1)
    } else
      activate(u, a.name, a.boons, a.enable, s.time.round, false, {
        owner: u.owner ? owner : undefined,
        ownAP: a.ownAP,
        payerController: a.payerController,
      })
    commit()
  }
  syncEnvironment(s)
  if (a.type === 'summon' && !u.removed) onRedeploy(s, u)
}
// Keep rejected commands atomic, including commands that select several
// deployments, or resolve one of several simultaneous effects.
export function reportStep(current: Combat, input: Input) {
  const next = structuredClone(current)
  const result = apply(next, structuredClone(input))
  if (
    next.evidence &&
    input.type === 'pass' &&
    result &&
    typeof result === 'object' &&
    'results' in result
  )
    observe(current, next, next.evidence, result, input.choices?.order)
  if (!next.offer && !finished(next)) advance(next)
  if (next.stage === 'turn' && !next.critical) settleCompel(next.state)
  reconcileRewards(next.player, next.state.field)
  return { next, result }
}
export function stepCombat(current: Combat, input: Input) {
  return reportStep(current, input).next
}
export function replayCombat(spec: Setup, inputs: Input[], prior?: Unit[]) {
  return inputs.reduce(stepCombat, combat(spec, prior))
}

// Preserve the final event state for inspection. Return a separate scene
// snapshot with temporary effects, resettable uses and removal locks cleared.
export function afterCombat(c: Combat, exit: 'finish' | 'flee' = 'finish') {
  if (exit === 'flee') {
    if (!canFlee(c)) throw Error('Cannot flee now')
  } else if (!finished(c)) throw Error('Unfinished combat')
  const field = structuredClone(c.state.field)
  for (const u of field) {
    u.ap = 0
    finishScene(u)
  }
  if (c.stage === 'survived') {
    const u = field.find((a) => a.id === 'player')!
    const gained = unit({ ...u, conditions: [] }, 0, [c.offer!])
    // The combat snapshot still shows the pre-decision Flaw. Replace its
    // source in the returning party while retaining unrelated conditions.
    const prior = u.catalog.findIndex((i) => i.purchase.name === c.offer!.name)
    if (prior < 0) u.catalog.push(...gained.catalog)
    else {
      u.catalog[prior] = gained.catalog[0]
      u.conditions = u.conditions.filter((x) => x.origin !== c.offer!.name)
    }
    u.conditions.push(...gained.conditions)
    refresh(u)
  }
  return field
}

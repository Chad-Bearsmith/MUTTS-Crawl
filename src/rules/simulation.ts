import { lookup } from './library.ts'
// Deterministic policy for the generated PC and Enemy purchases.
// Test both sides with public declarations. Never inspect future rolls.
import {
  combat,
  deploymentZones,
  finished,
  previewUse,
  stepCombat,
  type Combat,
  type Input,
  type Setup,
} from './combat.ts'
import { windowFor } from './encounter.ts'
import { active, nameOf } from './conditions.ts'
import { removalPool } from './resolution.ts'
import type { Unit } from './runtime.ts'

// The policy knows the field and its own costs. The engine alone decides
// legality. Never roll speculatively or inspect the RNG during a preview.
type Use = Extract<Input, { type: 'use' }>
export function choose(c: Combat, u: Unit, target: Unit, reaction: boolean) {
  let best: { cmd: Use; score: number } | undefined
  const frame = c.state.stack.at(-1)
  const before = !frame?.event.resolved
  const damaged = u.damage > 0
  for (const { purchase: p } of u.catalog) {
    if (p.fn !== (reaction ? 'Reaction' : 'Action')) continue
    const has = (t: string) => p.labels.includes(t)
    const attack = has('Attack')
    const dest = attack ? target : u
    if (attack && (u.allied === target.allied || target.removed || target.defeated)) continue
    let score = 0
    if (reaction) {
      if (has('Defend') && before && frame!.event.initial! >= 0 && frame!.event.tags.includes('Attack'))
        score = 1000
      else if (
        has('Support') &&
        before &&
        frame!.event.source === u.id &&
        frame!.event.tags.includes('Stamina')
      )
        score = 1
      else if (has('Recover') && damaged && !before) score = 1
      else if (attack && before && frame!.event.source === target.id) score = 1
      else continue
    } else if (attack) {
      score = 100
      // Use a secondary attack while its debuff is useful. A target in
      // finishing range favors the highest adjusted Skill Total instead.
      if (target.threshold - target.damage > 40 && p.bindings.some((b) => b.id.startsWith('bane.')))
        score += 25
    } else if (has('Recover') && damaged && u.damage * 2 >= u.threshold && has('Cooldown 2')) score = 500
    else if (
      has('Remove Bane') &&
      u.ap > 1 &&
      removalPool(dest.conditions, p.bindings).some((c) => c.kind === 'Bane')
    )
      score = 500
    else continue
    const choice: Use['choice'] = { targets: [dest.id] }
    const types = p.bindings.filter((b) => b.id.startsWith('damage.'))
    if (types.length > 1) choice.damage = lookup(types[0].id).label
    if (p.labels.some((l) => l.startsWith('Remove'))) {
      const options = removalPool(dest.conditions, p.bindings).filter(
        (b) => b.kind === (attack ? 'Boon' : 'Bane')
      )
      if (options.length)
        choice.remove = { [dest.id]: options.slice(0, has('Multiremoval') ? options.length : 1) }
    }
    const free = p.labels.some((l) => l === 'Innate' || l.endsWith(' Free'))
    for (const f of free ? [true, false] : [false]) {
      const cmd: Use = { type: 'use', id: u.id, name: p.name, choice: { ...choice, free: f } }
      if (u.owner) cmd.choice.ownAP = f ? 0 : Math.min(1, u.ap)
      let preview
      try {
        preview = previewUse(c, cmd)
      } catch (e) {
        if (!(e instanceof Error)) throw e
        continue
      }
      const value =
        score +
        preview.total +
        (preview.mode === 'advantage' ? 18 : preview.mode === 'disadvantage' ? -18 : 0)
      if (!best || value > best.score) best = { cmd, score: value }
      break
    }
  }
  return best?.cmd
}
export function decide(c: Combat): Input {
  if (finished(c)) throw Error('Combat over')
  if (c.critical) {
    // SRD 42 [Automatic]. Maximize positive degrees. At zero, take
    // Advantage instead. Spend the actor's own AP first on a failure.
    const { degrees } = c.critical.roll
    return { type: 'critical', effect: degrees > 0 ? 'double' : degrees === 0 ? 'flair' : 'own' }
  }
  if (c.stage === 'defeat') return { type: 'accept' }
  if (c.stage === 'confirm') return { type: 'cancel' }
  const s = c.state
  const u = s.field.find((t) => t.id === s.time.active)!
  const children = s.field.filter((t) => t.owner === u.id)
  if (c.stage === 'deploy') {
    const zone = deploymentZones(c)[0]
    const independents = Object.fromEntries(
      children.map((t) => [
        t.id,
        t.body!.bindings.some((b) => b.id === 'independent.x-summon') ? null : zone,
      ])
    )
    // The simulation opts into each freely available Boon. A Passive
    // with [X Activation] must always begin with all its Boons off.
    const activated: Record<string, Record<string, string[]>> = {}
    for (const member of [u, ...children]) {
      if (independents[member.id] === null) continue
      const options = member.catalog.filter((i) => i.purchase.labels.includes('Activated'))
      if (!options.length) continue
      activated[member.id] = Object.fromEntries(
        options.map(({ purchase: p }) => [
          p.name,
          p.bindings.some((b) => b.id === 'restriction.x-activation')
            ? []
            : member.conditions.filter((b) => b.origin === p.name).map(nameOf),
        ])
      )
    }
    return {
      type: 'deploy',
      zone,
      independents,
      ...(Object.keys(activated).length ? { activated } : {}),
    }
  }
  const w = windowFor(s)
  if (w.compel) return { type: 'compel', id: w.compel.id, payer: w.compel.payers[0] }
  if (w.required.length) {
    const r = w.required[0],
      { targets, free, ownAP } = r.commands[0]

    return { type: 'use', id: r.actor, name: r.name, choice: { targets, free, ownAP } }
  }
  if (w.pending.length) return { type: 'resolve', index: 0 }
  const frame = s.stack.at(-1)
  if (frame) {
    if (c.stage !== 'deploymentSkills') {
      const source = s.field.find((t) => t.id === frame.event.source)
      for (const id of frame.event.targets) {
        const actor = s.field.find((t) => t.id === id)
        if (!actor || actor.removed) continue
        const a = choose(c, actor, source ?? actor, true)
        if (a) return a
      }
    }
    return { type: 'pass' }
  }
  if (w.health.length) return { type: 'universal', id: w.health[0], name: 'Health' }
  if (w.stamina) return { type: 'universal', id: u.id, name: 'Stamina' }
  if (c.stage === 'turn') {
    for (const goal of c.objectives) {
      if (
        goal.kind !== 'task' ||
        goal.status !== 'open' ||
        goal.allied !== u.allied ||
        u.defeated ||
        u.removed ||
        !u.ap
      )
        continue
      if (u.zone === goal.zone) return { type: 'task', name: goal.name, id: u.id }
      if (!active(u.conditions).some((b) => b.label === 'Immobile'))
        return { type: 'move', id: u.id, zone: u.zone + Math.sign(goal.zone - u.zone) }
    }
    const target = s.field.find((t) => !t.removed && t.allied !== u.allied)
    if (target)
      for (const actor of [...children, u]) {
        if (actor.removed || actor.defeated || (!actor.ap && !actor.owner)) continue
        const a = choose(c, actor, target, false)
        if (a) return a
      }
  }
  return { type: 'end' }
}
export function simulate(spec: Setup, limit = 2000) {
  let c = combat(spec)
  const commands: Input[] = []
  let reactions = 0
  while (!finished(c)) {
    if (commands.length >= limit)
      throw Error('Simulation command limit at seed ' + spec.seed + ', round ' + c.state.time.round)
    const cmd = decide(c)
    if (cmd.type === 'use' && c.state.stack.length) reactions++
    commands.push(cmd)
    c = stepCombat(c, cmd)
  }
  return { combat: c, commands, reactions }
}

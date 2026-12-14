// Deterministic policy for the generated PC and Basic Enemy purchases.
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
import type { Unit } from './runtime.ts'

function choose(c: Combat, u: Unit, target: string, reaction: boolean) {
  for (const { purchase: p } of u.catalog) {
    if (p.fn !== (reaction ? 'Reaction' : 'Action')) continue
    if (reaction ? !p.labels.includes('Defend') : !p.labels.includes('Attack')) continue
    const free = p.labels.some((l) => l === 'Innate' || l.endsWith(' Free'))
    for (const f of free ? [true, false] : [false]) {
      const a: Input = { type: 'use', id: u.id, name: p.name, choice: { targets: [target], free: f } }
      if (u.owner) a.choice.ownAP = f ? 0 : Math.min(1, u.ap)
      try {
        previewUse(c, a)
        return a
      } catch (e) {
        if (!(e instanceof Error)) throw e
      }
    }
  }
}
export function decide(c: Combat): Input {
  if (finished(c)) throw Error('Combat over')
  if (c.critical) return { type: 'critical', effect: c.critical.roll.degrees >= 0 ? 'double' : 'own' }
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
    return { type: 'deploy', zone, independents }
  }
  const w = windowFor(s)
  if (w.required.length) {
    const r = w.required[0],
      { targets, free, ownAP } = r.commands[0]
    return { type: 'use', id: r.actor, name: r.name, choice: { targets, free, ownAP } }
  }
  if (w.pending.length) return { type: 'resolve', index: 0 }
  const frame = s.stack.at(-1)
  if (frame) {
    if (
      c.stage !== 'deploymentSkills' &&
      w.phase === 'before' &&
      frame.event.tags.includes('Attack') &&
      frame.event.initial! >= 0
    ) {
      for (const target of frame.event.targets) {
        const actor = s.field.find((t) => t.id === target)
        if (!actor || actor.removed) continue
        const a = choose(c, actor, target, true)
        if (a) return a
      }
    }
    return { type: 'pass' }
  }
  if (w.health.length) return { type: 'universal', id: w.health[0], name: 'Health' }
  if (w.stamina) return { type: 'universal', id: u.id, name: 'Stamina' }
  if (c.stage === 'turn') {
    const target = s.field.find((t) => !t.removed && t.allied !== u.allied)
    if (target)
      for (const actor of [...children, u]) {
        if (actor.removed || actor.defeated || (!actor.ap && !actor.owner)) continue
        const a = choose(c, actor, target.id, false)
        if (a) return a
      }
  }
  return { type: 'end' }
}
export function simulate(spec: Setup, limit = 2000) {
  let c = combat(spec)
  const commands: Input[] = []
  while (!finished(c)) {
    if (commands.length >= limit)
      throw Error('Simulation command limit at seed ' + spec.seed + ', round ' + c.state.time.round)
    const cmd = decide(c)
    commands.push(cmd)
    c = stepCombat(c, cmd)
  }
  return { combat: c, commands }
}

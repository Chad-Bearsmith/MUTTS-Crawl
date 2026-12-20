// Fixed purchases for tests of transfer, timing, upgrades and recorded commands.
// Recompile from the original bindings so these rule cases survive draft changes.
import { compile } from '../src/rules/construction.ts'
import { extend, type Build, type EnemyPackage } from '../src/rules/build.ts'
import type { Binding } from '../src/rules/library.ts'
import type { Context } from '../src/rules/bindings.ts'
import { setup } from '../src/rules/combat.ts'
type Example = [string, (Binding | string)[]]
// prettier-ignore
const cases: Record<number, [number, Example[], [Example,Example]?]> = {
  0: [43, [
    ["Starfall", ["function.action","effect.attack","damage.piercing","range.any"]],
    ["Reed Guard", ["function.reaction","trigger.on-attack","opposition.defend",{"id":"unique.n-free","n":1},"restriction.reactive","range.self-only"]],
    ["Briar Echo", ["function.action","effect.attack","damage.fire",{"id":"bane.recurring-x","x":"Psychic"},"restriction.if-wounded","range.same-zone","range.distance-1"]],
    ["Halo", ["function.passive",{"id":"boon.boost-x-universal-or-category","x":"Attack"}]],
    ["Spring Tide", ["function.action","effect.recover","unique.unerring","range.self"]],
    ["Cloud Step", ["function.action","effect.move","unique.lucky","range.self"]],
  ]],
  1: [54, [
    ["Starfall", ["function.action","effect.attack","damage.void","range.any"]],
    ["Reed Guard", ["function.reaction","trigger.on-attack","opposition.defend","unique.lucky","restriction.reactive","range.self-only"]],
    ["Briar Echo", ["function.action","effect.attack","damage.radiant",{"id":"bane.delayed-n-x","n":1,"x":{"id":"bane.recurring-x","x":"Void"}},"restriction.cooldown-1","range.same-zone","range.distance-1"]],
    ["Glowseed", ["function.action","effect.bolster",{"id":"boon.z-boon","z":"Moon Dust"},"unique.lucky","range.self"]],
    ["Spring Tide", ["function.action","effect.recover","unique.lucky",{"id":"restriction.use-n-x","x":"Moon Dust","n":3},"range.self"]],
    ["Cloud Step", ["function.action","effect.move","unique.deployment","range.self"]],
  ]],
  3: [57, [
    ["Starfall", ["function.action","effect.attack","damage.bludgeoning","range.any"]],
    ["Reed Guard", ["function.reaction","trigger.on-attack","opposition.defend","unique.lucky","restriction.reactive","range.self-only"]],
    ["Briar Echo", ["function.action","effect.attack","damage.electric","bane.immobile","restriction.if-wounded","range.same-zone","range.distance-1"]],
    ["Halo", ["function.passive","boon.hidden"]],
    ["Spring Tide", ["function.action","effect.recover","unique.lucky","range.self"]],
    ["Cloud Step", ["function.action","effect.move","unique.deployment","range.self"]],
  ]],
  5: [56, [
    ["Starfall", ["function.action","effect.attack","damage.fire","range.any"]],
    ["Reed Guard", ["function.reaction","trigger.on-attack","opposition.defend",{"id":"unique.n-free","n":1},"restriction.reactive","range.self-only"]],
    ["Briar Echo", ["function.action","effect.attack","damage.slashing",{"id":"bane.cumulative-x","x":{"id":"bane.amplify-x","x":"Fire"}},"unique.delay","restriction.cooldown-2","range.same-zone","range.distance-1"]],
    ["Glowseed", ["function.action","effect.bolster",{"id":"boon.z-boon","z":"Star Salt"},"unique.lucky","range.self"]],
    ["Spring Tide", ["function.action","effect.recover","unique.lucky",{"id":"restriction.use-n-x","x":"Star Salt","n":3},"range.self"]],
    ["Cloud Step", ["function.reaction",{"id":"trigger.on-x","x":{"id":"restriction.use-n-x","x":"Star Salt"}},"effect.move","unique.innate","range.self-only"]],
  ]],
  7: [35, [
    ["Starfall", ["function.action","effect.attack","damage.fire","range.any"]],
    ["Reed Guard", ["function.reaction","trigger.on-attack","opposition.defend","unique.lucky","restriction.reactive","range.self-only"]],
    ["Briar Echo", ["function.action","effect.attack","damage.psychic",{"id":"bane.hinder-x-function","x":"Action"},"restriction.if-wounded","range.same-zone","range.distance-1"]],
    ["Halo", ["function.passive","boon.hidden"]],
    ["Spring Tide", ["function.action","effect.recover","unique.lucky","range.self"]],
    ["Cloud Step", ["function.action","effect.move","unique.lucky","range.self"]],
  ]],
  8: [39, [
    ["Starfall", ["function.action","effect.attack","damage.fire","range.any"]],
    ["Reed Guard", ["function.reaction","trigger.on-attack","opposition.defend","unique.lucky","restriction.reactive","range.self-only"]],
    ["Briar Echo", ["function.action","effect.attack","damage.bludgeoning",{"id":"bane.hinder-x-function","x":"Action"},"unique.delay","restriction.cooldown-2","range.same-zone","range.distance-1"]],
    ["Halo", ["function.passive",{"id":"boon.boost-x-universal-or-category","x":"Attack"}]],
    ["Spring Tide", ["function.action","effect.recover","unique.lucky","range.self"]],
    ["Cloud Step", ["function.action","effect.move","unique.deployment","range.self"]],
  ]],
  11: [50, [
    ["Starfall", ["function.action","effect.attack","damage.electric","range.any"]],
    ["Reed Guard", ["function.reaction","trigger.on-attack","opposition.defend",{"id":"unique.n-free","n":1},"restriction.reactive","range.self-only"]],
    ["Briar Echo", ["function.action","effect.attack","damage.cold",{"id":"bane.cumulative-x","x":{"id":"bane.hinder-x-function","x":"Action"}},"restriction.cooldown-2","range.same-zone","range.distance-1"]],
    ["Glowseed", ["function.action","effect.bolster",{"id":"boon.z-boon","z":"Glow"},"unique.lucky","range.self"]],
    ["Spring Tide", ["function.action","effect.recover","unique.unerring",{"id":"restriction.use-n-x","x":"Glow","n":2},"range.self"]],
    ["Cloud Step", ["function.reaction",{"id":"trigger.on-x","x":{"id":"restriction.use-n-x","x":"Glow"}},"effect.move","unique.innate","range.self-only"]],
  ]],
  14: [48, [
    ["Starfall", ["function.action","effect.attack","damage.acid","range.any"]],
    ["Reed Guard", ["function.reaction","trigger.on-attack","opposition.defend","unique.lucky","restriction.reactive","range.self-only"]],
    ["Bell Wisp", ["function.independent","independent.self-directed",{"id":"independent.autonomous-n","n":1}]],
    ["Briar Echo", ["function.action","effect.attack","damage.cold",{"id":"bane.recurring-x","x":"Fire"},"unique.delay","restriction.cooldown-2","range.same-zone","range.distance-1"]],
    ["Halo", ["function.passive","unique.shared",{"id":"boon.boost-x-damage-bane-boon","x":"Acid"}]],
    ["Spring Tide", ["function.action","effect.recover","unique.ignore","restriction.cooldown-1","range.self"]],
  ], [
    ["Tin Chorus", ["function.action","effect.attack","damage.bludgeoning","range.any"]],
    ["Dented Bell", ["flaw.function","flaw.if-wounded",{"id":"bane.recurring-x","x":"Acid"}]],
  ]],
  23: [37, [
    ["Starfall", ["function.action","effect.attack","damage.acid","range.any"]],
    ["Reed Guard", ["function.reaction","trigger.on-attack","opposition.defend","unique.innate","restriction.reactive","range.self-only"]],
    ["Briar Echo", ["function.action","effect.attack","damage.bludgeoning",{"id":"bane.misfortune-x-function","x":"Action"},"restriction.cooldown-1","range.same-zone","range.distance-1"]],
    ["Halo", ["function.passive",{"id":"boon.boost-x-universal-or-category","x":"Attack"}]],
    ["Spring Tide", ["function.action","effect.recover","unique.unerring","range.self"]],
    ["Cloud Step", ["function.action","effect.move","unique.unerring","range.self"]],
  ]],
  26: [50, [
    ["Starfall", ["function.action","effect.attack","damage.bludgeoning","range.any"]],
    ["Reed Guard", ["function.reaction","trigger.on-attack","opposition.defend",{"id":"unique.n-free","n":1},"restriction.reactive","range.self-only"]],
    ["Briar Echo", ["function.action","effect.attack","damage.radiant",{"id":"bane.misfortune-x-function","x":"Action"},"restriction.if-wounded","range.same-zone","range.distance-1"]],
    ["Glowseed", ["function.action","effect.bolster",{"id":"boon.z-boon","z":"Cinder"},"unique.lucky","range.self"]],
    ["Spring Tide", ["function.action","effect.recover","unique.unerring",{"id":"restriction.use-n-x","x":"Cinder","n":1},"range.self"]],
    ["Cloud Step", ["function.reaction",{"id":"trigger.on-x","x":{"id":"restriction.use-n-x","x":"Cinder"}},"effect.move","unique.innate","range.self-only"]],
  ]],
  43: [65, [
    ["Starfall", ["function.action","effect.attack","damage.bludgeoning","range.any"]],
    ["Reed Guard", ["function.reaction","trigger.on-attack","opposition.defend",{"id":"unique.n-free","n":1},"restriction.reactive","range.self-only"]],
    ["Briar Echo", ["function.action","effect.attack","damage.slashing",{"id":"bane.cumulative-x","x":{"id":"bane.amplify-x","x":"Bludgeoning"}},"unique.delay","restriction.if-wounded","range.same-zone","range.distance-1"]],
    ["Glowseed", ["function.action","effect.bolster",{"id":"boon.z-boon","z":"Moon Dust"},"unique.lucky","range.self"]],
    ["Spring Tide", ["function.action","effect.recover","unique.lucky",{"id":"restriction.use-n-x","x":"Moon Dust","n":3},"range.self"]],
    ["Cloud Step", ["function.reaction",{"id":"trigger.on-x","x":{"id":"restriction.use-n-x","x":"Moon Dust"}},"effect.move","unique.innate","range.self-only"]],
  ]],
  56: [39, [
    ["Starfall", ["function.action","effect.attack","damage.slashing","range.any"]],
    ["Reed Guard", ["function.reaction","trigger.on-attack","opposition.defend",{"id":"unique.n-free","n":1},"restriction.reactive","range.self-only"]],
    ["Briar Echo", ["function.action","effect.attack","damage.electric",{"id":"bane.misfortune-x-function","x":"Action"},"unique.delay","restriction.cooldown-2","range.same-zone","range.distance-1"]],
    ["Glowseed", ["function.action","effect.bolster",{"id":"boon.z-boon","z":"Star Salt"},"unique.lucky","range.self"]],
    ["Spring Tide", ["function.action","effect.recover","unique.ignore",{"id":"restriction.use-n-x","x":"Star Salt","n":1},"restriction.cooldown-1","range.self"]],
    ["Cloud Step", ["function.reaction",{"id":"trigger.on-x","x":{"id":"restriction.use-n-x","x":"Star Salt"}},"effect.move","unique.innate","range.self-only"]],
  ]],
  59: [47, [
    ["Starfall", ["function.action","effect.attack","damage.piercing","range.any"]],
    ["Reed Guard", ["function.reaction","trigger.on-attack","opposition.defend",{"id":"unique.n-free","n":1},"restriction.reactive","range.self-only"]],
    ["Briar Echo", ["function.action","effect.attack","damage.bludgeoning",{"id":"bane.cumulative-x","x":{"id":"bane.amplify-x","x":"Piercing"}},"restriction.cooldown-1","range.same-zone","range.distance-1"]],
    ["Glowseed", ["function.action","effect.bolster",{"id":"boon.z-boon","z":"Moon Dust"},"unique.lucky","range.self"]],
    ["Spring Tide", ["function.action","effect.recover","unique.unerring",{"id":"restriction.use-n-x","x":"Moon Dust","n":2},"range.self"]],
    ["Cloud Step", ["function.action","effect.move","unique.lucky","range.self"]],
  ]],
  222: [41, [
    ["Starfall", ["function.action","effect.attack","damage.piercing","range.any"]],
    ["Reed Guard", ["function.reaction","trigger.on-attack","opposition.defend","unique.unerring","restriction.reactive","range.self-only"]],
    ["Bell Wisp", ["function.independent","independent.summon"]],
    ["Briar Echo", ["function.action","effect.attack","damage.psychic",{"id":"bane.delayed-n-x","n":1,"x":{"id":"bane.blind"}},"restriction.cooldown-2","range.same-zone","range.distance-1"]],
    ["Glowseed", ["function.action","effect.bolster",{"id":"boon.z-boon","z":"Cinder"},"unique.lucky","range.self"]],
    ["Spring Tide", ["function.action","effect.recover","unique.unerring",{"id":"restriction.use-n-x","x":"Cinder","n":3},"range.self"]],
  ], [
    ["Tin Chorus", ["function.action","effect.attack","damage.bludgeoning","range.any"]],
    ["Dented Bell", ["flaw.function",{"id":"flaw.over-n-10-wounded","n":2},{"id":"bane.recurring-x","x":"Radiant"}]],
  ]],
}
export const examples = Object.keys(cases).map(Number)
export function exampleBuild(seed: number): Build {
  const [hp, items, child] = cases[seed]
  const universal = ['Health', 'Stamina'].map((s, i) =>
    compile(s, i ? 100 - hp : hp, [{ id: 'function.universal' }])
  )
  let context: Context = { skills: ['Health', 'Stamina'] }
  function buy([name, tags]: Example, independent = false) {
    const p = compile(
      name,
      100,
      tags.map((b) => (typeof b === 'string' ? { id: b } : b)),
      { context, independent }
    )
    context = extend(context, p)
    return p
  }
  const skills = items.map((p) => buy(p))
  const independent = child
    ? [{ ownerSkill: 'Bell Wisp', skills: [buy(child[0], true)], flaws: [buy(child[1], true)] }]
    : []
  return { seed, universal, skills, independent }
}
export function exampleSetup(seed: number, tier?: EnemyPackage) {
  return { ...setup(seed, tier), player: exampleBuild(seed) }
}

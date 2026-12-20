// SRD 35 Skills and Trigger Events. These recipes only describe purchases.
// Callers use the live compiler, tag prices, funding checks and targets.
import { stream } from '../construction.ts'
import { favorInnate } from '../innate.ts'
import type { Binding } from '../library.ts'
export type Tag = string | Binding
export type Buy = (name: string, ...tags: Tag[]) => void
export const x = (id: string, x: string | Binding): Binding => ({ id, x })
export const n = (id: string, n: number): Binding => ({ id, n })
export const free = n('unique.n-free', 1),
  cd = 'restriction.cooldown-1',
  rest = 'restriction.cooldown-2'
export const own = 'restriction.self-active',
  other = 'restriction.reactive',
  self = 'range.self-only'
export const notMe = 'restriction.if-not-targeted',
  success = 'restriction.if-success',
  fail = 'restriction.if-failure'
export const hurt = 'restriction.if-wounded',
  half = n('restriction.over-n-10-wounded', 5)
export const hide = 'boon.hidden',
  quick = 'boon.boost-initiative',
  clean = 'effect.remove-bane',
  move = 'effect.move',
  heal = 'effect.recover',
  aid = 'effect.support',
  grant = 'effect.bolster'
export const boost = (v: string) => x('boon.boost-x-universal-or-category', v)
export const luck = (v: string) => x('boon.fortune-x-universal-or-category', v)
export const edge = (v: string) => x('boon.fortune-x-damage-bane-boon', v)
export const focus = (v: string) => x('boon.boost-x-damage-bane-boon', v)
export const hinder = (v: string) => x('bane.hinder-x-universal-or-category', v)
export const recur = (v: string) => x('bane.recurring-x', v)
export const on = (v: string) => x('trigger.on-x', v)
export const hit = (v: string) => 'damage.' + v.toLowerCase()
export const at = (d: number) =>
  d === 4
    ? ['range.any']
    : ['range.same-zone', ...Array.from({ length: d }, (_, i) => 'range.distance-' + (i + 1))]
export const counter = [
  'trigger.on-attack',
  other,
  'restriction.if-targeted',
  'restriction.source-only',
  'effect.attack',
]
export const modes = {
  expose: (t: string) => [x('bane.amplify-x', t)],
  bleed: (t: string) => [recur(t)],
  snare: () => ['bane.immobile'],
  dust: () => ['bane.blind'],
  shatter: () => ['effect.remove-boon'],
  wind: () => [hinder('Stamina')],
  disarm: () => [hinder('Attack')],
  dent: () => [hinder('Defend')],
  curse: () => [x('bane.misfortune-x-universal-or-category', 'Attack')],
  doubt: () => [x('bane.misfortune-x-universal-or-category', 'Defend')],
  echo: (t: string) => [{ id: 'bane.delayed-n-x', x: recur(t), n: 1 }],
  trap: () => [{ id: 'bane.delayed-n-x', x: hinder('Stamina'), n: 1 }],
  bind: () => ['bane.immobile', hinder('Defend')],
  salt: (t: string) => [recur(t), 'bane.reduce-remove-bane'],
  clear: () => ['effect.remove-boon', 'bane.amplify-remove-boon'],
  pierce: () => ['unique.unreducable'],
  feint: () => ['unique.unreactable'],
  pulse: (t: string) => [n('restriction.draining-n', 6), recur(t)],
  trace: () => ['unique.unerring'],
  attrition: () => [hinder('Recover'), 'effect.remove-boon'],
  tar: () => ['bane.immobile', hinder('Attack')],
  rip: (t: string) => [recur(t), x('bane.amplify-x', t)],
  command: (_: string, name: string) => [x('bane.compel-x', name)],
  clean: () => [],
}
export type Mode = keyof typeof modes
const guardModes = {
  cleanse: [clean],
  shift: [move],
  block: [cd],
  brace: ['restriction.if-initial-success', clean],
  vanish: [move, hurt],
  scrub: [move, clean, cd],
  early: [n('restriction.under-n-10-wounded', 6), move],
  last: [half, clean],
  mirror: [clean, grant, luck('Defend'), rest],
  slip: [move, 'restriction.if-initial-success'],
  wound: [hurt],
  limited: [n('restriction.charges', 4), clean],
}
export type Shield = keyof typeof guardModes
export function tools(
  seed: number,
  bp: number,
  buy: Buy,
  types: string,
  reach: number,
  mode: Mode,
  title: string
) {
  const r = stream((seed ^ 0x16a65ba1) >>> 0)
  const type = r.pick(types.split('/'))
  const d = hit(type)
  const action = (name: string, ...t: Tag[]) => buy(name, 'function.action', ...t)
  const reaction = (name: string, trigger: Tag, ...t: Tag[]) =>
    buy(name, 'function.reaction', trigger, ...t)
  const passive = (name: string, ...t: Tag[]) => buy(name, 'function.passive', ...t)
  const reserve = () => r.pick([boost('Stamina'), luck('Stamina'), boost('Health')])
  const guard = (name: string, kind: Shield, extra: Tag[] = []) => {
    const innate =
      kind !== 'mirror' &&
      (bp >= 125 || kind !== 'scrub') &&
      !extra.includes('unique.shared') &&
      favorInnate(seed, bp)
    const tags: Tag[] = guardModes[kind].filter((v) => !innate || (v !== cd && v !== rest))
    if (innate && bp === 100 && ['shift', 'cleanse', 'brace'].includes(kind))
      tags.push(n('restriction.under-n-10-wounded', 7))
    reaction(
      name,
      'trigger.on-attack',
      'opposition.defend',
      other,
      self,
      innate ? 'unique.innate' : free,
      ...tags,
      ...extra
    )
  }
  const signature = () => action(title, 'effect.attack', d, ...at(reach), ...modes[mode](type, title))
  return { type, d, r, action, reaction, passive, guard, reserve, signature }
}

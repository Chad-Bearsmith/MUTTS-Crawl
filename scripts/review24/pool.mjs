// Candidate acquisition policy, imported only by review tools. All costs and
// checks come from normal purchases. No change to the release RNG or saves.
import { powerBand } from '../../src/encounters/scaling.ts'
import { inventory, item, price, roll, stock } from '../../src/journey/goods.ts'
import { compile, stream } from '../../src/rules/construction.ts'
import { budget } from '../../src/rules/creation.ts'
import { lookup } from '../../src/rules/library.ts'
import { stepParty } from '../../src/rules/party.ts'
import { insertChoice, tags } from './choices.mjs'

const hasMode = (p) => p.bindings.some((t) => Object.values(tags).some((tag) => tag.id === t.id))
const compatible = (s, p) => {
  if (
    p.fn !== 'Action' ||
    hasMode(p) ||
    p.labels.some((l) =>
      [
        'No Improvement',
        'Automatic',
        'Self Only',
        'Self-Destructive',
        'Source Only',
        'Move',
        'Others',
        'Delay',
      ].includes(l)
    )
  )
    return false
  if (!p.labels.some((l) => ['Any', '0', '1', '2', '3', '4'].includes(l))) return false
  if (p.labels.includes('Attack')) return powerBand(s.build) >= 125
  return (
    s.build.independent.length > 0 &&
    p.labels.some((l) => ['Any', '0', 'Self'].includes(l)) &&
    p.labels.some((l) => ['Recover', 'Bolster'].includes(l)) &&
    !p.labels.some((l) => l.startsWith('If Target '))
  )
}
function legal(make) {
  try {
    return make()
  } catch (e) {
    if (!(e instanceof Error) || e.name !== 'Error') throw e
    return undefined
  }
}
// The last slot is optional. A player can still decline the entire Upgrade.
// Keep the regular first two choices and exchange indices, including any Innate.
export function upgrade(s, seed) {
  if (!s.pending) return
  const p = item(s, s.pending.skill)
  if (!compatible(s, p) || stream((seed ^ 0x240117) >>> 0).draw(4) !== 0) return
  return legal(() => insertChoice(s, tags.pair))
}
// Alternative to a funded Tag Reward. Never reroll the primary Reward or the drop.
export function funded(s, table) {
  const r = stream((table.seed ^ 0x240231) >>> 0)
  if (table.kind !== 'Tag' || r.draw(4) !== 0) return
  const pool = inventory(s).filter(({ p }) => compatible(s, p))
  while (pool.length) {
    const [{ ref }] = pool.splice(r.draw(pool.length), 1)
    const grant = { type: 'awardTag', skill: ref, tag: tags.pair }
    if (legal(() => stepParty(s, grant))) return grant
  }
}
const close = ['range.same-zone', 'range.distance-1']
const charges = { id: 'restriction.charges', n: 4 }
const styles = {
  sweep: ['Reaping Arc', 'function.action', 'effect.attack', tags.sweep, ...close],
  blast: [
    'Burst Vessel',
    'function.action',
    'effect.attack',
    tags.blast,
    'range.distance-1',
    'range.distance-2',
    'range.distance-3',
  ],
  aid: ['Divided Spring', 'function.action', 'effect.recover', tags.pair, ...close],
  shelter: [
    'Linked Shields',
    'function.reaction',
    'trigger.on-attack',
    'opposition.defend',
    'restriction.reactive',
    'restriction.recipient-only',
    tags.pair,
    ...close,
  ],
  cover: ['Veil of Reeds', 'function.action', 'effect.bolster', 'boon.hidden', tags.pair, ...close],
}
export function design(kind, bp, damage, recipient, equipment = false) {
  const [title, ...core] = styles[kind]
  const name = damage ? lookup(damage).label + ' ' + title : title
  if (damage) core.push(damage)
  core.push(charges)
  if (equipment) core.push('reward-unique.transferable', 'reward-restriction.no-improvement')
  return compile(
    name,
    bp,
    core.map((x) => (typeof x === 'string' ? { id: x } : x)),
    { purpose: 'Reward', independent: !!recipient }
  )
}
function element(s) {
  const main = s.build.skills.find(
    (p) => !p.labels.includes('No Improvement') && p.fn === 'Action' && p.labels.includes('Attack')
  )
  return main?.bindings.find((t) => lookup(t.id).category === 'Damage')?.id
}
// Optional Skill, on the same enemy-tier budget. A partner can buy a second
// recipient even at 100 BP. No unsupported duplicate Attack for a companion.
export function prize(s, table, recipient) {
  const r = stream((table.seed ^ 0x240323) >>> 0)
  if (table.kind !== 'Skill' || r.draw(4) !== 0) return
  const actor = s.field.find((u) => u.body?.name === recipient)
  if (!actor) return
  const kit = actor.catalog.map((i) => i.purchase)
  const roles = []
  if (s.build.independent.length) {
    for (const [label, key] of [
      ['Recover', 'aid'],
      ['Defend', 'shelter'],
      ['Hidden', 'cover'],
    ]) {
      if (!kit.some((p) => hasMode(p) && p.labels.includes(label))) roles.push(key)
    }
  }
  if (
    !recipient &&
    powerBand(s.build) >= 125 &&
    element(s) &&
    !kit.some((p) => hasMode(p) && p.labels.includes('Attack'))
  )
    roles.push('sweep')
  while (roles.length) {
    const [role] = roles.splice(r.draw(roles.length), 1)
    const skill = design(
      role,
      budget(table.tier).limit,
      role === 'sweep' ? element(s) : undefined,
      recipient
    )
    if (inventory(s).some(({ p }) => [p.name, p.displayName].includes(skill.name))) continue
    const cmd = { type: 'awardSkill', skill, recipient }
    if (legal(() => stepParty(s, cmd))) return cmd
  }
}
// Equipment also comes from chests and traders. Keep one consistent shelf.
// Don't use transient inventory, current power or injury to change the draw.
export function market(s, seed, wins, kiln = false) {
  const shelves = stock(seed, wins, kiln, s)
  const r = stream(roll(seed, wins, 0x240431))
  if (r.draw(4) !== 0) return shelves
  const mode = r.pick(['sweep', 'blast'])
  const damage = kiln ? 'damage.fire' : element(s)
  if (!damage) return shelves
  const skill = design(mode, shelves[2].skill.points, damage, undefined, true)
  return [shelves[0], shelves[1], { skill, price: price(skill.points) }]
}

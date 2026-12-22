// Review 46. Each recipe identifies a use before choosing bindings. All
// pieces compile at the actual BP in the slot, including their Reward Tags.
import { compile, stream, type Purchase } from '../rules/construction.ts'
import { lookup, type Binding } from '../rules/library.ts'
import { extend } from '../rules/build.ts'
import { generateBuild } from '../rules/starters.ts'
import {
  at,
  boost,
  cd,
  clean,
  counter,
  edge,
  focus,
  free,
  grant,
  heal,
  hide,
  hit,
  hurt,
  luck,
  move,
  n,
  other,
  own,
  quick,
  recur,
  rest,
  self,
  success,
  x,
  type Tag,
} from '../rules/archetypes/kit.ts'
import type { Offer } from './market.ts'
import { price } from './goods.ts'
const passive = 'function.passive',
  action = 'function.action',
  reaction = 'function.reaction'
const attack = 'effect.attack',
  guard = 'opposition.defend',
  incoming = 'trigger.on-attack',
  worn = 'range.self',
  any = 'range.any'
const charges = (count: number) => n('restriction.charges', count)
const bond = 'reward-unique.transferable',
  fixed = 'reward-restriction.no-improvement'
const tags = (ts: Tag[]): Binding[] => ts.map((t) => (typeof t === 'string' ? { id: t } : t))
const typeOf = (p: Purchase) =>
  p.bindings.filter((b) => lookup(b.id).category === 'Damage').map((b) => lookup(b.id).label)
const elements = [
  'Fire',
  'Cold',
  'Electric',
  'Radiant',
  'Acid',
  'Void',
  'Bludgeoning',
  'Piercing',
  'Psychic',
  'Slashing',
]

// A portable Skill must make sense for its new owner. Reject an orphaned
// named cost or trigger rather than silently dropping its Restriction.
export function asEquipment(p: Purchase, name: string, bp: number, owner: Purchase[] = []) {
  if (
    !['Action', 'Reaction', 'Passive'].includes(p.fn) ||
    p.bindings.some((b) => lookup(b.id).contexts.includes('Reward'))
  )
    throw Error('Expected an ordinary Skill')
  return compile(name, bp, [...p.bindings, { id: bond }, { id: fixed }], {
    purpose: 'Reward',
    context: owner.reduce(extend, {}),
    uncredited: p.uncredited,
  })
}

// Keep the original supporting purchase. Invest higher budgets in the
// main Skill and price each part separately, as for sale and resale.
export function linkedTool(seed: number, mill: boolean, budget = 100): Offer {
  const r = stream(seed)
  const school = mill ? 'Fire' : 'Cold'
  const charge = mill ? 'Temper' : 'Undertow'
  const stored = r.draw(2) === 0
  const main = stored ? (mill ? 'Forge Guard' : 'Tide Guard') : mill ? 'Coal Lance' : 'Ice Lance'
  const side = stored ? (mill ? 'Return Heat' : 'Return Tide') : mill ? 'Fire Grip' : 'Frost Grip'
  const primary = stored
    ? [
        reaction,
        incoming,
        guard,
        grant,
        { id: 'boon.z-boon', z: charge },
        free,
        other,
        self,
        cd,
        charges(3),
      ]
    : [action, attack, hit(school), ...at(2), charges(2), r.pick(['bane.blind', 'bane.immobile'])]
  const secondary = stored
    ? [action, attack, hit(school), ...at(2), { id: 'restriction.use-n-x', x: charge, n: 1 }, charges(3)]
    : [passive, focus(school), edge(school)]
  const points = budget - (stored ? 40 : 25)
  const skill = compile(main, points, tags([...primary, bond, fixed]))
  const child = compile(
    side,
    budget - points,
    tags([...secondary, x('reward-unique.attached-to-x', main), fixed]),
    { context: extend({}, skill) }
  )
  return { skill, attachments: [child], price: price(points) + price(budget - points) }
}

export function designs(
  seed: number,
  slot: number,
  bp: number,
  mill: boolean,
  owner: Purchase[]
): Offer[] {
  const r = stream(seed)
  const known = owner.filter((p) => !p.labels.includes('Shared Only'))
  const has = (l: string) => known.some((p) => p.labels.includes(l))
  const types = known.filter((p) => p.labels.includes('Attack')).flatMap(typeOf)
  const element = mill ? 'Fire' : types.length && r.draw(3) ? r.pick(types) : r.pick(elements)
  const list: Offer[] = []
  const add = (name: string, ...parts: Tag[]) => {
    const skill = compile(name, bp, tags([...parts, bond, fixed]))
    list.push({ skill, price: price(bp) })
  }
  const rhythm = () => r.pick([cd, rest, charges(r.pick([3, 4, 5]))])
  if (slot === 0) {
    add(
      'Floodgate Knot',
      passive,
      x('boon.reduce-x', { id: 'bane.immobile' }),
      x('boon.reduce-x', { id: 'bane.blind' }),
      luck('Health')
    )
    if (has('Defend')) add('Dusk Locket', passive, hurt, luck('Defend'), boost('Stamina'), quick)
    if (has('Attack'))
      add(
        'Dawn Feather',
        passive,
        'restriction.if-not-wounded',
        quick,
        luck('Attack'),
        'boon.reduce-bane'
      )
    add(
      'Trail Compass',
      passive,
      'boon.reduce-environmental-bane',
      'boon.amplify-environmental-boon',
      quick
    )
    add(
      'Garnet Seal',
      passive,
      n('restriction.over-n-10-wounded', r.pick([3, 4, 5, 6])),
      'boon.regenerate',
      luck('Stamina')
    )
    add(
      'Waystone',
      passive,
      x('boon.reduce-x', r.pick(elements)),
      x('boon.reduce-x', { id: 'bane.recurring-x', x: element }),
      boost('Health')
    )
    if (has('Recover'))
      add(
        'Herbalist Pin',
        passive,
        'boon.amplify-recover',
        hurt,
        ...(bp >= 75 ? [boost('Recover')] : [])
      )
    for (const [role, name] of [
      ['Support', 'Choir Badge'],
      ['Remove Bane', 'Purity Bell'],
      ['Oppose', 'Crossed Keys'],
    ]) {
      if (has(role)) add(name, passive, boost(role), luck(role), r.pick([quick, boost('Stamina')]))
    }
    if (types.length) {
      const main = r.pick(types)
      add(
        main + ' Lens',
        passive,
        edge(main),
        focus(main),
        n('restriction.under-n-10-wounded', r.pick([5, 6, 7])),
        quick
      )
    }
  } else if (slot === 1) {
    const dose = n('reward.uses', 5)
    const tonic = (name: string, ...effect: Tag[]) => add(name, action, heal, dose, ...effect)
    tonic('Foamcap Tonic', worn, clean, 'unique.multiremoval')
    tonic('Hearthsap Tonic', worn, grant, 'boon.regenerate')
    tonic('Mistleaf Tonic', worn, grant, hide)
    tonic('Fleetfoot Tonic', worn, move, clean, 'unique.lucky')
    tonic('Honeybell Tonic', worn, grant, boost('Stamina'), luck('Stamina'), clean)
    tonic('Bitterroot Tonic', ...at(r.pick([1, 2, 3])), grant, boost('Defend'), luck('Defend'))
    tonic('Reedmilk Tonic', worn, grant, 'boon.reduce-bane', hurt)
    if (has('Independent')) tonic('Twinleaf Tonic', any, n('unique.n-targets', 2))
  } else {
    const type = hit(element)
    const arc = r.pick([at(2), at(3), [any]])
    const weapon = (title: string, ...effect: Tag[]) =>
      add(element + ' ' + title, action, attack, type, ...effect)
    weapon('Fan', n('unique.multitarget-n', 1), any, charges(3))
    weapon('Bomb', n('unique.explosive-n', 1), ...arc, charges(3))
    weapon('Thorn', ...arc, recur(element), charges(4))
    weapon('Sling', ...arc, { id: 'bane.delayed-n-x', x: recur(element), n: r.pick([1, 2]) }, charges(4))
    weapon('Brand', ...at(1), x('bane.amplify-x', element), rhythm())
    weapon(
      'Chain',
      ...at(2),
      r.pick([
        x('bane.hinder-x-universal-or-category', 'Defend'),
        x('bane.misfortune-x-universal-or-category', 'Defend'),
      ]),
      charges(3)
    )
    weapon('Spur', move, ...at(1), r.pick(['unique.lucky', 'unique.unerring']), rest)
    weapon(
      'Fork',
      type === hit('Cold') ? 'damage.electric' : 'damage.cold',
      ...at(3),
      'effect.remove-boon',
      charges(4)
    )
    weapon('Scythe', ...at(1), 'bane.reduce-recover', 'effect.remove-boon', charges(3))
    weapon('Spear', ...at(2), 'unique.unreducable', 'restriction.if-target-wounded', charges(3))
    add(element + ' Mirror', reaction, ...counter, type, any, free, charges(3))
    if (!mill) {
      if (has('Attack'))
        add(
          'Gull Whistle',
          action,
          grant,
          boost('Attack'),
          luck('Attack'),
          'unique.deployment',
          worn,
          charges(4)
        )
      add('Wind Cloak', reaction, incoming, guard, move, free, other, self, rhythm())
      add(
        'Crossing Staff',
        reaction,
        incoming,
        guard,
        other,
        self,
        bp >= 125 ? 'unique.innate' : free,
        ...(bp >= 125 ? [] : [cd]),
        'restriction.if-initial-success'
      )
      add('Salt Lantern', action, 'effect.remove', 'unique.multiremoval', any, charges(4))
      add('Sailcloth Boots', action, move, grant, hide, 'unique.deployment', worn, charges(3))
      add('Wake Bell', reaction, 'trigger.on-stamina', heal, free, own, self, hurt, rest)
      add('Harbor Shield', action, grant, boost('Defend'), luck('Defend'), clean, any, charges(4))
      if (has('Independent'))
        add(
          'Lifeline',
          reaction,
          incoming,
          guard,
          'unique.interpose',
          free,
          other,
          'restriction.if-not-targeted',
          'restriction.recipient-only',
          ...at(1),
          rest
        )
      if (has('Move'))
        add('Second Wind', reaction, 'trigger.on-move', heal, free, own, self, success, hurt, rest)
    }
    // Sample a fresh archetype independently of the buyer. Borrow only
    // portable techniques with a real trigger, and no external resources.
    const donor = generateBuild(seed, r.draw(3))
    const usable = donor.skills.filter((p) => {
      if (
        !['Action', 'Reaction'].includes(p.fn) ||
        p.labels.some((t) => ['Shared', 'Shared Only'].includes(t))
      )
        return false
      if (mill && !typeOf(p).includes('Fire')) return false
      if (
        p.bindings.some(
          (t) =>
            t.z ||
            typeof t.x === 'object' ||
            (t.id.startsWith('restriction.if-') && t.x) ||
            t.id === 'restriction.use-n-x'
        )
      )
        return false
      if (p.fn === 'Action') return !p.labels.includes('Support')
      return (
        p.labels.includes('On Attack') &&
        p.labels.some((t) => ['Defend', 'If Targeted'].includes(t)) &&
        !p.labels.includes('If Not Targeted')
      )
    })
    if (usable.length) {
      const p = r.pick(usable)
      const skill = asEquipment(p, p.name + ' ' + (p.fn === 'Reaction' ? 'Ward' : 'Rune'), bp)
      if (skill.total! >= 60) list.push({ skill, price: price(bp) })
    }
  }
  return list
}

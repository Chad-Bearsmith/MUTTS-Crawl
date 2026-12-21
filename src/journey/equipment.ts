// The display, purchase, trader and treasure paths all call stock(). The
// three BP bands are independent of the rolls used to select the design.
import { favorInnate } from '../rules/innate.ts'
import { compile, stream, type Purchase } from '../rules/construction.ts'
import { lookup, type Binding } from '../rules/library.ts'
// Only these permanent Skill properties influence equipment. Towns keep
// this small snapshot between clears, while dungeon loot uses the live party.
export type Outfit = { build: { skills: Pick<Purchase, 'fn' | 'labels' | 'bindings'>[] } }
type Tag = string | Binding
const x = (id: string, x: string) => ({ id, x })
const boost = (roll: string) => x('boon.boost-x-universal-or-category', roll)
const fortune = (roll: string) => x('boon.fortune-x-universal-or-category', roll)
const free = { id: 'unique.n-free', n: 1 }
const charges = { id: 'restriction.charges', n: 4 }
function ware(points: number, name: string, ...tags: Tag[]) {
  return compile(
    name,
    points,
    [
      ...tags.map((t) => (typeof t === 'string' ? { id: t } : t)),
      { id: 'reward-unique.transferable' },
      { id: 'reward-restriction.no-improvement' },
    ],
    { purpose: 'Reward' }
  )
}
export function outfitter(seed: number, bands: number[], kiln: boolean, party?: Outfit, zones = false) {
  const r = stream(seed)
  const [small, flask, tool] = bands
  // Never let buying, selling, or passing a piece of gear reroll a shelf.
  const permanent =
    party?.build.skills.filter((p) => !p.labels.includes('No Improvement') && p.fn !== 'Flaw') ?? []
  const has = (label: string) => permanent.some((p) => p.labels.includes(label))
  const attacks = permanent.filter((p) => p.fn === 'Action' && p.labels.includes('Attack'))
  const types = attacks.flatMap((p) =>
    p.bindings.filter((t) => lookup(t.id).category === 'Damage').map((t) => lookup(t.id).label)
  )
  // One Bellwater draw in three is independent of the current Build.
  // The tool must work without a matching accessory or permanent Skill.
  const visitor = stream((seed ^ 0xae34675b) >>> 0)
  const open = !kiln && visitor.draw(3) === 0
  const type = kiln
    ? 'Fire'
    : open
      ? visitor.pick(['Cold', 'Electric', 'Radiant', 'Acid'])
      : types.length
        ? r.pick(types)
        : 'Cold'
  const passive = 'function.passive',
    action = 'function.action',
    reaction = 'function.reaction'
  const clean = 'effect.remove-bane',
    move = 'effect.move',
    recover = 'effect.recover'
  const gear = []
  const allRange = attacks.some((p) => p.labels.includes('Any') || p.labels.includes('4'))
  // A crook gives a short-range Build a limited control shot. Mill Town
  // specializes in Fire. Other shops can fill an existing long-range kit.
  if (kiln || open || !allRange) {
    const dmg = 'damage.' + type.toLowerCase()
    if (open || !has('Immobile'))
      gear.push(
        ware(tool, type + ' Crook', action, 'effect.attack', dmg, 'bane.immobile', 'range.any', charges)
      )
    if (open || !has('Remove Boon'))
      gear.push(
        ware(
          tool,
          type + ' Disperser',
          action,
          'effect.attack',
          dmg,
          'effect.remove-boon',
          'range.any',
          { id: 'restriction.charges', n: 6 }
        )
      )
    if (open || !has('Blind'))
      gear.push(
        ware(tool, type + ' Shroud', action, 'effect.attack', dmg, 'bane.blind', 'range.any', charges)
      )
  }
  if (!kiln || !gear.length) {
    if (open || !has('Move'))
      gear.push(
        ware(
          tool,
          'Wayfarer Boots',
          action,
          move,
          clean,
          'effect.bolster',
          'boon.hidden',
          'range.self',
          charges
        )
      )
    if (open || !has('Remove Bane'))
      gear.push(
        ware(
          tool,
          'Tideglass Buckler',
          reaction,
          'trigger.on-attack',
          'opposition.defend',
          clean,
          ...(favorInnate(seed, tool) ? ['unique.innate'] : [free, 'restriction.cooldown-1']),
          'restriction.reactive',
          'range.self-only'
        )
      )
    if (open || !has('Recover') || !has('Remove Bane'))
      gear.push(ware(tool, 'Ferryman Kit', action, recover, clean, 'range.any', charges))
  }
  if (!gear.length)
    gear.push(
      ware(
        tool,
        'Harbor Bell',
        reaction,
        'trigger.on-stamina',
        'effect.support',
        'restriction.self-active',
        'restriction.if-initial-failure',
        free,
        'range.self-only'
      )
    )
  // One in eight new Journey town shelves substitutes the approved
  // four-charge tool. This draw cannot change the tonic or legacy stock.
  const implement =
    zones && stream((seed ^ 0x31ef) >>> 0).draw(8) === 0
      ? ware(100, 'Unweave', action, 'range.any', 'effect.remove', charges)
      : r.pick(gear)
  const charms = []
  const worn = (l: string) => permanent.some((p) => p.fn === 'Passive' && p.labels.includes(l))
  const link = implement.labels.includes('Attack')
  if (link && (!worn('Boost ' + type) || !worn('Fortune ' + type)))
    charms.push(
      ware(
        small,
        type + ' Signet',
        passive,
        x('boon.boost-x-damage-bane-boon', type),
        x('boon.fortune-x-damage-bane-boon', type),
        boost('Health')
      )
    )
  if (!worn('Fortune Stamina'))
    charms.push(
      ware(
        small,
        'Swiftwater Ring',
        passive,
        fortune('Stamina'),
        boost('Stamina'),
        'boon.boost-initiative'
      )
    )
  if (!worn('Regenerate'))
    charms.push(
      ware(
        small,
        'Bloom Pendant',
        passive,
        'boon.regenerate',
        'restriction.if-wounded',
        ...(small >= 75 ? [boost('Health')] : [])
      )
    )
  for (const [role, title] of [
    ['Defend', 'Gatekeeper Clasp'],
    ['Recover', 'Silver Thimble'],
    ['Bolster', 'Herald Pin'],
    ['Move', 'Windmill Brooch'],
  ]) {
    if ((has(role) || implement.labels.includes(role)) && !worn('Fortune ' + role))
      charms.push(ware(small, title, passive, boost(role), fortune(role), boost('Health')))
  }
  if (!charms.length) charms.push(ware(small, 'Warding Mantle', passive, 'boon.reduce-bane'))
  const charm = r.pick(charms)
  // Keep all three usable for rolled Recovery during Downtime. The limited
  // use pays for a second job in combat, including a rescue for a partner.
  const dose = { id: 'reward.uses', n: 5 }
  const tonics = [
    ware(flask, 'Dewdrop Tonic', action, recover, clean, 'range.self', dose),
    ware(flask, 'Springwater Tonic', action, recover, 'unique.unerring', 'range.self', dose),
    ware(flask, 'Rainfall Tonic', action, recover, 'range.any', clean, dose),
  ]
  return [charm, stream((seed ^ 0xba1f702) >>> 0).pick(tonics), implement]
}

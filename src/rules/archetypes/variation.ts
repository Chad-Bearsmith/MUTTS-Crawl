// Review 22. Keep old journeys on the exact recipe that generated their picks.
// true denotes the smaller, pre-expansion roster.
import type { Build } from '../build.ts'
import { concrete, type Context } from '../bindings.ts'
import { compile, stream, type Purchase } from '../construction.ts'
import { priceTags, type Binding } from '../library.ts'
import { aid, boost, cd, clean, grant, heal, hide, luck, move, n, notMe, own, rest, x } from './kit.ts'

export const priorGenerator = 'crawl-64-v1'
export type LegacyPool = true | typeof priorGenerator

const defend = 'opposition.defend'
const charges = 'restriction.charges'
const initial = 'restriction.if-initial-success'
const onAttack = 'trigger.on-attack'
const uses = 'restriction.use-n-x'
const has = (p: Purchase, id: string) => p.bindings.some((b) => b.id === id)
const tag = (id: string): Binding => ({ id })
const limits = [cd, rest, charges]

// Change the rhythm of an existing ancillary Skill. A finite reserve can
// be spent in a rush, a cooldown can be used again in a long fight.
// Keep scripted windows, activation costs, Innate and existing dual limits.
function cadence(p: Purchase) {
  const options: Binding[][] = []
  const limited = p.bindings.filter((b) => limits.includes(b.id))
  if (has(p, 'unique.innate') || limited.length > 1) return options
  const base = p.bindings.filter((b) => !limits.includes(b.id))
  // A Stamina check already happens once a round. An exhaustible
  // reserve or waiting two rounds is a real tradeoff there.
  const stamina = has(p, 'trigger.on-stamina')
  if (!has(p, charges) && !has(p, uses)) options.push([...base, n(charges, 6)])
  if (!stamina && (!limited.length || has(p, rest))) options.push([...base, tag(cd)])
  if (has(p, cd) || has(p, charges) || (stamina && !limited.length)) options.push([...base, tag(rest)])
  return options
}

function alternatives(p: Purchase, kit: Purchase[], child: boolean) {
  const hasTag = (id: string) => has(p, id)
  const options = cadence(p)
  const add = (...tags: Binding[]) => {
    // A richer payoff can draw on two points of a replenishable stock.
    // Never increase the price of the basic spender or its signature guard.
    const base = p.bindings.map((b) =>
      b.id === uses && b.n === 1 && !hasTag(defend) ? { ...b, n: 2 } : b
    )
    options.push([...base, ...tags])
  }
  if (hasTag(defend)) {
    // A guardian may cover more ground. A personal guard can hold its
    // free use for a hit, shed a Bane or feed an existing movement chain.
    if (child) {
      if (hasTag('range.same-zone') && !hasTag('range.distance-1')) add(tag('range.distance-1'))
    } else if (
      !hasTag(initial) &&
      !hasTag('unique.innate') &&
      !hasTag('restriction.if-initial-failure')
    ) {
      add(tag(initial))
    }
    if (!hasTag(clean)) add(tag(clean))
    // Turn a block into short-term protection against a counter to the
    // signature. Ranged attackers care about sight, pursuers about movement.
    const attack = kit.find((s) => s.fn === 'Action' && has(s, 'effect.attack'))
    if (attack && !child && !hasTag(grant)) {
      const ranged = has(attack, 'range.any') || has(attack, 'range.distance-3')
      const weakness = ranged ? 'Blind' : 'Immobile'
      if (!kit.some((s) => s.labels.includes('Reduce ' + weakness)))
        add(tag(grant), x('boon.reduce-x', tag(ranged ? 'bane.blind' : 'bane.immobile')))
    }
    if (!child && !hasTag(move) && kit.some((s) => has(s, 'trigger.on-move'))) add(tag(move))
    return options
  }
  if (hasTag(aid)) {
    // A personal second chance on Stamina can instead rescue an opening
    // strike. Keep the initial miss requirement and check the attacker.
    if (
      hasTag('trigger.on-stamina') &&
      hasTag(own) &&
      hasTag('restriction.if-initial-failure') &&
      !kit.some((s) => s !== p && has(s, 'trigger.on-stamina')) &&
      kit.some((s) => s.fn === 'Action' && has(s, 'effect.attack') && !has(s, 'unique.unreactable'))
    ) {
      options.push([
        ...p.bindings.filter((b) => b.id !== 'trigger.on-stamina'),
        tag(onAttack),
        tag(notMe),
      ])
    }
    if (hasTag(uses) && !hasTag('restriction.if-initial-failure')) {
      options.push([...p.bindings, tag('restriction.if-initial-failure')])
    }
    return options
  }
  if (hasTag('effect.attack')) {
    // A riposte can take down protection for the next strike. Never
    // replace the counter window, attack type or source/recipient gates.
    if (
      !hasTag('effect.remove-boon') &&
      !kit.some((s) => s.fn === 'Reaction' && has(s, 'effect.remove-boon') && has(s, onAttack))
    )
      add(tag('effect.remove-boon'))
    if (hasTag('restriction.source-only') && hasTag('range.distance-1') && !hasTag('range.distance-2')) {
      add(tag('range.distance-2'))
    }
    return options
  }
  if (!hasTag(clean) && (hasTag(heal) || hasTag(move) || hasTag(grant))) add(tag(clean))
  if (child) return options
  if (hasTag(hide) && !kit.some((s) => has(s, 'boon.reduce-remove-boon')))
    add(tag('boon.reduce-remove-boon'))
  // Spend the resource on cover, recovery or support as before. Let a
  // successful cash-out help fund the next turn. Never change its source.
  if (hasTag(uses) || hasTag(heal) || hasTag(grant)) {
    const target = hasTag(move) ? 'Move' : 'Stamina'
    for (const boon of [boost(target), luck(target)]) {
      if (kit.some((s) => s.bindings.some((b) => b.id === boon.id && b.x === target))) continue
      add(...(hasTag(grant) ? [] : [tag(grant)]), boon)
    }
  }
  return options
}

// Preserve every paid category, including Shared coverage for Independents.
// One secondary roll can trade fixed support for Fortune, or vice versa,
// without changing the magnitude of any other Boon on that purchase.
function training(kit: Purchase[], count: number) {
  const routes: { index: number; bindings: Binding[] }[] = []
  const secondary = ['Defend', 'Recover', 'Bolster', 'Move', 'Support', 'Stamina', 'Oppose']
  kit.slice(0, count).forEach((p, index) => {
    if (p.fn !== 'Passive') return
    for (const b of p.bindings) {
      if (typeof b.x !== 'string' || !secondary.includes(b.x)) continue
      const mod = b.id === luck(b.x).id ? boost(b.x) : b.id === boost(b.x).id ? luck(b.x) : undefined
      if (!mod || kit.some((s) => s.bindings.some((t) => t.id === mod.id && t.x === mod.x))) continue
      routes.push({ index, bindings: p.bindings.map((t) => (t === b ? mod : t)) })
    }
  })
  return routes
}

// Use an independent stream. Draft selection, identity, wound timing,
// Health split, FP, subsequent tier purchases and combat RNG stay fixed.
export function varyKit(
  seed: number,
  skills: Purchase[],
  independent: Build['independent'],
  context: Context = {},
  count = skills.length
) {
  const r = stream((seed ^ 0xa227c31d) >>> 0)
  function vary(group: Purchase[], index: number, child = false) {
    const p = group[index]
    const options = alternatives(p, skills, child)
    if (!options.length || !r.draw(4)) return
    // Preserve the authored floor on expensive Innate guards and counters.
    // Reprice every alternative through the same compiler used for purchases.
    while (options.length) {
      const bindings = options.splice(r.draw(options.length), 1)[0]
      const cost = priceTags(bindings.map(concrete))
      if (cost < 0 || p.points - cost < Math.max(Math.min(p.total!, 40), p.total! - 15)) continue
      group[index] = compile(p.name, p.points, bindings, { context, independent: child })
      return
    }
  }
  for (let i = 0; i < count; i++) {
    const p = skills[i]
    if (p.fn !== 'Action' && p.fn !== 'Reaction') continue
    if (p.fn === 'Action' && has(p, 'effect.attack')) continue
    if (has(p, 'unique.innate') && !has(p, defend)) continue
    if ([defend, aid, heal, grant, move, 'effect.attack', 'opposition.oppose'].some((id) => has(p, id)))
      vary(skills, i)
  }
  for (const c of independent) {
    c.skills.forEach((p, i) => {
      if (p.fn === 'Reaction' && (has(p, defend) || has(p, aid) || has(p, heal) || has(p, grant)))
        vary(c.skills, i, true)
    })
  }
  const options = training(skills, count)
  if (options.length && r.draw(3)) {
    const { index, bindings } = r.pick(options)
    const p = skills[index]
    skills[index] = compile(p.name, p.points, bindings, { context })
  }
}

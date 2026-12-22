// SRD Flaw Rules & Death and Consequences, Crawl Reviews 35–36.
// A proposal is made from lasting purchases and events observed in this defeat.
// No changes to an accepted Flaw. The offer is always a single 55 FP purchase.
import { stream } from '../../src/rules/construction.ts'
import { members } from '../../src/rules/combat.ts'
import { refresh } from '../../src/rules/runtime.ts'
import { nameOf, active, rollEffects, adjustment } from '../../src/rules/conditions.ts'
import { relieve } from '../../src/rules/party.ts'
import { removal } from '../../src/journey/journey.ts'
import { concrete } from '../../src/rules/bindings.ts'
import { lookup } from '../../src/rules/library.ts'
import { amplify, slow, over, hinder, buy } from '../review37/design.mjs'

// A physical or magical mark can leave the character sensitive to a different
// hazard. Every proposed type must have a normal source in the setting.
const scars = {
  Fire: [
    ['Tender Skin', 'Slashing'],
    ['Scorched Nerves', 'Cold'],
  ],
  Cold: [
    ['Frost Cracks', 'Fire'],
    ['Brittle Bones', 'Bludgeoning'],
  ],
  Acid: [
    ['Pitted Scar', 'Piercing'],
    ['Raw Skin', 'Slashing'],
  ],
  Electric: [
    ['Storm Dreams', 'Psychic'],
    ['Numb Limbs', 'Cold'],
  ],
  Void: [
    ['Light Sensitivity', 'Radiant'],
    ['Night Terrors', 'Psychic'],
  ],
  Radiant: [
    ['Long Shadow', 'Void'],
    ['Sunblind Dreams', 'Psychic'],
  ],
  Bludgeoning: [
    ['Aching Bones', 'Cold'],
    ['Ringing Ears', 'Psychic'],
  ],
  Piercing: [
    ['Weathered Scar', 'Cold'],
    ['Raw Wound', 'Acid'],
  ],
  Slashing: [
    ['Open Scar', 'Acid'],
    ['Stiff Stitches', 'Cold'],
  ],
  Psychic: [
    ['Shadow Dreams', 'Void'],
    ['Nervous Twitch', 'Electric'],
  ],
}
const has = (p, t) => p.labels.includes(t)
const durable = (p) =>
  ['Action', 'Reaction'].includes(p.fn) &&
  !p.unsecured &&
  !has(p, 'Transferable') &&
  !has(p, 'Unerring') &&
  !has(p, 'Shared Only') &&
  !has(p, 'Inherited Only') &&
  !p.bindings.some((t) =>
    ['reward.uses', 'reward-restriction.no-reset', 'reward-unique.attached-to-x'].includes(t.id)
  )
const bane = (p) => p.bindings.find((t) => lookup(t.id).category === 'Bane')
function effectName(p) {
  return p.labels.at(-1)
}
export function effectAt(b, p, damageFraction = 0) {
  const [u] = members('player', b, true)
  u.damage = Math.ceil(u.threshold * damageFraction)
  refresh(u)
  const t = concrete(bane(p)),
    a = u.conditions
  const combined =
    active(a).find((c) => c.kind === 'Bane' && nameOf(c) === effectName(p))?.magnitude ?? 0
  let net
  if (t.id === slow) net = rollEffects(a, ['Universal', 'Stamina'], false, true).delta
  else if (t.id === 'flaw-bane.hinder-x') {
    const skill = u.catalog.find((i) => i.purchase.name === t.x)?.purchase
    if (!skill) return { combined, net: null }
    net = rollEffects(a, [skill.name, ...skill.labels], !has(skill, 'Self Only')).delta
  } else if (t.id === 'bane.amplify-x')
    net = adjustment(a, t.x === 'Immobile' ? 'Bane' : 'Damage', t.x, false)
  else if (t.id === 'bane.reduce-recover') net = adjustment(a, 'Recover', 'Recover', true)
  else if (t.id === 'bane.reduce-boon' || t.id === 'bane.reduce-x')
    net = adjustment(a, 'Boon', t.x ?? 'Boost Attack', true)
  else if (t.id === 'bane.reduce-remove-bane')
    net = adjustment(a, 'Remove', 'Remove', true, false, { kind: 'Bane', name: 'Blind' })
  else if (t.id === 'bane.amplify-remove-boon')
    net = adjustment(a, 'Remove', 'Remove', false, false, { kind: 'Boon', name: 'Boost Attack' })
  else if (t.id === 'bane.amplify-bane') net = adjustment(a, 'Bane', 'Blind', false)
  else throw Error('Unexpected personal Bane')
  return { combined, net }
}
function sample(p) {
  const t = p.bindings.find((x) => x.id === 'flaw.over-n-10-wounded')
  return t ? t.n / 10 : 0
}
export function preview(party, name, method = 'reduce') {
  if (!['reduce', 'remove', 'reward'].includes(method)) throw Error('Invalid treatment')
  const p = party.build.skills.find((q) => q.fn === 'Flaw' && q.name === name)
  if (!p) throw Error('Personal Flaw required')
  const next = relieve(party, name, method === 'reduce')
  const q = next.build.skills.find((q) => q.name === name)
  const at = sample(p)
  const before = effectAt(party.build, p, at),
    after = effectAt(next.build, p, at)
  const full = (s) =>
    removal(
      s.build.skills
        .filter((t) => t.fn === 'Flaw' && effectName(t) === effectName(p))
        .reduce((n, t) => n + t.points, 0)
    )
  return {
    name,
    effect: effectName(p),
    method,
    at,
    cost: method === 'reward' ? 0 : removal(method === 'reduce' ? 5 : p.points),
    source: [p.magnitude, q?.magnitude ?? 0],
    combined: [before.combined, after.combined],
    net: [before.net, after.net],
    remaining: [full(party), full(next)],
  }
}
export function options(b, seed, events = {}, version = 4) {
  const skills = b.skills,
    flaws = skills.filter((t) => t.fn === 'Flaw')
  const owned = new Set(
    [
      ...skills,
      ...b.universal,
      ...b.independent.flatMap((body) => [...body.skills, ...body.flaws]),
    ].flatMap((p) => [p.name, p.displayName])
  )
  const candidates = []
  const tagsInPlay = new Set(flaws.map(effectName))
  const strict = version >= 2
  // A specific and a general penalty otherwise add to the same effect.
  const opposed = {
    Snare: 'Amplify Bane',
    Wounded: 'Amplify Immobile',
    Bolster: 'Reduce Hidden',
    Veil: 'Reduce Boon',
  }
  const weak = new Set(flaws.filter((q) => bane(q)?.id === 'flaw-bane.hinder-x').map((q) => bane(q).x))
  const conflict = (q) => {
    if (
      has(q, 'Bolster') &&
      (tagsInPlay.has('Reduce Boon') || (has(q, 'Hidden') && tagsInPlay.has('Reduce Hidden')))
    )
      return true
    if (has(q, 'Recover') && tagsInPlay.has('Reduce Recover')) return true
    return false
  }
  function offer(family, base, tags, reason, rank) {
    if (strict && tagsInPlay.has(opposed[family])) return
    let name = base
    for (let i = 2; owned.has(name); i++) name = base + ' ' + i
    const p = buy(skills, name, 55, tags)
    const at = sample(p)
    const before = effectAt(b, p, at),
      after = effectAt({ ...b, skills: [...skills, p] }, p, at)
    if (before.net === null || after.net === null || before.net === after.net) return
    const copies = flaws.filter((q) => effectName(p) === effectName(q)).length
    candidates.push({ family, p, reason, rank, copies, delta: after.net - before.net })
  }
  const actions = skills.filter(durable)
  const [owner] = members('player', b, true)
  for (const p of actions) {
    if (p.labels.some((l) => /^Remove( |$)/.test(l))) continue
    if (has(p, 'Attack') && !actions.some((q) => q !== p && q.fn === 'Action' && has(q, 'Attack')))
      continue
    const first = rollEffects(owner.conditions, [p.name, ...p.labels], !has(p, 'Self Only')).delta
    if (has(p, 'Defend') && !actions.some((q) => q !== p && has(q, 'Defend'))) continue
    if (strict) {
      // A spare roll must actually serve the same job. Don't tax the only
      // Bolster, healing route or opener or spread Hinder through the kit.
      if (weak.size && !weak.has(p.name)) continue
      if (conflict(p)) continue
      const roles = ['Attack', 'Defend', 'Bolster', 'Recover', 'Oppose', 'Support', 'Move'].filter((l) =>
        has(p, l)
      )
      if (
        !roles.length ||
        roles.some(
          (l) =>
            !actions.some(
              (q) =>
                q !== p &&
                has(q, l) &&
                !weak.has(q.name) &&
                !conflict(q) &&
                q.total >= 50 &&
                (l !== 'Attack' || q.fn === 'Action')
            )
        )
      )
        continue
    }
    // Avoid penalizing even an alternate roll that is already fragile.
    if (p.total + first - 10 < 50) continue
    const failed = events.failed === p.name && has(p, 'Defend')
    if (!failed && !(events.used ?? []).includes(p.name)) continue
    offer(
      'Named',
      failed ? 'Broken Guard' : 'Rattled',
      [hinder(p.name)],
      failed
        ? 'A Defend failed in the final round.'
        : 'A secondary Skill used in this fight can bear a setback.',
      2
    )
  }
  if (events.type && Object.hasOwn(scars, events.type) && events.recurs) {
    for (const [title, type] of scars[events.type]) {
      if ((events.otherDamage ?? []).includes(type)) continue
      offer(
        'Scar',
        title,
        [amplify(type)],
        'A ' + events.type + ' injury left a sensitivity to ' + type + '.',
        2
      )
    }
  }
  const under = { id: 'flaw.under-n-10-wounded', n: 8 }
  const real = actions.filter((q) => (events.used ?? []).includes(q.name) && !has(q, 'Unreducable'))
  const bolstered = real.filter(
    (q) =>
      (!strict || events.bolsters?.includes(q.name)) &&
      has(q, 'Bolster') &&
      (events.boons ?? []).some((l) => has(q, l))
  )
  const blocked = (label) => strict && skills.some((q) => weak.has(q.name) && has(q, label))
  if (
    !blocked('Recover') &&
    events.heal &&
    real.some((q) => has(q, 'Recover') && (!strict || events.healers?.includes(q.name))) &&
    !skills.some((q) => has(q, 'Regenerate'))
  )
    offer(
      'Recovery',
      'Slow Knitting',
      version < 4
        ? [under, 'bane.reduce-recover']
        : [
            { id: 'flaw.if-not-x', x: { id: 'boon.regenerate' } },
            ...(version === 5 ? [{ ...under, n: 9 }] : []),
            'bane.reduce-recover',
          ],
      'The wound reopened after a successful Recover.',
      2
    )
  if (!blocked('Bolster') && bolstered.length && (!strict || !skills.some((q) => has(q, 'Regenerate'))))
    offer(
      'Bolster',
      'Faltering Rhythm',
      [under, 'bane.reduce-boon'],
      'A temporary Boon took hold before the defeat.',
      2
    )
  if (
    events.cleansed &&
    events.bane &&
    real.some(
      (q) =>
        (!strict || events.cleansers?.includes(q.name)) &&
        q.labels.some((l) => ['Remove', 'Remove Bane'].includes(l))
    )
  )
    offer(
      'Cleanse',
      'Clinging Hex',
      ['bane.reduce-remove-bane'],
      'A Bane had to be cleared during the fight.',
      2
    )
  const stripped = (q) => !strict || events.lost?.some((l) => has(q, l))
  if (
    events.stripped &&
    (bolstered.some(stripped) ||
      skills.some(
        (q) =>
          q.fn === 'Passive' &&
          stripped(q) &&
          !q.unsecured &&
          !has(q, 'Transferable') &&
          !has(q, 'Permanent') &&
          !has(q, 'Shared Only') &&
          !q.bindings.some((t) =>
            ['reward.uses', 'reward-restriction.no-reset', 'reward-unique.attached-to-x'].includes(t.id)
          )
      ))
  )
    offer(
      'Dispel',
      'Loose Thread',
      ['bane.amplify-remove-boon'],
      'An opponent stripped a Boon from the character.',
      version === 2 ? 3 : 2
    )
  // A condition reference must survive treatment even when the owner's
  // current kit doesn't create that condition. Use the library reference.
  if (
    events.banes?.includes('Immobile') &&
    (!strict ||
      actions.some(
        (q) =>
          has(q, 'Attack') &&
          q.fn === 'Action' &&
          (has(q, 'Any') || ['0', '1', '2'].every((l) => has(q, l)))
      ))
  )
    offer(
      'Snare',
      'Stiff Ankle',
      [amplify(strict ? { id: 'bane.immobile' } : 'Immobile')],
      'Immobile caught the character before defeat.',
      2
    )
  if (!blocked('Bolster') && events.boons?.includes('Hidden') && bolstered.some((q) => has(q, 'Hidden')))
    offer(
      'Veil',
      'Telltale Shadow',
      [{ id: 'bane.reduce-x', x: strict ? { id: 'boon.hidden' } : 'Hidden' }],
      'The character took cover with Hidden.',
      2
    )
  if (events.bane)
    offer(
      'Wounded',
      'Frayed Nerves',
      [over(2), 'bane.amplify-bane'],
      'A Bane took hold before defeat.',
      2
    )
  offer(
    'Initiative',
    'Jangled Nerves',
    [slow],
    events.first === false ? 'The foe took the initiative.' : 'The defeat shook the next opening.',
    events.first === false ? 2 : 1
  )
  return candidates
}
export function proposal(b, seed, events = {}, version = 4) {
  const candidates = options(b, seed, events, version)
  const r = stream((seed ^ 0x710c14bf) >>> 0)
  // A fresh, relevant family wins over stacking. If all are represented, prefer
  // the fewest copies and measure the effective change before adding another.
  if (!candidates.length) throw Error('No effective 55 FP consequence')
  const min = Math.min(...candidates.map((t) => t.copies))
  const fresh = candidates.filter((t) => t.copies === min)
  const rank = Math.max(...fresh.map((t) => t.rank))
  const best = fresh.filter((t) => t.rank === rank)
  const family = r.pick([...new Set(best.map((t) => t.family))])
  return r.pick(best.filter((t) => t.family === family))
}

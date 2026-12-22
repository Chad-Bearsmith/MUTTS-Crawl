// SRD Flaw Rules & Death and Consequences, Crawl Reviews 35–36.
// A proposal is made from lasting purchases and events observed in this defeat.
// No changes to an accepted Flaw. The offer is always a single 55 FP purchase.
import { stream } from '../../src/rules/construction.ts'
import { members } from '../../src/rules/combat.ts'
import { refresh } from '../../src/rules/runtime.ts'
import { nameOf, active, rollEffects, adjustment } from '../../src/rules/conditions.ts'
import { relieve } from '../../src/rules/party.ts'
import { removal } from '../../src/journey/journey.ts'
import { lookup } from '../../src/rules/library.ts'
import { amplify, slow, over, hinder, buy } from './design.mjs'

const elements = {
  Fire: 'Cinder Scar',
  Cold: 'Frostbite',
  Acid: 'Caustic Scar',
  Electric: 'Aftershock',
  Void: 'Hollow Mark',
  Radiant: 'Lightburn',
  Bludgeoning: 'Bruised Ribs',
  Piercing: 'Puncture Scar',
  Slashing: 'Old Cut',
  Psychic: 'Lingering Echo',
}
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
function effectAt(b, p, damageFraction = 0) {
  const [u] = members('player', b, true)
  u.damage = Math.ceil(u.threshold * damageFraction)
  refresh(u)
  const t = bane(p),
    a = u.conditions
  const combined =
    active(a).find((c) => c.kind === 'Bane' && nameOf(c) === effectName(p))?.magnitude ?? 0
  let net
  if (t.id === slow) net = rollEffects(a, ['Universal', 'Stamina'], false, true).delta
  else if (t.id === 'flaw-bane.hinder-x') {
    const skill = u.catalog.find((i) => i.purchase.name === t.x)?.purchase
    if (!skill) return { combined, net: null }
    net = rollEffects(a, [skill.name, ...skill.labels], !has(skill, 'Self Only')).delta
  } else if (t.id === 'bane.amplify-x') net = adjustment(a, 'Damage', t.x, false)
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
export function proposal(b, seed, events = {}, version = 6) {
  const r = stream((seed ^ 0x710c14bf) >>> 0),
    skills = b.skills,
    flaws = skills.filter((t) => t.fn === 'Flaw')
  const owned = new Set(
    [
      ...skills,
      ...b.universal,
      ...b.independent.flatMap((body) => [...body.skills, ...body.flaws]),
    ].flatMap((p) => [p.name, p.displayName])
  )
  const candidates = []
  function offer(family, base, tags, reason, rank) {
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
    if (has(p, 'Remove Bane') || has(p, 'Remove') || has(p, 'Remove Hinder ' + p.name)) continue
    if (has(p, 'Attack') && !actions.some((q) => q !== p && q.fn === 'Action' && has(q, 'Attack')))
      continue
    const first = rollEffects(owner.conditions, [p.name, ...p.labels], !has(p, 'Self Only')).delta
    if (has(p, 'Defend') && !actions.some((q) => q !== p && has(q, 'Defend'))) continue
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
      failed ? 3 : 1
    )
  }
  if (events.type && Object.hasOwn(elements, events.type) && events.recurs) {
    if (version === 5)
      offer(
        'Scar',
        elements[events.type],
        [amplify(events.type)],
        'A surviving opponent dealt ' + events.type + ' Damage on the deciding hit.',
        2
      )
    else {
      const choices = scars[events.type].filter(([, type]) => !(events.otherDamage ?? []).includes(type))
      if (choices.length) {
        const fewest = Math.min(
          ...choices.map(([, type]) => flaws.filter((p) => effectName(p) === 'Amplify ' + type).length)
        )
        const [title, type] = stream((seed ^ 0x2e7c138a) >>> 0).pick(
          choices.filter(
            ([, t]) => flaws.filter((p) => effectName(p) === 'Amplify ' + t).length === fewest
          )
        )
        offer(
          'Scar',
          title,
          [amplify(type)],
          'A ' + events.type + ' injury left a sensitivity to ' + type + '.',
          2
        )
      }
    }
  }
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

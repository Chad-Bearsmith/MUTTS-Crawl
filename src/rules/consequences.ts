// Death & Consequences, Flaw Rules. A consequence never funds a purchase.
// Review 39. Offer construction has its own random stream and no access to
// an opponent's private kit or future dice.
import { compile, stream, type Purchase } from './construction.ts'
import { quote, type Binding } from './library.ts'
import { concrete, labelOf } from './bindings.ts'
import type { Build } from './build.ts'
import { conditionFromTag } from './effects.ts'
import { rollEffects } from './conditions.ts'
import type { Unit } from './runtime.ts'

export type Evidence = {
  rest?: boolean
  first?: boolean
  type?: string
  recurs?: boolean
  hits?: string[]
  banes?: string[]
  used?: string[]
  healers?: string[]
  bolsters?: string[]
  boons?: string[]
  cleansers?: string[]
  lost?: string[]
  failed?: string
  failedRound?: number
}
export function personalPurchase(name: string, tags: Binding[], magnitude: number, skills: Purchase[]) {
  const bindings = [{ id: 'flaw.function' }, ...tags]
  const points = bindings.reduce((fp, t) => fp + quote(t), 5 * magnitude)
  if (!Number.isSafeInteger(magnitude) || magnitude < 5 || points <= 0)
    throw Error('Invalid personal Flaw')
  const p = compile(name, points, bindings, {
    purpose: 'Flaw',
    context: { skills: skills.filter((q) => q.fn !== 'Flaw').map((q) => q.name) },
  })
  if (p.magnitude !== magnitude || p.remainder !== 0) throw Error('Incorrect Flaw cost')
  return p
}

// A physical or magical mark can leave the character sensitive to a different
// hazard. Every proposed type must have a normal source in the setting.
const scars: Record<string, [string, string][]> = {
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

const has = (p: Purchase, t: string) => p.labels.includes(t)
const lasting = (q: Purchase) =>
  !q.unsecured &&
  !['Transferable', 'Shared Only', 'Inherited Only'].some((t) => has(q, t)) &&
  !q.bindings.some((t) =>
    ['reward.uses', 'reward-restriction.no-reset', 'reward-unique.attached-to-x'].includes(t.id)
  )
const strength = {
  Scar: [7, 11, 18],
  Initiative: [6, 10, 17],
  Named: [5, 9, 14],
  Wounded: [5, 8, 13],
  Recovery: [5, 7, 10],
  Bolster: [5, 8, 12],
  Cleanse: [6, 10, 15],
  Dispel: [6, 10, 16],
  Veil: [6, 11, 17],
  Snare: [5, 8, 12],
  Echo: [5, 9, 14],
  Focus: [6, 10, 16],
  Entangled: [6, 10, 15],
  Glare: [5, 9, 13],
}
type Family = keyof typeof strength
// Review 53. Use the same Bane and bound target as active(), regardless
// of the injury's name or whether its original restrictions are active.
function baneKey(bane: Binding) {
  const { label, x } = conditionFromTag(concrete(bane), 'player').condition
  return JSON.stringify([label, x])
}
export function personalBane(p: Purchase) {
  // Compiled Flaws end with their one Bane, after all Flaw Tags.
  return baneKey(p.bindings.at(-1)!)
}
function worsen(p: Purchase, skills: Purchase[]) {
  return personalPurchase(p.name, p.bindings.slice(1), p.magnitude! + 1, skills)
}
export function acceptConsequence(build: Build, offer: Purchase) {
  const key = personalBane(offer)
  const i = build.skills.findIndex((p) => p.fn === 'Flaw' && personalBane(p) === key)
  if (i < 0) build.skills.push(offer)
  else {
    const expected = worsen(build.skills[i], build.skills)
    if (
      expected.name !== offer.name ||
      expected.magnitude !== offer.magnitude ||
      expected.points !== offer.points ||
      JSON.stringify(expected.bindings) !== JSON.stringify(offer.bindings)
    )
      throw Error('Stale Consequence')
    build.skills[i] = offer
  }
}
type Option = { family: Family; name: string; tags: Binding[]; max: number; existing?: Purchase }
export function consequenceOptions(b: Build, e: Evidence, actor?: Unit) {
  const skills = b.skills
  const flaws = skills.filter((p) => p.fn === 'Flaw')
  const byBane = new Map(flaws.map((p) => [personalBane(p), p]))
  const held = flaws.map((q) => q.labels.at(-1)!)
  const weak = new Set(
    flaws.flatMap((q) => q.bindings.filter((t) => t.id === 'flaw-bane.hinder-x').map((t) => t.x))
  )
  const blocked = (label: string) => skills.some((q) => weak.has(q.name) && has(q, label))
  const all = skills.filter(
    (q) =>
      lasting(q) &&
      ['Action', 'Reaction'].includes(q.fn) &&
      !has(q, 'Unerring') &&
      (!actor || actor.catalog.some((i) => i.purchase.name === q.name))
  )
  const used = all.filter((q) => e.used?.includes(q.name) && !has(q, 'Unreducable'))
  const boons = used.filter((q) => e.bolsters?.includes(q.name) && has(q, 'Bolster'))
  const results: Option[] = []
  function add(family: Family, name: string, bane: Binding, gates: Binding[] = [], max = Infinity) {
    if (max < 5) return
    results.push({ family, name, tags: [...gates, bane], max, existing: byBane.get(baneKey(bane)) })
  }
  const amplify = (x: string | Binding) => ({ id: 'bane.amplify-x', x })
  if (e.type && e.recurs && Object.hasOwn(scars, e.type))
    for (const [name, type] of scars[e.type])
      if (!e.hits?.includes(type)) add('Scar', name, amplify(type))
  const overlap = (q: Purchase) =>
    (has(q, 'Recover') && held.includes('Reduce Recover')) ||
    (has(q, 'Bolster') &&
      (held.includes('Reduce Boon') || q.labels.some((l) => held.includes('Reduce ' + l))))
  for (const p of all) {
    if (
      weak.size ||
      overlap(p) ||
      !e.used?.includes(p.name) ||
      p.labels.some((t) => /^Remove( |$)/.test(t))
    )
      continue
    const roles = ['Attack', 'Defend', 'Bolster', 'Recover', 'Support', 'Move', 'Oppose'].filter((t) =>
      has(p, t)
    )
    if (
      !roles.length ||
      roles.some(
        (t) =>
          !all.some(
            (q) =>
              q !== p &&
              has(q, t) &&
              !overlap(q) &&
              (q.total ?? 0) >= 50 &&
              (t !== 'Attack' || q.fn === 'Action')
          )
      )
    )
      continue
    const delta = actor
      ? Math.min(
          0,
          rollEffects(
            actor.conditions.filter((c) => c.static !== undefined),
            [p.name, ...p.labels],
            !has(p, 'Self Only')
          ).delta
        )
      : 0
    add(
      'Named',
      e.failed === p.name ? 'Broken Guard' : 'Rattled',
      { id: 'flaw-bane.hinder-x', x: p.name },
      [],
      (p.total ?? 0) + delta - 50
    )
  }
  const regen = skills.some((q) => has(q, 'Regenerate'))
  if (
    !blocked('Recover') &&
    !regen &&
    used.some((q) => has(q, 'Recover') && e.healers?.includes(q.name))
  )
    add('Recovery', 'Slow Knitting', { id: 'bane.reduce-recover' }, [
      { id: 'flaw.if-not-x', x: { id: 'boon.regenerate' } },
    ])
  const hidden = boons.some((q) => has(q, 'Hidden')) && e.boons?.includes('Hidden')
  if (!blocked('Bolster') && boons.length) {
    if (!regen && !held.some((l) => /^Reduce (Hidden|Boost )/.test(l)))
      add('Bolster', 'Faltering Rhythm', { id: 'bane.reduce-boon' }, [
        { id: 'flaw.under-n-10-wounded', n: 8 },
      ])
    if (!held.includes('Reduce Boon')) {
      if (hidden) add('Veil', 'Telltale Shadow', { id: 'bane.reduce-x', x: { id: 'boon.hidden' } })
      // Only a rolled Boon can lose Degrees. A passive Boost is untouched.
      const seen = new Set<string>()
      for (const p of boons)
        for (const t of p.bindings) {
          if (!t.id.startsWith('boon.boost-x-')) continue
          const l = labelOf(t)
          if (seen.has(l) || !e.boons?.includes(l)) continue
          seen.add(l)
          add('Focus', 'Broken Cadence', { id: 'bane.reduce-x', x: t })
        }
    }
  }
  if (
    e.lost?.length &&
    [...boons, ...skills.filter((p) => lasting(p) && p.fn === 'Passive' && !has(p, 'Permanent'))].some(
      (q) => e.lost?.some((l) => has(q, l))
    )
  )
    add('Dispel', 'Loose Thread', { id: 'bane.amplify-remove-boon' })
  const caught = e.banes?.includes('Immobile')
  if (
    e.banes?.length &&
    used.some((q) => e.cleansers?.includes(q.name) && (has(q, 'Remove') || has(q, 'Remove Bane')))
  ) {
    if (!held.includes('Reduce Remove Immobile'))
      add('Cleanse', 'Clinging Hex', { id: 'bane.reduce-remove-bane' })
    if (caught && !held.includes('Reduce Remove Bane') && !held.includes('Amplify Immobile'))
      add('Entangled', 'Knotted Cord', { id: 'bane.reduce-remove-x', x: { id: 'bane.immobile' } })
  }
  const flexible = all.some(
    (q) =>
      has(q, 'Attack') && q.fn === 'Action' && (has(q, 'Any') || ['0', '1', '2'].every((t) => has(q, t)))
  )
  if (e.banes?.length && !held.some((l) => /^Amplify (Immobile|Recurring |Blind)/.test(l)))
    add('Wounded', 'Frayed Nerves', { id: 'bane.amplify-bane' }, [
      { id: 'flaw.over-n-10-wounded', n: 2 },
    ])
  if (e.rest && !held.some((l) => /^Amplify (Immobile|Recurring |Blind)/.test(l)))
    add('Wounded', 'Fitful Sleep', { id: 'bane.amplify-bane' }, [{ id: 'flaw.if-wounded' }])
  if (!held.includes('Amplify Bane')) {
    if (caught && flexible && !held.includes('Reduce Remove Immobile'))
      add('Snare', 'Stiff Ankle', amplify({ id: 'bane.immobile' }))
    if (e.banes?.includes('Blind')) add('Glare', 'Light Dazzled', amplify({ id: 'bane.blind' }))
    for (const l of e.banes ?? []) {
      if (!l.startsWith('Recurring ')) continue
      const x = l.slice(10)
      if (Object.hasOwn(scars, x)) add('Echo', 'Phantom Pain', amplify({ id: 'bane.recurring-x', x }))
    }
  }
  add('Initiative', 'Jangled Nerves', { id: 'flaw-bane.hinder-initiative' })
  return results
}

export function personalConsequence(b: Build, seed: number, e: Evidence = {}, actor?: Unit) {
  const options = consequenceOptions(b, e, actor)
  const unseen = options.filter((o) => !o.existing)
  const fresh = unseen.length ? unseen : options
  const pool =
    fresh.length > 1 && e.first === true ? fresh.filter((o) => o.family !== 'Initiative') : fresh
  const r = stream((seed ^ 0x710c14bf) >>> 0)
  const family = r.pick([...new Set(pool.map((o) => o.family))])
  const opt = r.pick(pool.filter((o) => o.family === family))
  if (opt.existing) return { purchase: worsen(opt.existing, b.skills), family, band: 0 }
  const names = new Set(
    [...b.skills, ...b.universal, ...b.independent.flatMap((i) => [...i.skills, ...i.flaws])].flatMap(
      (p) => [p.name, p.displayName]
    )
  )
  let name = opt.name
  for (let n = 2; names.has(name); n++) name = opt.name + ' ' + n
  // Strength describes the consequence at the moment it is relevant.
  // A harder hit need not be common. Avoid another large drawback on a
  // character already carrying one.
  const draw = stream((seed ^ 0xa95a325b) >>> 0)
  const roll = draw.draw(100)
  const loaded = b.skills.some((q) => q.fn === 'Flaw' && (q.magnitude ?? 0) >= 12)
  const band = roll < 40 ? 0 : roll < 80 || loaded ? 1 : 2
  const m = Math.min(opt.max, Math.max(5, strength[family][band] + draw.draw(3) - 1))
  // Some scars only reopen once the survivor has taken damage.
  const tags =
    family === 'Scar' && draw.draw(3) === 0 ? [{ id: 'flaw.if-wounded' }, ...opt.tags] : opt.tags
  const purchase = personalPurchase(name, tags, m, b.skills)
  return { purchase, family, band }
}

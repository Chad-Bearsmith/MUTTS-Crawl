import type { Ware } from '../pixels.ts'
import { nameKey, skillName } from '../naming.ts'
import { extend } from '../rules/build.ts'
import { generateSkill, stream, type Purchase } from '../rules/construction.ts'
import { type Party, type PartyCommand, stepParty } from '../rules/party.ts'
import { liveAddition, offers, type Reference } from '../rules/progression.ts'
import { tags } from '../rules/library.ts'
import { appearance, forms, hero, type Look } from '../encounters/cast.ts'

// SRD 35, Skill Advancement and Wealth & Rewards. Price each purchase
// separately at twice its progressive Learning Cost, including attachments.
export function price(bp: number) {
  if (!Number.isSafeInteger(bp) || bp < 1) throw Error('Invalid BP')
  let cost = Math.min(bp, 100) * 2
  for (let extra = bp - 100, rate = 10; extra > 0; extra -= 50, rate *= 5) {
    cost += Math.min(extra, 50) * rate
    if (!Number.isSafeInteger(cost)) throw Error('Invalid equipment price')
  }
  return cost
}
export function roll(seed: number, n: number, salt: number) {
  return stream((seed ^ Math.imul(n + 1, salt)) >>> 0).draw(2 ** 32)
}
export function inventory(s: Party) {
  const b = s.build
  return [
    ...[...b.universal, ...b.skills].map((p) => ({ p, ref: { name: p.name } as Reference })),
    ...b.independent.flatMap((i) =>
      i.skills.map((p) => ({ p, ref: { name: p.name, independent: i.ownerSkill } }))
    ),
  ]
}
export function same(a: Reference, b: Reference) {
  return a.name === b.name && a.independent === b.independent
}
export function item(s: Party, ref: Reference) {
  const entry = inventory(s).find((i) => same(i.ref, ref))
  if (!entry) throw Error('Unknown purchase')
  return entry.p
}
export function resale(s: Party, ref: Reference) {
  const p = item(s, ref)
  if (!p.labels.includes('Transferable')) throw Error('Choose equipment')
  const u = s.field.find((u) => u.body?.name === ref.independent)!
  const max = p.bindings.find((b) => b.id === 'reward.uses')?.n
  const owned = [...u.catalog, ...u.held]
  const spent = owned.find((i) => i.purchase.name === p.name)!.uses.permanent
  const group = [
    p,
    ...inventory(s)
      .filter(
        (i) =>
          i.ref.independent === ref.independent &&
          i.p.bindings.some((b) => b.id === 'reward-unique.attached-to-x' && b.x === ref.name)
      )
      .map((i) => i.p),
  ]
  const value = group.reduce((v, part) => {
    const limit = part.bindings.find((b) => b.id === 'reward.uses')?.n
    const used = owned.find((i) => i.purchase.name === part.name)?.uses.permanent ?? 0
    return v + price(part.points) * (limit ? (limit - used) / limit : 1)
  }, 0)
  return {
    from: u.id,
    remaining: max && max - spent,
    price: Math.ceil(value / 4),
  }
}
const damage = tags
  .filter((t) => t.category === 'Damage' && t.contexts.includes('Skill'))
  .map((t) => t.id)
const attack = (id: string) => ['function.action', 'effect.attack', id, 'range.any']
export function stock(seed: number, wins: number, kiln = false) {
  const r = stream(roll(seed, wins, 0x91d3e127))
  const passive = r.pick([
    'boon.boost-initiative',
    'boon.reduce-bane',
    'boon.regenerate',
    'boon.fortune',
  ] as const)
  const strike = kiln ? 'damage.fire' : r.pick(damage)
  const tiers = stream(roll(seed, wins, 0x411acb63))
  const get = (icon: Ware, name: string, required: (string | { id: string; n: number })[]) => {
    const points =
      icon === 'tonic'
        ? tiers.pick([10, 25, 50])
        : icon === 'crook'
          ? tiers.pick([100, 125, 150])
          : tiers.pick([50, 75, 100])
    return {
      icon,
      price: price(points),
      skill: generateSkill(r.draw(2 ** 32), {
        purpose: 'Reward',
        name,
        points,
        required: [...required, 'reward-unique.transferable'],
      }),
    }
  }
  const [title, icon] = (
    {
      'boon.boost-initiative': ['Swiftwater Ring', 'ring'],
      'boon.reduce-bane': ['Warding Mantle', 'mantle'],
      'boon.regenerate': ['Bloom Pendant', 'pendant'],
      'boon.fortune': ['Lucky Bracelet', 'bracelet'],
    } as const
  )[passive]
  return [
    get(icon, title, ['function.passive', passive]),
    get('tonic', r.pick(['Dewdrop Tonic', 'Springwater Tonic', 'Rainfall Tonic']), [
      'function.action',
      'effect.recover',
      'range.self',
      { id: 'reward.uses', n: 5 },
    ]),
    get('crook', strike[7].toUpperCase() + strike.slice(8) + ' Crook', attack(strike)),
  ]
}
export type Bonus = Extract<PartyCommand, { type: 'awardTag' | 'awardSkill' }>
export function drop(seed: number, wins: number) {
  const r = stream(roll(seed, wins, 0x48ae19cb))
  const d = r.draw(200)
  return {
    kind: d === 0 ? 'Independent' : d < 10 ? 'Skill' : d < 50 ? 'Tag' : 'Wealth',
    seed: r.draw(2 ** 32),
    relief: r.draw(100) === 0,
  } as const
}
export function bonus(s: Party, roll: ReturnType<typeof drop>): Bonus | undefined {
  const { kind, seed } = roll
  if (kind === 'Wealth') return
  const r = stream(seed)
  const list = inventory(s)
  const used = new Set(list.map(({ p }) => nameKey(p.name)))
  if (kind === 'Tag') {
    const scope = list.map((i) => i.p).reduce(extend, {})
    const pool = list.filter(
      ({ p }) => !['Universal', 'Flaw'].includes(p.fn) && !p.labels.includes('No Improvement')
    )
    while (pool.length) {
      const [{ p, ref }] = pool.splice(r.draw(pool.length), 1)
      const choices = offers(p, r.draw(2 ** 32), scope, (tag) => {
        if (!liveAddition(p, tag)) throw Error('Unavailable in solo play')
        stepParty(s, { type: 'awardTag', skill: ref, tag })
      })
      if (choices.length) return { type: 'awardTag', skill: ref, tag: r.pick(choices) }
    }
    return
  }
  const independent = kind === 'Independent'
  const fresh = damage.filter((id) => !list.some(({ p }) => p.bindings.some((b) => b.id === id)))
  const strike = attack(r.pick(fresh.length ? fresh : damage))
  const required = independent
    ? strike
    : r.pick([
        [...strike, r.pick(['bane.immobile', 'bane.blind', 'bane.reduce-recover', 'bane.recurring-x'])],
        [...strike, r.pick(['unique.unerring', 'unique.lucky'])],
        ['function.action', 'effect.recover', 'range.self', r.pick(['unique.unerring', 'unique.lucky'])],
        [
          'function.passive',
          r.pick(['boon.regenerate', 'boon.fortune', 'boon.reduce-bane', 'boon.boost-initiative']),
        ],
        [
          'function.action',
          'effect.bolster',
          r.pick(['boon.regenerate', 'boon.hidden', 'boon.fortune']),
          'range.self',
        ],
        [
          'function.reaction',
          'opposition.defend',
          'trigger.on-attack',
          'range.self-only',
          'restriction.reactive',
          r.pick(['unique.lucky', 'unique.unerring', 'unique.innate']),
        ],
      ])
  const p = generateSkill(seed, {
    purpose: independent ? 'Skill' : 'Reward',
    independent,
    points: 100,
    required,
  })
  p.name = skillName(seed, 'prize', p.labels, 'Storm Ferry', used)
  if (!independent) return { type: 'awardSkill', skill: p }
  const root =
    r.pick(['Briar', 'Copper', 'Whistle', 'Moss', 'Reed', 'Lantern', 'River', 'Thistle']) +
    ' ' +
    r.pick(['Echo', 'Piper', 'Warden', 'Herald', 'Scout'])
  let name = root
  for (let i = 2; used.has(nameKey(name)); i++) name = root + ' ' + i
  const skill = generateSkill(seed, {
    purpose: 'Reward',
    points: 100,
    name,
    required: ['function.independent'],
  })
  const flaw = generateSkill(seed, {
    purpose: 'Flaw',
    independent: true,
    points: 100,
    name: 'Unsteady',
    required: [
      r.pick(['flaw.if-wounded', 'flaw.if-not-wounded']),
      r.pick(['bane.blind', 'bane.immobile', 'flaw-bane.hinder-initiative']),
    ],
  })
  return { type: 'awardSkill', skill, independent: { skills: [p], flaws: [flaw] } }
}
export function partyArt(s: Party, seed: number, previous: Record<string, Look> = {}) {
  const looks: Record<string, Look> = { player: previous.player ?? appearance(hero, 0, true, 'Rowan') }
  const pool = forms.filter((f) => !f.variant && f.pool !== 'enemy')
  for (const u of s.field) {
    if (!u.body) continue
    const key = [...u.body.name].reduce((n, ch) => Math.imul(n, 31) + ch.charCodeAt(0), seed)
    const r = stream(key >>> 0)
    looks[u.id] = previous[u.id] ?? appearance(r.pick(pool), r.draw(3), true, u.body.name)
  }
  return looks
}
export function nextLook(before: Look) {
  const form = forms.find(
    (f) => f.family === before.form.family && !!f.variant !== !!before.form.variant
  )
  return form
    ? appearance(form, 0, true, before.name)
    : appearance(before.form, (before.form.hues.indexOf(before.hue) + 1) % 3, true, before.name)
}

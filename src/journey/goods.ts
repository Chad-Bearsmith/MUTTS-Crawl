import { independentGear } from '../rules/equipment.ts'
import type { Binding } from '../rules/library.ts'
import { outfitter, type Outfit } from './equipment.ts'
import { budget, type EnemyPackage } from '../rules/creation.ts'
import { growthOffers } from '../rules/growth.ts'
import { prize } from './prizes.ts'
import { stream } from '../rules/construction.ts'
import { type Party, type PartyCommand, stepParty } from '../rules/party.ts'
import { type Reference } from '../rules/progression.ts'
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
  if (independentGear(p))
    return { from: 'player', price: Math.ceil(price(p.points) / 4), remaining: undefined }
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
export function stock(seed: number, cycle: number, kiln = false, party?: Outfit, zones = false) {
  const r = stream(roll(seed, cycle, 0x411acb63))
  const bands = [r.pick([50, 75, 100]), r.pick([10, 25, 50]), r.pick([100, 125, 150])]
  return outfitter(roll(seed, cycle, 0x91d3e127), bands, kiln, party, zones).map((skill) => ({
    skill,
    price: price(skill.points),
  }))
}
export type Bonus = Extract<PartyCommand, { type: 'awardTag' | 'awardSkill' }>
export function drop(seed: number, wins: number, tier: EnemyPackage = 'Basic Foe') {
  const r = stream(roll(seed, wins, 0x48ae19cb))
  const d = r.draw(200)
  return {
    tier,
    kind: d === 0 ? 'Independent' : d < 10 ? 'Skill' : d < 50 ? 'Tag' : 'Wealth',
    seed: r.draw(2 ** 32),
    relief: r.draw(100) === 0,
  } as const
}
function grant(skill: Reference, tag: Binding, companion?: Binding) {
  return { type: 'awardTag' as const, skill, tag, ...(companion ? { companion } : {}) }
}
export function bonus(s: Party, roll: ReturnType<typeof drop>, recipient?: string): Bonus | undefined {
  const { kind, seed } = roll
  if (recipient !== undefined && kind !== 'Skill') throw Error('Invalid Reward recipient')
  if (kind === 'Wealth') return
  if (kind !== 'Tag') return prize(s, seed, budget(roll.tier).limit, kind === 'Independent', recipient)
  const r = stream(seed)
  const list = inventory(s)
  const pool = list.filter(
    ({ p }) => !['Universal', 'Flaw'].includes(p.fn) && !p.labels.includes('No Improvement')
  )
  while (pool.length) {
    const [{ p, ref }] = pool.splice(r.draw(pool.length), 1)
    const list = growthOffers(s, ref, p, r.draw(2 ** 32), 'funded', (tag, _, companion) => {
      stepParty(s, grant(ref, tag, companion))
    })
    if (list.length) {
      const option = r.pick(list)
      return grant(ref, option.tag, option.companion)
    }
  }
}
export function partyLooks(s: Party, seed: number, previous: Record<string, Look> = {}) {
  const looks: Record<string, Look> = { player: previous.player ?? appearance(hero, 0, 'Rowan') }
  const pool = forms.filter((f) => !f.variant && f.pool !== 'enemy')
  for (const u of s.field) {
    if (!u.body) continue
    const key = [...u.body.name].reduce((n, ch) => Math.imul(n, 31) + ch.charCodeAt(0), seed)
    const r = stream(key >>> 0)
    looks[u.id] = previous[u.id] ?? appearance(r.pick(pool), r.draw(2), u.body.name)
  }
  return looks
}
export function nextLook(before: Look) {
  const form = forms.find(
    (f) => f.family === before.form.family && !!f.variant !== !!before.form.variant
  )
  return form
    ? appearance(form, before.drawing, before.name)
    : appearance(before.form, 1 - before.drawing, before.name)
}

// Victory still awards at most one prize. A second, fixed preview is
// independent of the primary draw, including its RNG and recipient.
export function otherBonus(s: Party, table: ReturnType<typeof drop>, first: Bonus): Bonus | undefined {
  const seed = (table.seed ^ 0xc3bc06ad) >>> 0
  if (first.type === 'awardSkill') {
    const other = prize(
      s,
      seed,
      first.skill.points,
      !!first.independent,
      first.recipient,
      first.independent?.skills[0] ?? first.skill
    )
    return other.type === 'awardSkill' && other.skill.name !== first.skill.name ? other : undefined
  }
  const r = stream(seed)
  const pool = inventory(s).filter(
    ({ p }) => !['Universal', 'Flaw'].includes(p.fn) && !p.labels.includes('No Improvement')
  )
  while (pool.length) {
    const [{ p, ref }] = pool.splice(r.draw(pool.length), 1)
    const [option] = growthOffers(
      s,
      ref,
      p,
      r.draw(2 ** 32),
      'funded',
      (tag, _, companion) => {
        stepParty(s, grant(ref, tag, companion))
      },
      { alternative: true, exclude: same(ref, first.skill) ? first.tag : undefined }
    )
    if (option) return grant(ref, option.tag, option.companion)
  }
}

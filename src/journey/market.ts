// Build Review 46. Town stock uses a frozen snapshot. Traders and finds
// still use the original outfitter and never draw from the town streams.
import { powerBand } from '../encounters/scaling.ts'
import { derive } from '../dungeon/layout.ts'
import { compile, stream, type Purchase } from '../rules/construction.ts'
import { lookup } from '../rules/library.ts'
import { adaptiveFlaws } from '../rules/partnerFlaws.ts'
import { newPartner } from '../rules/partnerRoles.ts'
import type { Party } from '../rules/party.ts'
import { nameKey } from '../naming.ts'
import { outfitter, type Outfit } from './equipment.ts'
import { price, stock } from './goods.ts'
import { designs, linkedTool } from './merchandise.ts'

export type Offer = {
  skill: Purchase
  price: number
  independent?: { skills: Purchase[]; flaws: Purchase[] }
  attachments?: Purchase[]
}

type Snapshot = {
  cycle: number
  build: { skills: Purchase[] }
  owned: { name: string; points: number }[]
  partners: string[]
  limit?: number
}
type Market = Snapshot | (Outfit & { cycle: number; owned?: never; partners?: never; limit?: never })
export function restock(s: Party, cycle: number, prior = false, scaled = true): Market {
  const permanent = s.build.skills.filter((p) => !p.labels.includes('No Improvement') && p.fn !== 'Flaw')
  if (prior) {
    const skills = permanent.map(({ fn, labels, bindings }) => ({ fn, labels, bindings }))
    return { cycle, build: { skills: structuredClone(skills) } }
  }
  // No references into the owner's live inventory. Every town rolls from
  // the same snapshot, including towns the player has not visited yet.
  const owned = [...s.build.skills, ...s.build.universal].map((p) => ({
    name: p.name,
    points: p.points,
  }))
  const partners = s.build.independent.flatMap((i) => i.skills.map((p) => p.name))
  const limit = scaled ? powerBand(s.build) : 100
  return {
    cycle,
    build: { skills: structuredClone(permanent) },
    owned,
    partners,
    ...(limit > 150 ? { limit } : {}),
  }
}
const noImprovement = { id: 'reward-restriction.no-improvement' }
export function fixedCompanion(
  seed: number,
  points: number,
  mill: boolean,
  owner: Purchase[],
  usedNames: string[] = []
): Offer {
  const shots = owner.filter(
    (p) =>
      p.fn === 'Action' &&
      p.labels.includes('Attack') &&
      !p.labels.some((t) => ['Unreactable', 'Shared Only'].includes(t))
  )
  const elements = shots.flatMap((p) =>
    p.bindings.filter((t) => lookup(t.id).category === 'Damage').map((t) => lookup(t.id).label)
  )
  const r = stream(seed)
  const type = elements.length ? r.pick(elements) : mill ? 'Fire' : 'Cold'
  const prefix = r.pick(mill ? ['Brass', 'Kiln', 'Copper', 'Oak'] : ['Tide', 'Willow', 'Shell', 'Pearl'])
  const used = new Set([...owner.map((p) => p.name), ...usedNames].map(nameKey))
  const fresh = (name: string) => {
    let label = name
    for (let n = 2; used.has(nameKey(label)); n++) label = name + ' ' + n
    used.add(nameKey(label))
    return label
  }
  // Pick a functioning personal response even when the owner has no
  // transferable support. The model has no access to inherited Skills.
  const personal = owner.filter((p) => !p.labels.includes('Shared Only'))
  const base = newPartner(personal, seed, points, type, prefix, fresh, undefined, [], true)
  const skill = compile(
    base.body.name.replace(/ \d+$/, ''),
    points,
    [...base.body.bindings, { id: 'reward-independent.no-improvement' }],
    { purpose: 'Reward' }
  )
  const signature = compile(base.skill.name, points, [...base.skill.bindings, noImprovement], {
    purpose: 'Reward',
    independent: true,
  })
  const flaws = adaptiveFlaws(
    seed,
    signature,
    personal.filter((p) => !p.labels.includes('Shared')),
    fresh
  )
  return { skill, independent: { skills: [signature], flaws }, price: price(points) }
}

const needs: Record<string, string> = {
  'Gatekeeper Clasp': 'Defend',
  'Silver Thimble': 'Recover',
  'Herald Pin': 'Bolster',
  'Windmill Brooch': 'Move',
}
function linked(charm: Purchase, tool: Offer, kit: Purchase[]) {
  const role = needs[charm.name]
  const type = charm.name.endsWith(' Signet') ? charm.name.split(' ')[0] : undefined
  if (!role && !type) return true
  return [...kit, tool.skill, ...(tool.attachments ?? [])].some(
    (p) =>
      !p.labels.includes('Shared Only') &&
      (role ? p.labels.includes(role) : p.labels.includes('Attack') && p.labels.includes(type!))
  )
}

export function townOffers(seed: number, mill: boolean, snapshot: Market, zones: boolean): Offer[] {
  const base: Offer[] = stock(seed, snapshot.cycle, mill, snapshot, zones, snapshot.limit)
  if (!snapshot.owned) return base
  return rotate(base, seed, mill, snapshot)
}
function rotate(base: Offer[], seed: number, mill: boolean, snapshot: Snapshot) {
  const kit = snapshot.build.skills
  const names = new Map(snapshot.owned.map((p) => [p.name, p.points]))
  const unavailable = (o: Offer) =>
    names.has(o.skill.name) || o.attachments?.some((p) => names.has(p.name))
  const salt = derive(seed, 'outfit/' + snapshot.cycle)
  const bands = base.map((w) => w.skill.points)
  const rolls: Purchase[][] = []
  const redraw = (n: number, k: number) => {
    rolls[n] ??= outfitter(derive(salt, 'old/' + n), bands, mill, snapshot, false)
    return { skill: rolls[n][k], price: base[k].price }
  }
  function choose(slot: number, tool: Offer): Offer {
    const item = base[slot],
      bp = bands[slot]
    if (item.skill.name === 'Unweave') return item
    const works = (w: Offer) =>
      !unavailable(w) &&
      (slot === 0
        ? linked(w.skill, tool, kit)
        : slot !== 2 || !!unavailable(base[0]) || linked(base[0].skill, w, kit))
    const label = 'slot/' + slot + '/'
    const r = stream(derive(salt, label + 'mix'))
    const draw = r.draw(100)
    if (slot === 2 && draw < 12) {
      const model = fixedCompanion(derive(salt, label + 'partner'), bp, mill, kit, [
        ...names.keys(),
        ...snapshot.partners,
      ])
      if (works(model)) return model
    }
    if (slot === 2 && (bp === 100 || bp > 150) && draw >= 12 && draw < 28) {
      const pair = linkedTool(derive(salt, label + 'pair'), mill, bp)
      if (works(pair)) return pair
    }
    // Try a new role even when the current Build already covers the basics.
    const mix = draw < (slot === 2 ? 60 : 42)
    if (!mix && works(item)) return item
    const pool = designs(derive(salt, label + 'design'), slot, bp, mill, kit).filter(works)
    if (mix && pool.length) return r.pick(pool)
    if (works(item)) return item
    for (let n = 0; n < 8; n++) {
      const w = redraw(n, slot)
      if (works(w)) return w
    }
    return pool.length ? r.pick(pool) : item
  }
  const tool = choose(2, base[2])
  const offers = [choose(0, tool), choose(1, tool), tool]
  // Retain a stronger copy for an exchange if a second fresh option
  // remains at or below the same list price. Never sample current Wealth.
  for (const k of [2, 0, 1]) {
    const w = base[k],
      held = names.get(w.skill.name)
    if (
      !held ||
      held >= w.skill.points ||
      !offers.some((other, t) => k !== t && !unavailable(other) && other.price <= w.price)
    )
      continue
    const trial = offers.with(k, w)
    if (linked(trial[0].skill, trial[2], kit)) offers[k] = w
  }
  return offers
}

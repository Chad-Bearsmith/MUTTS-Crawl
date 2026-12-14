// SRD Character Creation, Independent Skills, Enemy Rules and R27.
// Keep a ledger by BP source. Do not combine dedicated Expertise, Defend,
// general, and earned points into an interchangeable balance.
import {
  budget,
  validateUniversal,
  type Package,
  type CharacterPackage,
  characterPackages,
} from './creation.ts'
import { generateLoadout, extend, type Build } from './build.ts'
import { stream, type Purchase, type Request } from './construction.ts'
import { concrete, type Context } from './bindings.ts'
import { lookup } from './library.ts'

type Plan = {
  package: CharacterPackage
  health: number
  skills: Request[]
  independent?: { ownerSkill: string; skills: Request[] }[]
  context?: Context
}
const flawPoints = (items: Purchase[]) => items.reduce((n, p) => n + (p.fn === 'Flaw' ? p.points : 0), 0)
export function funding(name: Package, b: Build) {
  const caps = budget(name)
  const totals = b.universal.map((p) => p.points)
  if (
    totals.length !== 2 ||
    b.universal.some((p) => p.fn !== 'Universal') ||
    new Set(b.universal.map((p) => p.name)).size !== 2
  )
    throw Error('Expected both Universal Skills')
  validateUniversal(name, totals[0], totals[1])
  const left = {
    expertise: Number(caps.expertise),
    defend: Number(caps.defend),
    general: Number(caps.skills),
    earned: Math.min(caps.flaws, flawPoints(b.skills)),
  }
  const spent: {
    owner?: string
    name: string
    dedicated: number
    general: number
    earned: number
    independent: number
  }[] = []
  function buy(p: Purchase, owner?: string, available = 0) {
    if (p.fn === 'Flaw') return available
    if (
      p.fn === 'Universal' ||
      p.fn === 'Expertise' ||
      p.purpose !== 'Skill' ||
      !Number.isSafeInteger(p.points) ||
      p.points < 10 ||
      p.points > caps.limit
    )
      throw Error('Invalid purchase: ' + p.name)
    const independent = Math.min(available, p.points)
    let due = p.points - independent
    const special = p.labels.includes('Defend') ? 'defend' : undefined
    const dedicated = special ? Math.min(left[special], due) : 0
    if (special) left[special] -= dedicated
    due -= dedicated
    const general = Math.min(left.general, due)
    left.general -= general
    const earned = due - general
    if (earned > left.earned) throw Error('Budget exceeded at ' + p.name)
    left.earned -= earned
    spent.push({ owner, name: p.name, dedicated, general, earned, independent })
    return available - independent
  }
  for (const p of b.skills) buy(p)
  const unused = new Map<string, number>()
  for (const child of b.independent) {
    const body = b.skills.find((p) => p.fn === 'Independent' && p.name === child.ownerSkill)
    if (
      !body ||
      unused.has(body.name) ||
      child.flaws.some((p) => p.fn !== 'Flaw') ||
      child.skills.some((p) => p.fn === 'Independent' || p.fn === 'Flaw')
    )
      throw Error('Invalid Independent purchases')
    let available = Math.min(body.points, flawPoints(child.flaws))
    for (const p of child.skills) available = buy(p, body.name, available)
    unused.set(body.name, available)
  }
  if (unused.size !== b.skills.filter((p) => p.fn === 'Independent').length)
    throw Error('Missing Independent purchases')
  return { left, spent, unused: Object.fromEntries(unused) }
}

// An explicit ordered request is a workshop build, not a new starter policy.
// The first encounter can be passed this build with no translation step.
export function assemble(seed: number, plan: Plan) {
  const { health, package: name } = plan
  if (!characterPackages.includes(name)) throw Error('Expected a character package')
  const b = budget(name)
  validateUniversal(name, health, b.universal - health)
  const r = stream(seed),
    next = () => r.draw(2 ** 32)
  const universal = generateLoadout(
    next(),
    ['Health', 'Stamina'].map((name, i) => ({
      name,
      points: i ? b.universal - health : health,
      required: ['function.universal'],
    }))
  )
  const initial = universal.reduce(extend, plan.context ?? {})
  const skills = generateLoadout(next(), plan.skills, initial)
  const independent = (plan.independent ?? []).map(({ ownerSkill, skills: items }) => {
    const inherited = skills.filter((p) => p.labels.some((l) => l === 'Shared' || l === 'Shared Only'))
    const scope = inherited.reduce(extend, plan.context ?? {})
    const own = generateLoadout(
      next(),
      items.map((p) => ({ ...p, independent: true })),
      scope
    )
    if (own.some((p) => inherited.some((i) => i.name === p.name)))
      throw Error('Duplicate inherited name')
    return {
      ownerSkill,
      skills: own.filter((p) => p.fn !== 'Flaw'),
      flaws: own.filter((p) => p.fn === 'Flaw'),
    }
  })
  const build = { seed, characterPackage: name, universal, skills, independent }
  const ledger = funding(name, build)
  return { build, ledger }
}

// These are Crawl-specific starter requirements, separate from the
// approved packages. Restrict the reliable attack check to a self-sufficient
// Action, usable without any rolled prerequisite or a second actor.
export function checkDefaultStarter(b: Build) {
  const { left, spent } = funding('Flexible Basic', b)
  if (
    left.general ||
    b.skills.length !== 6 ||
    b.skills.some((p) => p.points !== 100 || p.fn === 'Flaw') ||
    spent.some((t) => t.owner && t.general)
  )
    throw Error('Expected six 100 BP Skills without PC Flaws')
  for (const child of b.independent) {
    if (flawPoints(child.flaws) < 100 || !child.skills.some((p) => p.points === 100))
      throw Error('Unfunded Independent')
  }
  const actions = b.skills.filter((p) => p.fn === 'Action' || p.fn === 'Reaction')
  const signatures = new Set<string>()
  for (const p of actions) {
    const signature = JSON.stringify(
      p.bindings
        .map(concrete)
        .map((b) => JSON.stringify([b.id, b.n, b.x, b.z]))
        .sort()
    )
    if (signatures.has(signature)) throw Error('Duplicate choice')
    signatures.add(signature)
  }
  const reliable = actions.some(
    (p) =>
      p.fn === 'Action' &&
      p.labels.includes('Any') &&
      p.bindings.some((t) => lookup(t.id).category === 'Damage') &&
      !p.bindings.some((t) => lookup(t.id).category === 'Restriction')
  )
  if (!reliable) throw Error('Missing reliable Damage')
  if (
    !b.skills.some((p) =>
      p.labels.some((t) => ['Defend', 'Recover', 'Regenerate', 'Boost Health'].includes(t))
    )
  )
    throw Error('Missing survivability')
}

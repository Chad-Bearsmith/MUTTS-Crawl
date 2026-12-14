import { budget, validateUniversal } from './rules/creation.ts'
import {
  build,
  banes,
  boons,
  defense,
  passive,
  ranges,
  usageLimits,
  restrictions,
  type Passive,
  type Tag,
  type Skill,
} from './skills.ts'
import { independentBody, roster, type IndependentId, type Modifier } from './independent.ts'
import { elements, forms, motifs } from './bellwater.ts'
import { tags } from './catalog.ts'
import { random } from './random.ts'

export const generatorVersion = 'bellwater-2'
export type Generator = 'bellwater-1' | typeof generatorVersion
export const choices = [0, 1, 2] as const
export type Choice = (typeof choices)[number]
export type Loadout = {
  theme: string
  attacks: Skill[]
  defend: Skill
  bolster?: Skill
  oppose?: Skill
  passive?: Passive
}
type Combatant = Loadout & { health: number; stamina: number }
type Ally = Loadout & ReturnType<typeof independentBody>
export type Builds = {
  generator: Generator
  choice: Choice
  rowan: Combatant
  frog: Combatant
  allies: Partial<Record<IndependentId, Ally>>
}

function stream(seed: number, salt: number) {
  const state = { rng: (seed ^ salt) >>> 0 }
  function draw(n: number) {
    return random(state, n)
  }
  function pick<T>(items: readonly T[]) {
    return items[draw(items.length)]
  }
  function shuffle<T>(items: readonly T[]) {
    const result = [...items]
    for (let i = result.length - 1; i > 0; i--) {
      const j = draw(i + 1)
      ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result
  }
  return { draw, pick, shuffle }
}
type Stream = ReturnType<typeof stream>

// Minimum spends below are generator preferences. Basic's published limits are 10–100.
const attackFloor = 65,
  defendFloor = 40,
  bodyBP = 100
function allocate(r: Stream, budget: number, minima: number[]) {
  const points = [...minima]
  let remaining = budget - points.reduce((a, b) => a + b, 0)
  if (remaining < 0 || budget > points.length * 100 || remaining % 5)
    throw Error('Infeasible Skill budget')
  for (; remaining > 0; remaining -= 5) {
    const open = points.map((_, i) => i).filter((i) => points[i] < 100)
    points[r.pick(open)] += 5
  }
  return points
}

// Compose exact sets of distances, including gaps. Ensure a usable close attack
// and a different ranged option for each primary fighter. Never fill in gaps.
function loadout(r: Stream, attackBP: number[], guardBP: number): Loadout {
  const theme = r.pick(motifs)
  const words = r.shuffle(forms)
  const used = new Set<string>()
  const attacks = attackBP.map((bp, index) => {
    const damage = r.pick(theme.damage)
    const first = index === 0 ? '0' : index === 1 ? r.pick(['1', '2'] as const) : r.pick(ranges)
    const available = r.shuffle(ranges.filter((d) => d !== first))
    const options = [first, ...available]
    let distances = options.slice(0, 1 + r.draw(3))
    // Bounded fallback over all non-empty subsets, without rerolling forever.
    const key = () => [...distances].sort().join('')
    for (let mask = 1; used.has(key()) && mask < 1 << ranges.length; mask++) {
      distances = options.filter((_, i) => mask & (1 << i))
    }
    if (used.has(key())) throw Error('No distinct range set')
    used.add(key())
    const list: Tag[] = ['Action', 'Attack', damage, ...distances.sort()]
    const name = elements[damage].root + ' ' + words[index]
    const base = build(name, bp, list)
    return r.draw(3) === 0 && base.total >= 35 ? build(name, bp, [...list, 'Lucky']) : base
  })
  const lucky = guardBP >= 55 && r.draw(3) === 0
  return {
    theme: theme.name,
    attacks,
    defend: build('Defend', guardBP, lucky ? [...defense, 'Lucky'] : defense),
  }
}

function body(r: Stream) {
  const mods: Modifier[] = []
  const anchor = r.pick(['Anchored', 'Stationary', null] as const)
  if (anchor) mods.push(anchor)
  const auto = r.draw(2)
  const directed = auto && (!anchor || r.draw(2))
  if (directed) mods.push('Self-Directed')
  // A 100 BP Autonomous Summon needs both a movement credit and Self-Directed.
  if ((!auto || (directed && anchor)) && r.draw(2)) mods.push('Summon')
  return independentBody(bodyBP, auto, mods)
}

function fighter(r: Stream, budget: number, ids: IndependentId[]) {
  const room = budget - bodyBP * ids.length
  const guards = 1 + ids.length
  const minAttacks = Math.max(2, Math.ceil(room / 100) - guards - ids.length)
  const maxAttacks = Math.floor((room - guards * defendFloor) / attackFloor) - ids.length
  if (maxAttacks < minAttacks) throw Error('Not enough BP for this party')
  const count = minAttacks + r.draw(maxAttacks - minAttacks + 1)
  const points = allocate(r, room, [
    ...Array(count + ids.length).fill(attackFloor),
    ...Array(guards).fill(defendFloor),
  ])
  const health = 35 + 5 * r.draw(6)
  const hero = {
    health,
    stamina: 100 - health,
    ...loadout(r, points.slice(0, count), points[count + ids.length]),
  }
  const allies: Builds['allies'] = {}
  ids.forEach((id, i) => {
    allies[id] = { ...body(r), ...loadout(r, [points[count + i]], points[count + ids.length + 1 + i]) }
  })
  return { hero, allies }
}

// A separate stream spends existing purchases so saved version 1 drafts replay exactly.
function expand(r: Stream, kit: Loadout, role: 'rowan' | 'frog' | 'independent') {
  if (role === 'rowan' && kit.attacks.length > 2 && r.draw(3) !== 0) {
    const purchase = kit.attacks.pop()!
    const distances = r
      .shuffle(ranges.slice(1))
      .slice(0, 1 + r.draw(Math.min(3, Math.floor((purchase.bp - 51) / 5))))
      .sort()
    kit.oppose = build(purchase.name, purchase.bp, ['Reaction', 'On Defend', 'Oppose', ...distances])
  }
  if (kit.attacks.length > 2 && r.draw(2)) {
    const purchase = kit.attacks.pop()!
    kit.passive = passive(purchase.name, purchase.bp)
  }
  if (kit.attacks.length > 2 && r.draw(2)) {
    const purchase = kit.attacks.pop()!
    kit.bolster = build(purchase.name, purchase.bp, ['Action', 'Bolster', 'Boost Attack', 'Self'])
  }
  kit.attacks = kit.attacks.map((k, i) => {
    let next = k
    if (r.draw(3) === 0 && k.total > (i === 0 ? 30 : 10))
      next = build(k.name, k.bp, [...k.list, 'Hinder Attack'])
    // Leave one unrestricted close attack. No credit for redundant limits.
    if (i > 0 && r.draw(4) !== 0) {
      const possible = usageLimits.filter((t) => next.total - tags[t].cost <= next.bp)
      next = build(k.name, k.bp, [...next.list, r.pick(possible)])
    }
    return next
  })
}
// Use another deterministic stream to vary effects independently of BP allocation.
function vary(r: Stream, kit: Loadout) {
  if (kit.passive && r.draw(2)) {
    const p = kit.passive
    kit.passive = passive(p.name, p.bp, r.pick(boons.filter((t) => p.bp >= 15 + tags[t].cost)))
  }
  if (kit.bolster && r.draw(2)) {
    const k = kit.bolster
    const effect = r.pick([...boons, 'Recover', 'Remove Hinder Attack'] as Tag[])
    kit.bolster = build(
      k.name,
      k.bp,
      boons.includes(effect) ? ['Action', 'Bolster', effect, 'Self'] : ['Action', effect, 'Self']
    )
  }
  kit.attacks = kit.attacks.map((k, i) => {
    if (r.draw(3) !== 0 || i === 0) return k
    const base = k.list.filter((t) => !restrictions.includes(t) && !banes.includes(t))
    const { total } = build(k.name, k.bp, base)
    const choices: Tag[] = [
      ...banes,
      'Unerring',
      'Undefendable',
      'Unreducable',
      'Weak',
      'Minimal',
      'Unlucky',
      'If Not Wounded',
      'If Target Not Wounded',
    ]
    const allowed = choices.filter(
      (t) => total > tags[t].cost && total - tags[t].cost <= k.bp && !(k.lucky && t === 'Unlucky')
    )
    return allowed.length ? build(k.name, k.bp, [...base, r.pick(allowed)]) : k
  })
}
export function rolledSkills(kit: Loadout) {
  return [
    ...kit.attacks,
    ...(kit.bolster ? [kit.bolster] : []),
    kit.defend,
    ...(kit.oppose ? [kit.oppose] : []),
  ]
}
export function price(kit: Loadout) {
  return rolledSkills(kit).reduce((sum, k) => sum + k.bp, kit.passive?.bp ?? 0)
}
export function validateBuilds(g: Builds) {
  function check(kit: Loadout, minimum: number) {
    if (kit.attacks.length < minimum || !kit.attacks.some((k) => k.range.includes(0)))
      throw Error('No close attack')
    if (minimum > 1 && !kit.attacks.some((k) => k.range.some((d) => d > 0)))
      throw Error('No ranged attack')
    if (kit.oppose && kit !== g.rowan) throw Error('Unsupported Oppose source')
    if (kit.passive) {
      const k = kit.passive
      const expected = passive(k.name, k.bp, k.list[1])
      if (k.bp > 100 || k.list.join() !== expected.list.join() || k.magnitude !== expected.magnitude)
        throw Error('Invalid Passive')
    }
    const skills = rolledSkills(kit)
    if (new Set(skills.map((k) => k.name)).size !== skills.length) throw Error('Duplicate Skill name')
    for (const k of skills) {
      if (!Number.isInteger(k.bp) || k.bp < 10 || k.bp > 100) throw Error('Invalid Basic purchase')
      const verified = build(k.name, k.bp, k.list)
      if (
        verified.reaction !== (k === kit.defend || k === kit.oppose) ||
        verified.list.includes('Oppose') !== (k === kit.oppose) ||
        verified.list.includes('Self') !== (k === kit.bolster) ||
        k.total !== verified.total ||
        k.lucky !== verified.lucky ||
        k.reaction !== verified.reaction ||
        k.damage !== verified.damage ||
        k.range.length !== verified.range.length ||
        k.range.some((d, i) => d !== verified.range[i])
      )
        throw Error('Invalid Skill')
    }
  }
  for (const fighter of [g.rowan, g.frog]) {
    validateUniversal(
      fighter === g.rowan ? 'Flexible Basic' : 'Basic Foe',
      fighter.health,
      fighter.stamina
    )
    check(fighter, 2)
  }
  let spent = price(g.rowan)
  for (const [id, kit] of Object.entries(g.allies)) {
    if (!roster.includes(id as IndependentId)) throw Error('Unknown Independent')
    const mods = kit.list.slice(kit.autonomous ? 2 : 1) as Modifier[]
    const verified = independentBody(kit.bp, kit.autonomous, mods)
    if (
      verified.list.join() !== kit.list.join() ||
      verified.health !== kit.health ||
      verified.summon !== kit.summon ||
      verified.directed !== kit.directed ||
      verified.anchored !== kit.anchored ||
      verified.stationary !== kit.stationary
    )
      throw Error('Invalid Independent')
    check(kit, 1)
    spent += kit.bp + price(kit)
  }
  if (spent !== budget('Flexible Basic').skills || price(g.frog) !== budget('Basic Foe').skills)
    throw Error('Invalid combat BP')
}

export function generate(seed: number, choice: Choice, generator: Generator = generatorVersion): Builds {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || !choices.includes(choice))
    throw Error('Invalid draft')
  // Independent streams keep the opponent identical across previews and leave combat dice untouched.
  const r = stream(seed, Math.imul(choice + 1, 0x9e3779b9))
  const room = budget('Flexible Basic').skills - 2 * attackFloor - defendFloor
  const affordable = Math.floor(room / (bodyBP + attackFloor + defendFloor))
  // Rotate through affordable party sizes so each draft offers a solo option.
  const ids = r.shuffle(roster).slice(0, (choice + 1) % (affordable + 1))
  const { hero: rowan, allies } = fighter(r, budget('Flexible Basic').skills, ids)
  const { hero: frog } = fighter(stream(seed, 0x433ea725), budget('Basic Foe').skills, [])
  if (generator === generatorVersion) {
    const add = stream(seed, 0x85ebca6b ^ choice)
    expand(add, rowan, 'rowan')
    for (const kit of Object.values(allies)) expand(add, kit, 'independent')
    expand(stream(seed, 0xc2b2ae35), frog, 'frog')
    vary(stream(seed, 0x710eb134 ^ choice), rowan)
    vary(stream(seed, 0x2ec74d19), frog)
  } else if (generator !== 'bellwater-1') throw Error('Unknown generator')
  const result = { generator, choice, rowan, frog, allies }
  validateBuilds(result)
  return result
}

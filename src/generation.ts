import { build, defense, ranges, type Tag, type Skill } from './skills.ts'
import { independentBody, roster, type CompanionId, type Modifier } from './independent.ts'
import { elements, forms, motifs } from './bellwater.ts'
import { random } from './random.ts'

export const generatorVersion = 'bellwater-1'
export const choices = [0, 1, 2] as const
export type Choice = (typeof choices)[number]
export type Loadout = { theme: string; attacks: Skill[]; defend: Skill }
type Combatant = Loadout & { health: number; stamina: number }
type Ally = Loadout & ReturnType<typeof independentBody>
export type Builds = {
  choice: Choice
  rowan: Combatant
  frog: Combatant
  allies: Partial<Record<CompanionId, Ally>>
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

function fighter(r: Stream, budget: number, ids: CompanionId[]) {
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

export function price(kit: Loadout) {
  return kit.attacks.reduce((sum, k) => sum + k.bp, kit.defend.bp)
}
export function validateBuilds(g: Builds) {
  function check(kit: Loadout, minimum: number) {
    if (kit.attacks.length < minimum || !kit.attacks.some((k) => k.range.includes(0)))
      throw Error('No close attack')
    if (minimum > 1 && !kit.attacks.some((k) => k.range.some((d) => d > 0)))
      throw Error('No ranged attack')
    const skills = [...kit.attacks, kit.defend]
    if (new Set(skills.map((k) => k.name)).size !== skills.length) throw Error('Duplicate Skill name')
    for (const k of skills) {
      if (!Number.isInteger(k.bp) || k.bp < 10 || k.bp > 100) throw Error('Invalid Basic purchase')
      const verified = build(k.name, k.bp, k.list)
      if (
        verified.reaction !== (k === kit.defend) ||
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
    if (
      !Number.isInteger(fighter.health) ||
      !Number.isInteger(fighter.stamina) ||
      fighter.health + fighter.stamina !== 100 ||
      fighter.health < 20 ||
      fighter.stamina < 20
    )
      throw Error('Invalid Universal BP')
    check(fighter, 2)
  }
  let spent = price(g.rowan)
  for (const [id, kit] of Object.entries(g.allies)) {
    if (!roster.includes(id as CompanionId)) throw Error('Unknown Independent')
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
  if (spent !== 600 || price(g.frog) !== 300) throw Error('Invalid combat BP')
}

export function generate(seed: number, choice: Choice): Builds {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || !choices.includes(choice))
    throw Error('Invalid draft')
  // Independent streams keep the opponent identical across previews and leave combat dice untouched.
  const r = stream(seed, Math.imul(choice + 1, 0x9e3779b9))
  const room = 600 - 2 * attackFloor - defendFloor
  const affordable = Math.floor(room / (bodyBP + attackFloor + defendFloor))
  // Rotate through affordable party sizes so each draft offers a solo option.
  const ids = r.shuffle(roster).slice(0, (choice + 1) % (affordable + 1))
  const { hero: rowan, allies } = fighter(r, 600, ids)
  const { hero: frog } = fighter(stream(seed, 0x433ea725), 300, [])
  const result = { choice, rowan, frog, allies }
  validateBuilds(result)
  return result
}

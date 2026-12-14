import { generateFlaws, validateFlaws } from './independentFlaws.ts'
import type { Flaw } from './rules/flaws.ts'
import { budget, validateUniversal } from './rules/creation.ts'
import {
  build,
  independentFlaw,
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

export const generatorVersion = 'bellwater-4'
export type Generator = 'bellwater-1' | 'bellwater-2' | 'bellwater-3' | typeof generatorVersion
export const choices = [0, 1, 2] as const
export type Choice = (typeof choices)[number]
export type Loadout = {
  theme: string
  attacks: Skill[]
  defend?: Skill
  utility?: Skill[]
  bolster?: Skill
  oppose?: Skill
  passive?: Passive
}
type Combatant = Loadout & { health: number; stamina: number; defend: Skill }
type Ally = Loadout &
  ReturnType<typeof independentBody> & { flaw?: ReturnType<typeof independentFlaw>; flaws?: Flaw[] }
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
function loadout(r: Stream, attackBP: number[], guardBP: number): Loadout & { defend: Skill } {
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
// Preserve the version 2 draw order if new bindings are added.
const legacyBoons: Tag[] = [
  'Boost Attack',
  'Boost Defend',
  'Boost',
  'Fortune',
  'Hidden',
  'Reduce Bane',
  'Amplify Boon',
  'Amplify Recover',
]
const legacyBanes: Tag[] = [
  'Hinder Attack',
  'Hinder',
  'Blind',
  'Immobile',
  'Misfortune',
  'Amplify Bane',
  'Reduce Boon',
  'Reduce Recover',
]
function vary(r: Stream, kit: Loadout) {
  if (kit.passive && r.draw(2)) {
    const p = kit.passive
    kit.passive = passive(p.name, p.bp, r.pick(legacyBoons.filter((t) => p.bp >= 15 + tags[t].cost)))
  }
  if (kit.bolster && r.draw(2)) {
    const k = kit.bolster
    const effect = r.pick([...legacyBoons, 'Recover', 'Remove Hinder Attack'] as Tag[])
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
      ...legacyBanes,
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
    ...(kit.utility ?? []),
    ...(kit.defend ? [kit.defend] : []),
    ...(kit.oppose ? [kit.oppose] : []),
  ]
}
export function price(kit: Loadout) {
  return rolledSkills(kit).reduce((sum, k) => sum + k.bp, kit.passive?.bp ?? 0)
}
export function validateBuilds(g: Builds) {
  const current = g.generator === generatorVersion || g.generator === 'bellwater-3'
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
    const all = kit.passive ? [...skills, kit.passive] : skills
    if (new Set(all.map((k) => k.name)).size !== all.length) throw Error('Duplicate Skill name')
    for (const k of skills) {
      if (!Number.isInteger(k.bp) || k.bp < 10 || k.bp > 100) throw Error('Invalid Basic purchase')
      const verified = build(k.name, k.bp, k.list)
      if (
        verified.reaction !== (k === kit.defend || k === kit.oppose) ||
        verified.list.includes('Oppose') !== (k === kit.oppose) ||
        verified.list.includes('Self') !== (k === kit.bolster || !!kit.utility?.includes(k)) ||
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
    if (current) {
      if (
        kit.bp !== 100 ||
        price(kit) !== 100 ||
        kit.attacks.length !== 1 ||
        kit.defend ||
        kit.passive ||
        kit.bolster ||
        kit.utility?.length
      )
        throw Error('Invalid Independent funding')
      const k = kit.attacks[0],
        f = kit.flaw
      if (g.generator === generatorVersion) {
        if (
          f ||
          !kit.flaws ||
          k.range.length !== 5 ||
          k.list.some((t) => restrictions.includes(t) || t === 'Unerring')
        )
          throw Error('Invalid Independent Flaw or Skill')
        validateFlaws({ health: kit.health, attack: k, foe: g.frog.attacks }, kit.flaws)
      } else {
        const expected = independentFlaw(k.name)
        if (
          !f ||
          f.points !== expected.points ||
          f.magnitude !== expected.magnitude ||
          f.bane !== expected.bane ||
          f.description !== expected.description ||
          k.total - f.magnitude < 20 ||
          k.range.length !== 5 ||
          k.list.some((t) => restrictions.includes(t) || t === 'Unerring')
        )
          throw Error('Invalid Independent Flaw or unusable Skill')
      }
      spent += kit.bp
    } else spent += kit.bp + price(kit)
  }
  if (current) validateStart(g)
  if (spent !== budget('Flexible Basic').skills || price(g.frog) !== budget('Basic Foe').skills)
    throw Error('Invalid combat BP')
}

export function generate(seed: number, choice: Choice, generator: Generator = generatorVersion): Builds {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || !choices.includes(choice))
    throw Error('Invalid draft')
  // Independent streams keep the opponent identical across previews and leave combat dice untouched.
  const r = stream(seed, Math.imul(choice + 1, 0x9e3779b9))
  if (generator === generatorVersion || generator === 'bellwater-3') {
    const result = startingBuilds(seed, choice, r, generator)
    validateBuilds(result)
    return result
  }
  const room = budget('Flexible Basic').skills - 2 * attackFloor - defendFloor
  const affordable = Math.floor(room / (bodyBP + attackFloor + defendFloor))
  // Rotate through affordable party sizes so each draft offers a solo option.
  const ids = r.shuffle(roster).slice(0, (choice + 1) % (affordable + 1))
  const { hero: rowan, allies } = fighter(r, budget('Flexible Basic').skills, ids)
  const { hero: frog } = fighter(stream(seed, 0x433ea725), budget('Basic Foe').skills, [])
  if (generator === 'bellwater-2') {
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

// The PC pays once for each [Independent]. Its Flaw funds only its own Skill.
// Roll separately for the three flexible purchases, without a roster selection.
const independentOdds = 32
const control: Tag[] = [
  'Hinder Attack',
  'Blind',
  'Immobile',
  'Misfortune Attack',
  'Hinder Defend',
  'Misfortune Defend',
]
function startingBuilds(seed: number, choice: Choice, r: Stream, generator: Generator): Builds {
  function core(r: Stream) {
    const theme = r.pick(motifs),
      words = r.shuffle(forms),
      elementsInUse = r.shuffle(theme.damage)
    const health = 35 + 5 * r.draw(6)
    const name = (i: number) => elements[elementsInUse[i % elementsInUse.length]].root + ' ' + words[i]
    const primary: Tag[] = r.draw(2) ? ['0', '1'] : ['0', '1', '2']
    const effect = r.pick(control)
    const distances: Tag[] = r.draw(2) ? ['2', '3', '4'] : ['1', '2', '3']
    const limit = r.pick<Tag>([
      'Cooldown 1',
      'Cooldown 2',
      '5 Charges',
      '6 Charges',
      'If Target Wounded',
    ])
    const attacks = [
      build(name(0), 100, ['Action', 'Attack', elementsInUse[0], ...primary]),
      build(name(1), 100, ['Action', 'Attack', elementsInUse[1], effect, limit, ...distances]),
    ]
    const guard = r.draw(2) ? defense : [...defense, 'Lucky' as const]
    const kit: Combatant = {
      theme: theme.name,
      health,
      stamina: 100 - health,
      attacks,
      defend: build('Defend', 100, guard),
    }
    return { kit, name, effect, elementsInUse }
  }
  const { kit: rowan, name, effect, elementsInUse } = core(r)
  const { kit: frog } = core(stream(seed, 0xc2b2ae35))
  // Keep the enemy and optional defensive choices on independent random streams.
  const extras = stream(seed, 0x5127970a ^ choice)
  const guard = extras.draw(10)
  if (guard < 3)
    rowan.defend = build('Defend', 100, [
      'Reaction',
      'On Damage',
      'Defend',
      'Reactive',
      'Self Only',
      'If Initial Success',
      ...(guard === 0
        ? ['1 Free' as const]
        : guard === 1
          ? ['Innate' as const]
          : ['Innate' as const, 'Automatic' as const]),
    ])
  const allies: Builds['allies'] = {}
  const ids = r.shuffle(roster)
  const flawStream = stream(seed, 0xf908d1d0 ^ choice)
  const remaining = r.shuffle(control.filter((t) => t !== effect && tags[t].cost <= 10))
  const passiveTag = r.pick<Tag>([
    'Boost Attack',
    'Boost Defend',
    'Boost',
    'Hidden',
    'Fortune',
    'Reduce Bane',
    'Regenerate',
    'Boost Initiative',
  ])
  const utilityPool: Tag[] = ['Move', 'Remove Bane', 'Boost Attack', 'Boost Defend', 'Fortune', 'Hidden']
  if (passiveTag !== 'Regenerate') utilityPool.push('Recover')
  const available = r.shuffle(
    utilityPool.filter((t) => t !== passiveTag && !(passiveTag === 'Boost' && t.startsWith('Boost')))
  )
  for (let i = 0; i < 3; i++) {
    if (r.draw(independentOdds) === 0) {
      const id = ids.pop()!
      const k = build(name(i + 2), 100, [
        'Action',
        'Attack',
        elementsInUse[(i + 2) % elementsInUse.length],
        remaining.pop()!,
        'Any',
      ])
      const stats = body(r)
      const funding =
        generator === 'bellwater-3'
          ? { flaw: independentFlaw(k.name) }
          : { flaws: generateFlaws(flawStream, { health: stats.health, attack: k, foe: frog.attacks }) }
      allies[id] = { ...stats, theme: rowan.theme, attacks: [k], ...funding }
    } else if (i === 0) {
      const scoped: Tag[] = ['Boost Health', 'Boost Stamina', 'Fortune Attack']
      if (!rowan.defend.lucky) scoped.push('Fortune Defend')
      const benefit = extras.draw(4) === 0 ? extras.pick(scoped) : passiveTag
      if (benefit.startsWith('Fortune '))
        available.splice(0, available.length, ...available.filter((t) => t !== 'Fortune'))
      rowan.passive = passive(name(2), 100, benefit)
    } else if (i === 1 && r.draw(2)) {
      rowan.oppose = build(name(3), 100, [
        'Reaction',
        'On Defend',
        'Oppose',
        '1',
        '2',
        ...(r.draw(2) ? ['3' as const] : []),
      ])
    } else {
      const t = available.pop()!
      const k = build(
        name(i + 2),
        100,
        boons.includes(t) ? ['Action', 'Bolster', t, 'Self'] : ['Action', t, 'Self']
      )
      if (!rowan.bolster) rowan.bolster = k
      else rowan.utility = [k]
    }
  }
  return { generator, choice, rowan, frog, allies }
}

// These checks enforce Crawl's starting content policy, separate from MUTTS legality.
function validateStart(g: Builds) {
  const pc = g.rowan,
    others = Object.values(g.allies)
  const all = [...rolledSkills(pc), ...(pc.passive ? [pc.passive] : []), ...others]
  if (
    all.length !== 6 ||
    all.some((k) => k.bp !== 100) ||
    !pc.defend ||
    pc.defend.total < (pc.defend.list.includes('Innate') ? 40 : 60)
  )
    throw Error('Invalid starting purchases or defense')
  const attacks = pc.attacks
  if (
    attacks.length !== 2 ||
    !attacks.some(
      (k) =>
        k.total >= 60 &&
        k.range.includes(0) &&
        k.range.includes(1) &&
        !k.list.some((t) => restrictions.includes(t))
    )
  )
    throw Error('No reliable Damage')
  const effects = new Set<string>()
  for (const k of [...attacks, ...others.flatMap((c) => c.attacks)]) {
    const t = k.list.find((t) => banes.includes(t)) ?? 'Damage'
    if (
      effects.has(t) ||
      k.total < 30 ||
      k.list.some((t) => ['Weak', 'Minimal', 'Unlucky'].includes(t)) ||
      (t !== 'Damage' && !control.includes(t))
    )
      throw Error('Redundant or ineffective attack')
    effects.add(t)
  }
  if (!attacks.some((k) => k.range.some((d) => d >= 3))) throw Error('No distinct ranged choice')
  if (
    pc.oppose &&
    (!g.frog.defend || !attacks.some((k) => k.range.some((d) => pc.oppose!.range.includes(d))))
  )
    throw Error('Unreachable trigger')
  const benefits = new Set<Tag>()
  for (const skill of [
    ...(pc.passive ? [pc.passive] : []),
    ...(pc.bolster ? [pc.bolster] : []),
    ...(pc.utility ?? []),
  ]) {
    const effect = skill.list.find(
      (t) => boons.includes(t) || ['Recover', 'Move', 'Remove Bane'].includes(t)
    )
    if (
      !effect ||
      benefits.has(effect) ||
      (effect === 'Fortune Defend' && pc.defend.lucky) ||
      (effect === 'Fortune' && (benefits.has('Fortune Attack') || benefits.has('Fortune Defend'))) ||
      (effect.startsWith('Boost ') && benefits.has('Boost'))
    )
      throw Error('Redundant or unsupported utility')
    benefits.add(effect)
  }
  if (
    (benefits.has('Regenerate') && benefits.has('Recover')) ||
    (benefits.has('Amplify Recover') && !benefits.has('Recover')) ||
    (benefits.has('Amplify Boon') && !pc.bolster?.list.includes('Bolster'))
  )
    throw Error('Redundant or missing Boon dependency')
  if (
    (benefits.has('Remove Bane') || benefits.has('Reduce Bane')) &&
    !g.frog.attacks.some((k) => k.list.some((t) => banes.includes(t)))
  )
    throw Error('No Bane source')
}

import { generateFlaws, validateFlaws } from './independentFlaws.ts'
import { enemyFlaws } from './rules/enemyFlaws.ts'
import { flawMagnitude, type Flaw } from './rules/flaws.ts'
import { budget, validateUniversal } from './rules/creation.ts'
import {
  build,
  banes,
  boons,
  defense,
  passive,
  restrictions,
  type Passive,
  type Tag,
  type Skill,
} from './skills.ts'
import { independentBody, roster, type IndependentId, type Modifier } from './independent.ts'
import { skillName } from './naming.ts'
import { motifs } from './bellwater.ts'
import { tags } from './catalog.ts'
import { random } from './random.ts'

export const generatorVersion = 'bellwater-5'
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
type Ally = Loadout & ReturnType<typeof independentBody> & { flaws?: Flaw[] }
export type Builds = {
  generator: typeof generatorVersion
  choice: Choice
  rowan: Combatant
  frog: Combatant & { flaws: Flaw[] }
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

const bodyBP = 100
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
  if (g.generator !== generatorVersion) throw Error('Unknown generator')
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
    const k = kit.attacks[0]
    if (
      !kit.flaws ||
      k.range.length !== 5 ||
      k.list.some((t) => restrictions.includes(t) || t === 'Unerring')
    )
      throw Error('Invalid Independent Flaw or Skill')
    validateFlaws({ health: kit.health, attack: k, foe: g.frog.attacks }, kit.flaws)
    spent += kit.bp
  }
  validateStart(g)
  const cap = budget('Basic Foe')
  const f = g.frog.flaws?.[0]
  if (
    g.frog.flaws?.length !== 1 ||
    !f ||
    !f.name.trim() ||
    f.points !== cap.flaws ||
    !['bane.blind', 'flaw-bane.hinder-x', 'flaw-bane.misfortune-x'].includes(f.bane.id) ||
    (f.bane.id === 'bane.blind' ? f.bane.x !== undefined : f.bane.x !== g.frog.attacks[0].name) ||
    !(f.tags.length === 1 || (f.tags.length === 2 && f.tags[0].id === 'flaw.if-wounded')) ||
    f.tags.at(-1)?.id !== 'flaw.n-on-damage' ||
    f.tags.at(-1)?.n !== 1 ||
    f.magnitude !== flawMagnitude(f.points, f.bane, f.tags)
  )
    throw Error('Invalid Enemy Flaw')
  if (spent !== budget('Flexible Basic').skills || price(g.frog) !== cap.skills + cap.flaws)
    throw Error('Invalid combat BP')
}

export function generate(seed: number, choice: Choice): Builds {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || !choices.includes(choice))
    throw Error('Invalid draft')
  // Independent streams keep the opponent identical across previews and leave combat dice untouched.
  const r = stream(seed, Math.imul(choice + 1, 0x9e3779b9))
  const result = startingBuilds(seed, choice, r)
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
function startingBuilds(seed: number, choice: Choice, r: Stream): Builds {
  function core(r: Stream, owner: string) {
    const theme = r.pick(motifs)
    // Bellwater-5 reserved eleven draws for a form shuffle. Preserve the next
    // mechanical draw for existing seeds, independent of all future vocabulary.
    for (let n = 0; n < 11; n++) r.draw(1)
    const elementsInUse = r.shuffle(theme.damage)
    const health = 35 + 5 * r.draw(6)
    const used = new Set<string>()
    const name = (slot: number, list: Tag[]) =>
      skillName(seed, owner + '/' + slot, list, theme.name, used)
    const action = (slot: number, list: Tag[]) => build(name(slot, list), 100, list)
    const benefit = (slot: number, tag: Tag) => passive(name(slot, ['Passive', tag]), 100, tag)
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
      action(0, ['Action', 'Attack', elementsInUse[0], ...primary]),
      action(1, ['Action', 'Attack', elementsInUse[1], effect, limit, ...distances]),
    ]
    const guard = r.draw(2) ? defense : [...defense, 'Lucky' as const]
    const kit: Combatant = {
      theme: theme.name,
      health,
      stamina: 100 - health,
      attacks,
      defend: build('Defend', 100, guard),
    }
    return { kit, action, benefit, effect, elementsInUse }
  }
  const { kit: rowan, action, benefit: passiveSkill, effect, elementsInUse } = core(r, 'rowan/' + choice)
  const { kit: base, benefit: enemyPassive } = core(stream(seed, 0xc2b2ae35), 'frog')
  const first = base.attacks[0]
  const frog: Builds['frog'] = {
    ...base,
    passive: enemyPassive(
      2,
      stream(seed, 0xfe72357a).pick(['Boost Attack', 'Boost Defend', 'Boost Health'] as const)
    ),
    flaws: enemyFlaws((seed ^ 0x8d210f93) >>> 0, budget('Basic Foe').flaws, {
      attack: first.name,
      damage: first.damage,
    }),
  }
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
      const k = action(i + 2, [
        'Action',
        'Attack',
        elementsInUse[(i + 2) % elementsInUse.length],
        remaining.pop()!,
        'Any',
      ])
      const stats = body(r)
      const flaws = generateFlaws(flawStream, { health: stats.health, attack: k, foe: frog.attacks })
      allies[id] = { ...stats, theme: rowan.theme, attacks: [k], flaws }
    } else if (i === 0) {
      const scoped: Tag[] = ['Boost Health', 'Boost Stamina', 'Fortune Attack']
      if (!rowan.defend.lucky) scoped.push('Fortune Defend')
      const benefit = extras.draw(4) === 0 ? extras.pick(scoped) : passiveTag
      if (benefit.startsWith('Fortune '))
        available.splice(0, available.length, ...available.filter((t) => t !== 'Fortune'))
      rowan.passive = passiveSkill(2, benefit)
    } else if (i === 1 && r.draw(2)) {
      rowan.oppose = action(3, [
        'Reaction',
        'On Defend',
        'Oppose',
        '1',
        '2',
        ...(r.draw(2) ? ['3' as const] : []),
      ])
    } else {
      const t = available.pop()!
      const k = action(
        i + 2,
        boons.includes(t) ? ['Action', 'Bolster', t, 'Self'] : ['Action', t, 'Self']
      )
      if (!rowan.bolster) rowan.bolster = k
      else rowan.utility = [k]
    }
  }
  return { generator: generatorVersion, choice, rowan, frog, allies }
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

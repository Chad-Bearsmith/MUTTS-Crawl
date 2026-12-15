// SRD 33 Character Creation, Enemy Rules and Combat Objectives.
// The seed fixes opposition independently of draft choice or artwork.
import { generate, rolledSkills, type Choice } from '../generation.ts'
import { binding } from '../skills.ts'
import { independentTags, independents } from '../independent.ts'
import { generateFlaws } from '../independentFlaws.ts'
import { generateBuild, generateEnemy, type Build, type EnemyPackage } from '../rules/build.ts'
import { compile, stream } from '../rules/construction.ts'
import { lookup } from '../rules/library.ts'
import { funding } from '../rules/packages.ts'
import { budget } from '../rules/creation.ts'
import type { Setup } from '../rules/combat.ts'
import { damageOf, nameKey, skillName } from '../naming.ts'

export const kinds = ['Skirmish', 'Patrol', 'Elite', 'Boss', 'Beacon', 'Watch'] as const
export type Kind = (typeof kinds)[number]
export type Contract = { seed: number; choice: Choice; kind: Kind }
export const zones = [1, 2, 3, 4, 5]
export const roman = ['—', 'I', 'II', 'III', 'IV', 'V']

// Compile Bellwater purchases into the same validated format as the full generator.
// Rebind vulnerability choices to the actual opponents instead of the duel Frog.
function bellwater(seed: number, enemies: Setup['enemies']): Build {
  const { rowan, allies } = generate(seed, 0)
  const universal = ['Health', 'Stamina'].map((name, i) =>
    compile(name, i ? rowan.stamina : rowan.health, [{ id: 'function.universal' }])
  )
  const skills = [...rolledSkills(rowan), ...(rowan.passive ? [rowan.passive] : [])].map((k) =>
    compile(k.name, k.bp, k.list.map(binding))
  )
  const foe = enemies.flatMap((e) =>
    e.build.skills
      .filter((p) => p.labels.includes('Attack') && damageOf(p.labels))
      .map((p) => ({ damage: damageOf(p.labels)!, list: p.labels }))
  )
  // A parameterized Bane such as Hinder Defend is a valid external source
  // for [If X] and [N On X] only when the group actually carries it.
  const banes = enemies.flatMap(({ build }) =>
    build.skills.flatMap((p) =>
      p.labels.filter(
        (_, i) => p.labels.includes('Attack') && lookup(p.bindings[i].id).category === 'Bane'
      )
    )
  )
  const r = stream((seed ^ 0x4c3cbcb1) >>> 0)
  const independent: Build['independent'] = []
  for (const id of Object.keys(allies) as (keyof typeof allies)[]) {
    const k = allies[id]!,
      ownerSkill = independents[id].name
    skills.push(
      compile(
        ownerSkill,
        k.bp,
        k.list.map((t) =>
          t.startsWith('Autonomous ')
            ? { id: 'independent.autonomous-n', n: k.autonomous }
            : { id: independentTags[t as keyof typeof independentTags].id }
        )
      )
    )
    const attack = k.attacks[0]
    const flaws = generateFlaws(r, { attack, health: k.health, foe }).map((f) =>
      compile(f.name, f.points, [{ id: 'flaw.function' }, ...f.tags, f.bane], {
        independent: true,
        context: { skills: [attack.name], banes },
      })
    )
    independent.push({
      ownerSkill,
      skills: [compile(attack.name, attack.bp, attack.list.map(binding), { independent: true })],
      flaws,
    })
  }
  return { seed, universal, skills, independent }
}

function nameAttacks(skills: Build['skills'], seed: number) {
  const used = new Set(skills.map((p) => nameKey(p.name)))
  for (const p of skills) {
    if (p.labels.includes('Attack') && damageOf(p.labels))
      p.name = skillName(seed, p.name, p.labels, 'Storm Ferry', used)
  }
}

export function expedition(
  { seed, kind, choice }: Contract,
  existing?: Build
): Setup & { tiers: EnemyPackage[] } {
  const r = stream(seed)
  if (!kinds.includes(kind) || ![0, 1, 2].includes(choice)) throw Error('Unknown encounter')
  const tiers: EnemyPackage[] =
    kind === 'Skirmish' || (existing && (kind === 'Watch' || kind === 'Beacon'))
      ? ['Basic Foe']
      : kind === 'Boss'
        ? ['Basic Boss']
        : kind === 'Elite'
          ? ['Basic Elite', ...(!existing && r.draw(2) ? ['Basic Foe' as const] : [])]
          : Array.from({ length: 2 + r.draw(2) }, () => 'Basic Foe' as const)
  const enemies = tiers.map((tier, i) => {
    const build = generateEnemy(r.draw(2 ** 32), tier, nameAttacks)
    const { left } = funding(tier, build)
    if (
      left.earned ||
      left.general ||
      left.expertise !== budget(tier).expertise ||
      !build.skills.some((p) => p.labels.includes('Attack') && p.labels.includes('Any'))
    )
      throw Error('Invalid enemy funding or reach')
    return { id: 'enemy' + i, build }
  })
  const player =
    existing ??
    (choice === 0
      ? bellwater(seed, enemies)
      : generateBuild(choice === 1 ? seed : (seed ^ 0xbf1377ad) >>> 0))
  if (!existing) {
    if (choice !== 0) nameAttacks(player.skills, player.seed)
    const { left } = funding('Flexible Basic', player)
    if (
      left.general ||
      player.skills.length !== 6 ||
      player.skills.some((p) => p.points !== 100 || p.fn === 'Flaw')
    )
      throw Error('Invalid starter')
  }
  const objectives: Setup['objectives'] =
    kind === 'Beacon'
      ? [
          {
            kind: 'task',
            name: 'Light the Beacon',
            zone: r.pick([1, 3, 5]),
            points: 2,
            allied: true,
            endsCombat: true,
          },
        ]
      : kind === 'Watch'
        ? [
            {
              kind: 'protect',
              name: 'Guard the Mill',
              zone: 1,
              throughRound: 5,
              allied: true,
              endsCombat: true,
            },
          ]
        : []
  return { seed, tiers, player, enemies, objectives }
}

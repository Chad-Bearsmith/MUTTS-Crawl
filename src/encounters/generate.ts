import { generateDefendedEnemy } from '../rules/archetypes/defenses.ts'
import { generateProgressiveEnemy } from '../rules/archetypes/progression.ts'
import type { LegacyPool } from '../rules/archetypes/variation.ts'
// SRD 33 Character Creation, Enemy Rules.
// The seed fixes ordinary Enemy Builds. Specialists use the context at generation.
import type { Choice } from '../generation.ts'
import { generateBuild, generateEnemy, type Build, type EnemyPackage } from '../rules/build.ts'
import { stream } from '../rules/construction.ts'
import { checkDistinctChoices, hasDamagePlan } from '../rules/buildPolicy.ts'
import { funding } from '../rules/packages.ts'
import { selectRival } from './situations.ts'
import { enemyPlan } from '../rules/enemy.ts'
import { validGroup } from './groups.ts'
import { budget } from '../rules/creation.ts'
import { encounterKind } from './scaling.ts'
import type { Setup } from '../rules/combat.ts'

// The first draw is the solo Enemy's construction seed. Resolve conditional
// purchases once at site creation, before inventory or water levels change.
export function specialist(
  seed: number,
  tier: EnemyPackage,
  player: Build,
  mist?: number,
  original = false
) {
  return selectRival(stream(seed).draw(2 ** 32), tier, player, mist, original)?.build
}

export const kinds = ['Skirmish', 'Patrol', 'Elite', 'Boss'] as const
export type Kind = (typeof kinds)[number]
export type SoloKind = Exclude<Kind, 'Patrol'>
export type Contract = {
  seed: number
  choice: Choice
  kind: Kind
  tier?: EnemyPackage
  group?: EnemyPackage[]
  legacy?: LegacyPool
}
export const zones = [1, 2, 3, 4, 5]
export const roman = ['—', 'I', 'II', 'III', 'IV', 'V']

export function expedition(
  { seed, kind, choice, tier, group, legacy }: Contract,
  existing?: Build,
  specialistBuild?: Build,
  variedFlaws = false,
  partners: boolean | 'varied' | 'adaptive' = 'adaptive',
  progressiveEnemies: boolean | 'defended' = false
): Setup & { tiers: EnemyPackage[] } {
  const r = stream(seed)
  if (!kinds.includes(kind) || ![0, 1, 2].includes(choice)) throw Error('Unknown encounter')
  if (group) {
    if (!existing || !tier || specialistBuild || legacy || kind !== 'Patrol' || !validGroup(tier, group))
      throw Error('Invalid group')
  } else if ((existing && kind === 'Patrol') || (tier && (!existing || encounterKind(tier) !== kind)))
    throw Error('Invalid Journey package')
  const tiers: EnemyPackage[] =
    group ??
    (tier
      ? [tier]
      : kind === 'Skirmish'
        ? ['Basic Foe']
        : kind === 'Boss'
          ? ['Basic Boss']
          : kind === 'Elite'
            ? ['Basic Elite', ...(!existing && r.draw(2) ? ['Basic Foe' as const] : [])]
            : Array.from({ length: 2 + r.draw(2) }, () => 'Basic Foe' as const))
  const makeEnemy = (seed: number, tier: EnemyPackage) => {
    if (!progressiveEnemies || legacy) return generateEnemy(seed, tier, undefined, legacy, variedFlaws)
    if (progressiveEnemies === 'defended') return generateDefendedEnemy(seed, tier, 'full', variedFlaws)
    return generateProgressiveEnemy(seed, tier, undefined, false, variedFlaws)
  }
  const plans = new Set<string>()
  const enemies = tiers.map((tier, i) => {
    let enemySeed = r.draw(2 ** 32)
    if (group) {
      while (plans.has(enemyPlan(enemySeed))) enemySeed = r.draw(2 ** 32)
      plans.add(enemyPlan(enemySeed))
    }
    const build = specialistBuild ?? makeEnemy(enemySeed, tier)
    checkDistinctChoices(build)
    const { left } = funding(tier, build)
    if (
      left.earned ||
      left.general ||
      left.expertise !== budget(tier).expertise ||
      !hasDamagePlan(build, 'enemy')
    )
      throw Error('Invalid enemy funding or Damage plan')
    return { id: 'enemy' + i, build }
  })
  const player = existing ?? generateBuild(seed, choice, legacy, partners)
  return { seed, tiers, player, enemies, ...(variedFlaws ? { variedFlaws: true } : {}) }
}

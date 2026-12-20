// SRD 33 Character Creation, Enemy Rules.
// The seed fixes ordinary Enemy Builds. Specialists use the context at generation.
import type { Choice } from '../generation.ts'
import { generateBuild, generateEnemy, type Build, type EnemyPackage } from '../rules/build.ts'
import { stream } from '../rules/construction.ts'
import { checkDistinctChoices, hasDamagePlan } from '../rules/buildPolicy.ts'
import { funding } from '../rules/packages.ts'
import { selectRival } from './situations.ts'
import { budget } from '../rules/creation.ts'
import { encounterKind } from './scaling.ts'
import type { Setup } from '../rules/combat.ts'

// The first draw is the solo Enemy's construction seed. Resolve conditional
// purchases once at site creation, before inventory or water levels change.
export function specialist(seed: number, tier: EnemyPackage, player: Build, mist?: number) {
  return selectRival(stream(seed).draw(2 ** 32), tier, player, mist)?.build
}

export const kinds = ['Skirmish', 'Patrol', 'Elite', 'Boss'] as const
export type Kind = (typeof kinds)[number]
export type SoloKind = Exclude<Kind, 'Patrol'>
export type Contract = { seed: number; choice: Choice; kind: Kind; tier?: EnemyPackage; legacy?: true }
export const zones = [1, 2, 3, 4, 5]
export const roman = ['—', 'I', 'II', 'III', 'IV', 'V']

export function expedition(
  { seed, kind, choice, tier, legacy }: Contract,
  existing?: Build,
  specialistBuild?: Build
): Setup & { tiers: EnemyPackage[] } {
  const r = stream(seed)
  if (!kinds.includes(kind) || ![0, 1, 2].includes(choice)) throw Error('Unknown encounter')
  if (existing && kind === 'Patrol') throw Error('A Journey faces one Enemy at a time')
  if (tier && (!existing || encounterKind(tier) !== kind)) throw Error('Invalid Journey package')
  const tiers: EnemyPackage[] = tier
    ? [tier]
    : kind === 'Skirmish'
      ? ['Basic Foe']
      : kind === 'Boss'
        ? ['Basic Boss']
        : kind === 'Elite'
          ? ['Basic Elite', ...(!existing && r.draw(2) ? ['Basic Foe' as const] : [])]
          : Array.from({ length: 2 + r.draw(2) }, () => 'Basic Foe' as const)
  const enemies = tiers.map((tier, i) => {
    const enemySeed = r.draw(2 ** 32)
    const build = specialistBuild ?? generateEnemy(enemySeed, tier, undefined, legacy)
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
  const player = existing ?? generateBuild(seed, choice, legacy)
  return { seed, tiers, player, enemies }
}

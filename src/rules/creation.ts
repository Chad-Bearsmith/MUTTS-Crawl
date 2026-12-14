// SRD 33 Character Creation and Enemy Rules, supplemented by the
// designer-approved R01 budgets in AGENTS.md. Never extrapolate other tiers.
const powers = ['Basic', 'Heroic', 'Legendary'] as const
const forms = ['Foe', 'Elite', 'Boss'] as const
export type CharacterPackage = `${'Flexible' | 'Well-Rounded'} ${(typeof powers)[number]}`
export type EnemyPackage = `${(typeof powers)[number] | 'Mythic'} ${(typeof forms)[number]}`
export type Package = CharacterPackage | EnemyPackage
const universal = (limit: number) => ({
  universal: limit,
  minimum: limit / 5,
  maximum: (limit * 4) / 5,
  limit,
})
function character(level: number, rounded: boolean) {
  const limit = 100 + 50 * level
  const expertise = rounded ? 2 * limit : 0,
    defend = rounded ? limit : 0
  return {
    ...universal(limit),
    expertise,
    defend,
    skills: (6 + 2 * level) * limit - expertise - defend,
    flaws: (2 + 2 * level) * limit,
    wealth: limit,
  }
}
function enemy(rank: number) {
  const limit = 100 + 25 * rank
  return {
    ...universal(limit),
    expertise: limit,
    defend: 0,
    skills: (3 + rank) * limit,
    flaws: (1 + rank) * limit,
  }
}
const characters = new Map<CharacterPackage, ReturnType<typeof character>>()
const enemies = new Map<EnemyPackage, ReturnType<typeof enemy>>()
for (const [level, power] of [...powers, 'Mythic' as const].entries()) {
  if (power !== 'Mythic') {
    characters.set(`Flexible ${power}`, character(level, false))
    characters.set(`Well-Rounded ${power}`, character(level, true))
  }
  for (const [offset, form] of forms.entries())
    enemies.set(`${power} ${form}`, enemy(level * 2 + offset))
}
export const characterPackages = Object.freeze([...characters.keys()])
export const enemyPackages = Object.freeze([...enemies.keys()])
export function budget(name: CharacterPackage): ReturnType<typeof character>
export function budget(name: string): ReturnType<typeof enemy>
export function budget(name: string) {
  const b = characters.get(name as CharacterPackage) ?? enemies.get(name as EnemyPackage)
  if (!b) throw Error('Unknown package ' + name)
  return { ...b }
}
export function validateUniversal(name: string, health: number, stamina: number) {
  const b = budget(name)
  if (
    health + stamina !== b.universal ||
    [health, stamina].some((n) => !Number.isSafeInteger(n) || n < b.minimum || n > b.maximum)
  )
    throw Error('Invalid Universal BP')
}
// Purchases here already have validated Tags. Keep dedicated BP out of other pools.
export function remaining(
  name: string,
  purchases: { pool: 'skills' | 'expertise' | 'defend'; bp: number; labels: string[] }[],
  flawPoints = 0
) {
  const b = budget(name)
  if (!Number.isSafeInteger(flawPoints) || flawPoints < 0) throw Error('Invalid Flaw Points')
  const left = {
    skills: b.skills + Math.min(flawPoints, b.flaws),
    expertise: Number(b.expertise),
    defend: Number(b.defend),
  }
  for (const { pool, bp, labels } of purchases) {
    if (
      !Number.isSafeInteger(bp) ||
      bp < 10 ||
      bp > b.limit ||
      labels.includes('Universal') ||
      (pool === 'expertise' && !labels.includes('Expertise')) ||
      (pool === 'defend' && !labels.includes('Defend'))
    )
      throw Error('Invalid purchase')
    left[pool] -= bp
    if (left[pool] < 0) throw Error('Budget exceeded')
  }
  return left
}

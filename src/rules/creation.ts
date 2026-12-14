// SRD 33 Character Creation and Enemy Rules. R01 leaves the XXX entries unpriced.
const basic = {
  'Flexible Basic': {
    universal: 100,
    minimum: 20,
    maximum: 80,
    expertise: 0,
    defend: 0,
    skills: 600,
    limit: 100,
    flaws: 200,
    wealth: 100,
  },
  'Well-Rounded Basic': {
    universal: 100,
    minimum: 20,
    maximum: 80,
    expertise: 200,
    defend: 100,
    skills: 300,
    limit: 100,
    flaws: 200,
    wealth: 100,
  },
  'Basic Foe': {
    universal: 100,
    minimum: 20,
    maximum: 80,
    expertise: 100,
    defend: 0,
    skills: 300,
    limit: 100,
    flaws: 100,
  },
  'Basic Elite': {
    universal: 125,
    minimum: 25,
    maximum: 100,
    expertise: 125,
    defend: 0,
    skills: 500,
    limit: 125,
    flaws: 250,
  },
  'Basic Boss': {
    universal: 150,
    minimum: 30,
    maximum: 120,
    expertise: 150,
    defend: 0,
    skills: 750,
    limit: 150,
    flaws: 450,
  },
} as const
export function budget<T extends keyof typeof basic>(name: T): (typeof basic)[T]
export function budget(name: string): (typeof basic)[keyof typeof basic]
export function budget(name: string) {
  if (!Object.hasOwn(basic, name)) throw Error('No published budget for ' + name)
  return basic[name as keyof typeof basic]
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

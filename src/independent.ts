import { build, skills } from './skills.ts'

// Published Core definitions, SRD edition 33. See SOURCES.md.
export const independentTags = {
  Independent: {
    id: 'function.independent',
    cost: 50,
    text: 'This Skill acts as if it was an independent entity. [Independent] Skills can only have Independent Tags.',
  },
  'Autonomous N': {
    id: 'independent.autonomous-n',
    cost: '(N×50)',
    text: "An [Independent] Skill with this Tag gains N Action Point(s) at the beginning of your turn, which it can spend as usual. It loses all unspent Action Points at the beginning of your next turn. If it recovers from Defeat or is deployed during your turn, it gains N Action Point(s) if it hasn't already gained them during that turn. This allows the [Independent] Skill to act even while you’re Defeated.",
  },
  Summon: {
    id: 'independent.summon',
    cost: 25,
    text: 'An [Independent] Skill with this Tag can be deployed or removed from combat during your turn as a free action. You must declare whether this [Independent] Skill is deployed with you whenever you deploy into a Combat Zone. An [Independent] Skill with this Tag can’t act or be targeted while it is removed from combat. While removed from combat, all effects on the [Independent] Skill are temporarily suspended. This Skill doesn’t create a trigger event when you deploy it or remove it from combat.',
  },
  Anchored: {
    id: 'independent.anchored',
    cost: -10,
    text: "An [Independent] Skill with this Tag can’t move or be moved. It's always considered to be in the same Combat Zone as you. Incompatible with [Detached] and [Stationary].",
  },
  'Self-Directed': {
    id: 'independent.self-directed',
    cost: -25,
    text: 'An [Independent] [Autonomous N] Skill with this Tag can’t spend your Action Points to act, it can only spend its own Action Points from [Autonomous N].',
  },
  Stationary: {
    id: 'independent.stationary',
    cost: -10,
    text: 'An [Independent] Skill with this Tag can’t move or be moved. Incompatible with [Anchored].',
  },
} as const
export type Modifier = Exclude<keyof typeof independentTags, 'Independent' | 'Autonomous N'>
type Kit = { attack: 'strike' | 'fire'; name: string }
export function independentBody(bp: number, autonomous: number, modifiers: Modifier[]) {
  if (
    !Number.isSafeInteger(bp) ||
    bp < 10 ||
    bp > 100 ||
    !Number.isSafeInteger(autonomous) ||
    autonomous < 0
  )
    throw Error('Invalid Basic Skill budget or Autonomous count')
  if (
    modifiers.some((t) => !['Summon', 'Self-Directed', 'Stationary', 'Anchored'].includes(t)) ||
    new Set(modifiers).size !== modifiers.length
  )
    throw Error('Unsupported Independent Tag')
  const anchored = modifiers.includes('Anchored'),
    stationary = modifiers.includes('Stationary')
  const directed = modifiers.includes('Self-Directed')
  if ((anchored && stationary) || (directed && !autonomous)) throw Error('Incompatible Independent Tags')
  const cost =
    independentTags.Independent.cost +
    50 * autonomous +
    modifiers.reduce((sum, t) => sum + independentTags[t].cost, 0)
  const health = bp - cost
  if (health < 1 || cost < 0) throw Error('Invalid Independent Skill Total')
  const list = ['Independent', ...(autonomous ? ['Autonomous ' + autonomous] : []), ...modifiers]
  return {
    bp,
    health,
    list,
    autonomous,
    anchored,
    stationary,
    directed,
    summon: modifiers.includes('Summon'),
  }
}
export function independent(bp: number, autonomous: number, modifiers: Modifier[], kit: Kit) {
  if (kit.attack !== 'strike' && kit.attack !== 'fire') throw Error('Unsupported Independent Skill')
  const body = independentBody(bp, autonomous, modifiers)
  const attack = build(kit.name, 100, skills[kit.attack].list)
  const defend = build('Defend', 100, skills.defend.list)
  // Flexible Basic. The parent and each subordinate Skill are purchased separately.
  const spent = bp + attack.bp + defend.bp
  return {
    ...body,
    attackId: kit.attack,
    attack,
    defend,
    spent,
  }
}

export const companions = {
  pip: {
    name: 'Pip',
    kind: 'Bellcat',
    art: 'pip',
    description: 'Moves separately for 1 AP per zone. Uses Rowan’s AP.',
    ...independent(100, 0, [], { attack: 'strike', name: 'Bell Bash' }),
  },
  cog: {
    name: 'Cog',
    kind: 'Clockwork owl',
    art: 'cog',
    description: 'Follows Rowan. Spend its own AP or Rowan’s.',
    ...independent(100, 1, ['Anchored'], { attack: 'fire', name: 'Kiln Spark' }),
  },
  glim: {
    name: 'Glim',
    kind: 'Summoned light',
    art: 'glim',
    description: 'Appears with Rowan. Stays put and spends only its own AP.',
    ...independent(100, 1, ['Summon', 'Self-Directed', 'Stationary'], {
      attack: 'fire',
      name: 'Starflare',
    }),
  },
} as const
export type CompanionId = keyof typeof companions
export const roster = Object.keys(companions) as CompanionId[]
export type Lineup = CompanionId | 'solo'

// Designer-approved sandbox allowance. The 100 Universal BP stay separate.
export function sandboxBudget(ids: readonly CompanionId[]) {
  const limit = Math.max(600, 300 + 300 * ids.length)
  const rowan = Object.values(skills).reduce((total, k) => total + k.bp, 0)
  if (new Set(ids).size !== ids.length) throw Error('Duplicate sandbox companion')
  const spent = ids.reduce((sum, id) => sum + companions[id].spent, rowan)
  if (spent > limit) throw Error('Over the sandbox budget')
  return { limit, spent }
}

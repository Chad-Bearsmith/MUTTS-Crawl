// SRD 33 Character Creation and Independent Skills. The workshop accepts
// arbitrary ordered purchases. The default recipe uses the Crawl PC budget.
import { enemyFlaws } from './enemyFlaws.ts'
import { compile, generateSkill, stream, type Purchase, type Request } from './construction.ts'
import { lookup, tags, type Binding } from './library.ts'
import {
  budget,
  remaining,
  validateUniversal,
  enemyPackages,
  type EnemyPackage,
  type CharacterPackage,
} from './creation.ts'
import { concrete, labelOf, type Context } from './bindings.ts'

export function extend(ctx: Context, p: Purchase): Context {
  const next = { ...ctx }
  function append(key: keyof Context, value: string) {
    next[key] = [...new Set([...(next[key] ?? []), value])]
  }
  if (p.purpose !== 'Flaw') append('skills', p.name)
  if (p.fn === 'Independent') append('independents', p.name)
  if (p.labels.includes('Summon')) append('summons', p.name)
  if (p.labels.includes('Transferable')) append('transferable', p.name)
  for (const b of p.bindings) {
    const c = lookup(b.id).category
    if (c === 'Bane' || c === 'Boon') {
      const key = c === 'Bane' ? 'banes' : 'boons'
      // A Z condition is paid for by its name, never by its Tag label.
      let effect = b
      while (typeof effect.x === 'object' && /\.(delayed-n-x|cumulative-x)$/.test(effect.id))
        effect = effect.x
      append(key, effect.z ?? labelOf(effect))
      if (effect.z) append(c === 'Bane' ? 'customBanes' : 'customBoons', effect.z)
    }
  }
  return next
}
// Trigger references such as [On Use N Glow] describe another event.
// Only actual costs, including the nested activation and deployment costs,
// require a source on the paying entity.
export function boonCosts(p: Purchase) {
  return p.bindings.map(concrete).flatMap((b) => {
    const cost = b.id === 'restriction.x-activation' || b.id === 'independent.x-summon' ? b.x : b
    return typeof cost === 'object' && cost.id === 'restriction.use-n-x' ? [String(cost.x)] : []
  })
}
export function generateLoadout(seed: number, requests: Request[], context: Context = {}) {
  const r = stream(seed)
  let ctx = context
  const purchases: Purchase[] = []
  for (const request of requests) {
    const scope = { ...ctx, ...request.context }
    const sources = scope.boons ?? []
    const p = generateSkill(r.draw(2 ** 32), { ...request, context: { ...scope, boons: sources } })
    if (boonCosts(p).some((name) => !sources.includes(name))) throw Error('Missing Boon source')
    if (purchases.some((other) => other.name === p.name)) {
      if (request.name || p.fn === 'Universal') throw Error('Duplicate purchase name ' + p.name)
      const base = p.name
      for (let n = 2; purchases.some((other) => other.name === p.name); n++) p.name = base + ' ' + n
    }
    purchases.push(p)
    ctx = extend(ctx, p)
  }
  return purchases
}
const damage = tags.filter((t) => t.category === 'Damage').map((t) => t.id)
type Tag = Binding | string
const damageAction = (element: string): Tag[] => [
  'function.action',
  'effect.attack',
  element,
  'range.any',
]
export function generateBuild(seed: number) {
  const r = stream(seed),
    next = () => r.draw(2 ** 32)
  const health = 35 + r.draw(31),
    stamina = 100 - health
  validateUniversal('Flexible Basic', health, stamina)
  const universal = [
    ['Health', health],
    ['Stamina', stamina],
  ].map(([name, points]) =>
    generateSkill(next(), {
      name: String(name),
      points: Number(points),
      required: ['function.universal'],
    })
  )
  const skills: Purchase[] = []
  const independent: { ownerSkill: string; skills: Purchase[]; flaws: Purchase[] }[] = []
  let ctx: Context = { skills: ['Health', 'Stamina'] }
  function buy(name: string, required: Tag[]) {
    const p = generateSkill(next(), { points: 100, name, required, context: ctx, purpose: 'Skill' })
    skills.push(p)
    ctx = extend(ctx, p)
    return p
  }
  const element = r.pick(damage)
  buy('Starfall', damageAction(element))
  buy('Reed Guard', [
    'function.reaction',
    'opposition.defend',
    'trigger.on-attack',
    'range.self-only',
    'restriction.reactive',
    r.pick(['unique.innate', 'unique.lucky', { id: 'unique.n-free', n: 1 }, 'unique.unerring']),
  ])
  const companion = r.draw(32) === 0
  if (companion) {
    const body = buy('Bell Wisp', [
      'function.independent',
      ...r.pick<Tag[]>([
        ['independent.summon'],
        ['independent.reset'],
        ['independent.detached'],
        ['independent.self-directed', { id: 'independent.autonomous-n', n: 1 }],
      ]),
    ])
    const attack = generateSkill(next(), {
      name: 'Tin Chorus',
      independent: true,
      points: 100,
      required: damageAction(r.pick(damage)),
    })
    const bane = r.pick<Tag>([
      'bane.blind',
      { id: 'flaw-bane.hinder-x', x: attack.name },
      { id: 'flaw-bane.misfortune-x', x: attack.name },
      'bane.recurring-x',
    ])
    const flaw = generateSkill(next(), {
      name: 'Dented Bell',
      points: 100,
      purpose: 'Flaw',
      independent: true,
      context: { skills: [attack.name] },
      required: [bane, r.pick(['flaw.if-wounded', { id: 'flaw.over-n-10-wounded', n: 2 }])],
    })
    independent.push({ ownerSkill: body.name, skills: [attack], flaws: [flaw] })
  }
  const status = r.pick<Tag>([
    'bane.blind',
    'bane.immobile',
    'bane.recurring-x',
    { id: 'bane.hinder-x-function', x: 'Action' },
    { id: 'bane.misfortune-x-function', x: 'Action' },
    { id: 'bane.amplify-x', x: lookup(element).label },
  ])
  const other = r.pick(damage.filter((id) => id !== element))
  const binding = typeof status === 'string' ? { id: status } : status
  const variant = r.pick<Tag>([
    binding,
    { id: 'bane.delayed-n-x', n: 1 + r.draw(2), x: binding },
    { id: 'bane.cumulative-x', x: binding },
  ])
  buy('Briar Echo', [
    'function.action',
    'effect.attack',
    variant,
    other,
    'range.same-zone',
    'range.distance-1',
    r.pick(['restriction.cooldown-1', 'restriction.cooldown-2', 'restriction.if-wounded']),
    ...(r.draw(3) === 0 ? ['unique.delay'] : []),
  ])
  // A named Boon has no inherent effect. Always generate its consumer in the
  // same build, and provide enough Magnitude on a renewable source.
  const resource = r.draw(3) === 0 ? r.pick(['Glow', 'Moon Dust', 'Cinder', 'Star Salt']) : undefined
  const boon = r.pick<Tag>([
    'boon.regenerate',
    'boon.hidden',
    'boon.boost-initiative',
    'boon.fortune',
    { id: 'boon.boost-x-universal-or-category', x: 'Attack' },
    { id: 'boon.boost-x-damage-bane-boon', x: lookup(element).label },
  ])
  if (resource)
    buy('Glowseed', [
      'function.action',
      'effect.bolster',
      { id: 'boon.z-boon', z: resource },
      'range.self',
      'unique.lucky',
    ])
  else buy('Halo', ['function.passive', boon, ...(companion ? ['unique.shared'] : [])])
  const gates: Tag[] = resource ? [{ id: 'restriction.use-n-x', x: resource, n: 1 + r.draw(3) }] : []
  buy('Spring Tide', [
    'function.action',
    'effect.recover',
    'range.self',
    ...gates,
    ...r.pick<Tag[]>([
      ['unique.lucky'],
      ['unique.unerring'],
      ['unique.ignore', 'restriction.cooldown-1'],
    ]),
  ])
  // The Reaction refers to the family, so changing the generated cost
  // never leaves a stale N in the trigger.
  if (!companion && resource && r.draw(2)) {
    buy('Cloud Step', [
      'function.reaction',
      { id: 'trigger.on-x', x: { id: 'restriction.use-n-x', x: resource } },
      'effect.move',
      'range.self-only',
      'unique.innate',
    ])
  } else if (!companion)
    buy('Cloud Step', [
      'function.action',
      'effect.move',
      'range.self',
      r.pick(['unique.lucky', 'unique.deployment', 'unique.unerring']),
    ])
  const left = remaining(
    'Flexible Basic',
    skills.map((p) => ({ pool: 'skills', bp: p.points, labels: p.labels }))
  )
  if (left.skills || skills.length !== 6 || skills.some((p) => p.points !== 100))
    throw Error('Invalid PC budget')
  return { seed, universal, skills, independent }
}

// SRD 33 Enemy Rules. Appearance and the number of creatures depicted in
// a mob are deliberately absent. The dedicated Expertise pool stays unspent.
export { enemyPackages, type EnemyPackage }
export type Build = ReturnType<typeof generateBuild> & { characterPackage?: CharacterPackage }
export function generateEnemy(
  seed: number,
  tier: EnemyPackage = 'Basic Foe',
  nameSkills?: (skills: Purchase[], seed: number) => void
): Build {
  if (!enemyPackages.includes(tier)) throw Error('Unknown Enemy package')
  const r = stream(seed),
    b = budget(tier)
  const health = b.minimum + r.draw(b.maximum - b.minimum + 1)
  const stamina = b.universal - health
  validateUniversal(tier, health, stamina)
  const universal = generateLoadout(r.draw(2 ** 32), [
    { name: 'Health', points: health, required: ['function.universal'] },
    { name: 'Stamina', points: stamina, required: ['function.universal'] },
  ])
  const { required, element } = combatPurchases(r, (b.skills + b.flaws) / b.limit)
  const skills = generateLoadout(
    r.draw(2 ** 32),
    required.map((p) => ({ ...p, points: b.limit }))
  )
  // Name attacks before generating Flaws which can refer to the first one.
  nameSkills?.(skills, seed)
  const flaws = enemyFlaws(r.draw(2 ** 32), b.flaws, {
    attack: skills[0].name,
    damage: lookup(element).label,
  }).map((f) =>
    compile(f.name, f.points, [{ id: 'flaw.function' }, ...f.tags, f.bane], {
      purpose: 'Flaw',
      context: { skills: skills.map((p) => p.name) },
    })
  )
  const fp = flaws.reduce((n, p) => n + p.points, 0)
  const left = remaining(
    tier,
    skills.map((p) => ({ pool: 'skills', bp: p.points, labels: p.labels })),
    fp
  )
  if (fp !== b.flaws || left.skills || left.expertise !== b.expertise)
    throw Error('Invalid Enemy budget')
  return { seed, skills: [...skills, ...flaws], universal, independent: [] }
}

// The same legal purchases are available to both sides. The package
// determines the number and price of purchases, never a class.
function combatPurchases(r: ReturnType<typeof stream>, count: number) {
  const element = r.pick(damage)
  const second = r.pick(damage.filter((id) => id !== element))
  const required: Request[] = [
    { name: 'Flash', required: damageAction(element) },
    {
      name: 'Shell',
      required: [
        'function.reaction',
        'trigger.on-attack',
        'opposition.defend',
        'range.self-only',
        'restriction.reactive',
        r.pick(['unique.lucky', { id: 'unique.n-free', n: 1 }]),
      ],
    },
    {
      name: 'Undertow',
      required: [
        'function.action',
        'effect.attack',
        second,
        'range.same-zone',
        'range.distance-1',
        r.pick(['bane.blind', 'bane.recurring-x', { id: 'bane.amplify-x', x: lookup(element).label }]),
        'restriction.cooldown-1',
      ],
    },
    {
      name: 'Crest',
      required: [
        'function.passive',
        r.pick([
          'boon.boost-initiative',
          { id: 'boon.boost-x-damage-bane-boon', x: lookup(element).label },
          { id: 'boon.boost-x-universal-or-category', x: 'Health' },
        ]),
      ],
    },
  ]
  const passive = (name: string, tag: Tag): Request => ({ name, required: ['function.passive', tag] })
  const act = (name: string, ...effects: Tag[]): Request => ({
    name,
    required: ['function.action', ...effects, 'range.self'],
  })
  const reaction = (name: string, trigger: Tag, ...effects: Tag[]): Request => ({
    name,
    required: ['function.reaction', trigger, ...effects, 'range.self-only'],
  })
  // Choose without replacement. Every added attack has a distinct effect
  // or timing window. No appearance or tier selects a predetermined build.
  const pool: Request[] = [
    act('Reform', 'effect.recover', 'restriction.if-wounded', 'restriction.cooldown-2'),
    act('Surge', 'effect.move', 'unique.deployment', 'unique.lucky'),
    act('Clearwater', 'effect.remove-bane', 'unique.multiremoval', 'unique.unerring'),
    passive('Veil', 'boon.hidden'),
    passive('Second Wind', { id: 'boon.boost-x-universal-or-category', x: 'Stamina' }),
    passive('Bright Eyes', { id: 'boon.fortune-x-damage-bane-boon', x: lookup(second).label }),
    passive('Hard Shell', 'boon.reduce-bane'),
    passive('Resonance', { id: 'boon.boost-x-damage-bane-boon', x: lookup(second).label }),
    reaction('Quickening', 'trigger.on-stamina', 'effect.support', 'restriction.self-active'),
    reaction(
      'Rebound',
      'trigger.on-damage',
      'effect.recover',
      'restriction.if-success',
      'restriction.if-targeted'
    ),
    reaction(
      'Fade',
      'trigger.on-attack',
      'effect.move',
      'restriction.if-targeted',
      'restriction.if-initial-failure'
    ),
    {
      name: 'Thorns',
      required: [
        'function.reaction',
        'trigger.on-attack',
        'restriction.reactive',
        'restriction.source-only',
        'range.any',
        r.pick(damage),
        'restriction.cooldown-1',
      ],
    },
    {
      name: 'Riptide',
      required: [
        'function.action',
        'effect.attack',
        r.pick(damage),
        { id: 'bane.hinder-x-universal-or-category', x: 'Defend' },
        'effect.move',
        'range.any',
        'restriction.cooldown-2',
      ],
    },
    {
      name: 'Hush',
      required: [
        'function.action',
        'effect.attack',
        r.pick(damage),
        { id: 'bane.misfortune-x-function', x: 'Action' },
        'range.any',
        { id: 'restriction.charges', n: 2 + r.draw(5) },
      ],
    },
    {
      name: 'Nightfall',
      required: [
        'function.action',
        'effect.attack',
        r.pick(damage),
        { id: 'bane.hinder-x-function', x: 'Action' },
        'range.any',
        'restriction.if-wounded',
      ],
    },
    {
      name: 'Siphon',
      required: [
        'function.action',
        'effect.attack',
        r.pick(damage),
        'effect.remove-boon',
        'range.any',
        'restriction.cooldown-1',
      ],
    },
    {
      name: 'Aftershock',
      required: [
        'function.action',
        'effect.attack',
        r.pick(damage),
        { id: 'bane.delayed-n-x', n: 1, x: { id: 'bane.recurring-x', x: lookup(second).label } },
        'range.any',
        'restriction.cooldown-2',
      ],
    },
  ]

  if (count < required.length || count > required.length + pool.length || !Number.isInteger(count))
    throw Error('Invalid purchase count')
  while (required.length < count) required.push(...pool.splice(r.draw(pool.length), 1))
  return { required, element }
}

export function generateCharacter(seed: number, name: CharacterPackage): Build {
  const b = budget(name)
  if (!('wealth' in b)) throw Error('Unknown character package')
  if (name === 'Flexible Basic') return generateBuild(seed)
  const r = stream(seed)
  const health = b.minimum + r.draw(b.maximum - b.minimum + 1)
  const universal = generateLoadout(
    r.draw(2 ** 32),
    ['Health', 'Stamina'].map((name, i) => ({
      name,
      points: i ? b.universal - health : health,
      required: ['function.universal'],
    }))
  )
  const { required } = combatPurchases(r, (b.skills + b.defend) / b.limit)
  const skills = generateLoadout(
    r.draw(2 ** 32),
    required.map((p) => ({ ...p, points: b.limit }))
  )
  return { seed, characterPackage: name, universal, skills, independent: [] }
}

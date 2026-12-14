// SRD 33 Character Creation and Independent Skills. The workshop accepts
// arbitrary ordered purchases. The default recipe uses the Crawl PC budget.
import { generateSkill, stream, type Purchase, type Request } from './construction.ts'
import { lookup, tags, type Binding } from './library.ts'
import { budget, remaining, validateUniversal } from './creation.ts'
import { aliases, concrete, type Context } from './bindings.ts'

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
      for (const name of aliases(b)) append(key, name)
      if (b.z) append(c === 'Bane' ? 'customBanes' : 'customBoons', b.z)
    }
  }
  return next
}
export function generateLoadout(seed: number, requests: Request[], context: Context = {}) {
  const r = stream(seed)
  let ctx = context
  const purchases: Purchase[] = []
  for (const request of requests) {
    const scope = { ...ctx, ...request.context }
    const sources = scope.boons ?? scope.customBoons ?? []
    const p = generateSkill(r.draw(2 ** 32), { ...request, context: { ...scope, boons: sources } })
    for (const b of p.bindings.map(concrete)) {
      if (b.id === 'restriction.use-n-x' && !sources.includes(String(b.x)))
        throw Error('Missing Boon source')
    }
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
export const enemyPackages = ['Basic Foe', 'Basic Elite', 'Basic Boss'] as const
export type EnemyPackage = (typeof enemyPackages)[number]
export type Build = ReturnType<typeof generateBuild>
export function generateEnemy(seed: number, tier: EnemyPackage = 'Basic Foe'): Build {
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
  const element = r.pick(damage)
  const second = r.pick(damage.filter((id) => id !== element))
  const options: Request[] = [
    { name: 'Flash', required: damageAction(element) },
    {
      name: 'Shell',
      required: [
        'function.reaction',
        'trigger.on-attack',
        'opposition.defend',
        'range.self-only',
        'restriction.reactive',
        r.pick(['unique.lucky', 'unique.unerring', { id: 'unique.n-free', n: 1 }]),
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
          'boon.fortune',
          'boon.boost-initiative',
          { id: 'boon.boost-x-damage-bane-boon', x: lookup(element).label },
        ]),
      ],
    },
    {
      name: 'Reform',
      required: [
        'function.action',
        'effect.recover',
        'range.self',
        'restriction.if-wounded',
        'restriction.cooldown-2',
      ],
    },
  ]
  const skills = generateLoadout(
    r.draw(2 ** 32),
    options.slice(0, b.skills / b.limit).map((p) => ({ ...p, points: b.limit }))
  )
  const left = remaining(
    tier,
    skills.map((p) => ({ pool: 'skills', bp: p.points, labels: p.labels }))
  )
  if (left.skills || left.expertise !== b.expertise) throw Error('Invalid Enemy budget')
  return { seed, skills, universal, independent: [] }
}

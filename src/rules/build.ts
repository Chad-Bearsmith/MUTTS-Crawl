// SRD 33 Character Creation and Independent Skills. The workshop accepts
// arbitrary ordered purchases. The default recipe uses the Crawl PC budget.
export { generateEnemy } from './enemy.ts'
import { generateSkill, stream, type Purchase, type Request } from './construction.ts'
import { lookup, tags, type Binding } from './library.ts'
import { generateBuild } from './starters.ts'
import { budget, enemyPackages, type EnemyPackage, type CharacterPackage } from './creation.ts'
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
      append(key, effect.z ?? labelOf(concrete(effect)))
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
export { generateBuild, enemyPackages, type EnemyPackage }
export type Build = {
  seed: number
  universal: Purchase[]
  skills: Purchase[]
  independent: { ownerSkill: string; skills: Purchase[]; flaws: Purchase[] }[]
  characterPackage?: CharacterPackage
}

// Non-starter character packages use this workshop recipe.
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

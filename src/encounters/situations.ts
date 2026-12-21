import { varyKit } from '../rules/archetypes/variation.ts'
// Build Review 07. Each role buys real purchases. The encounter director
// knows the party at generation time. Tactical decisions see the field only.
import { compile, stream } from '../rules/construction.ts'
import { lookup, type Binding } from '../rules/library.ts'
import type { Build, EnemyPackage } from '../rules/build.ts'
import { budget } from '../rules/creation.ts'
import { funding, checkDefaultStarter } from '../rules/packages.ts'
import { checkDistinctChoices, hasDamagePlan } from '../rules/buildPolicy.ts'

export const solo = [
  'Second Bell',
  'Choir of Reeds',
  'Mirror Diver',
  'Salt Physician',
  'Light Eater',
  'Fen Surveyor',
  'Needle Walker',
  'Thirteenth Guest',
  'Fog Spinner',
] as const
export const partners = ['Last Ferryman', 'Net of Stars', 'Bridge Warden', 'Lifeboat Keeper'] as const
export type Starter = (typeof solo)[number] | (typeof partners)[number]
export type Rival =
  | 'Dissonant Cantor'
  | 'Steam Crab'
  | 'Glasswing Examiner'
  | 'Dawn Optician'
  | 'Wax Sentinel'
  | 'Twin Puppeteer'
  | 'Salt Puppeteer'
  | 'Night Heron'
type Tag = string | Binding
const free = { id: 'unique.n-free', n: 1 }
const n = (id: string, n: number) => ({ id, n })
const x = (id: string, x: string | Binding) => ({ id, x })
const activate = (damage: number) => x('restriction.x-activation', n('restriction.draining-n', damage))
const names = [
  'Cold',
  'Electric',
  'Fire',
  'Radiant',
  'Acid',
  'Void',
  'Bludgeoning',
  'Slashing',
  'Piercing',
  'Psychic',
]
const boost = (label: string) => x('boon.boost-x-universal-or-category', label)
const fortune = (label: string) => x('boon.fortune-x-universal-or-category', label)
const amplify = (label: string) => x('bane.amplify-x', label)
const protect = [
  'function.reaction',
  'trigger.on-attack',
  'opposition.defend',
  'restriction.reactive',
  'range.self-only',
  free,
  'restriction.cooldown-1',
]
const follow = [
  'function.reaction',
  'restriction.self-active',
  'restriction.if-success',
  free,
  'range.self-only',
  'restriction.cooldown-1',
]
const reaction = [
  'function.reaction',
  'restriction.reactive',
  'unique.target-self',
  'range.same-zone',
  'restriction.cooldown-1',
]
const counter = [
  'function.reaction',
  'trigger.on-attack',
  'restriction.reactive',
  'restriction.if-targeted',
  'restriction.source-only',
  free,
]
const passive = 'function.passive'
const heal = ['function.action', 'effect.recover', 'range.self', 'restriction.cooldown-2']
const blink = ['effect.bolster', 'boon.hidden']

// The weapon or fiction constrains the draw. A roll changes the expression of
// the Build, while all narrow Attack support follows the chosen Damage Tag.
const elements: Record<Starter | Rival, string[]> = {
  'Second Bell': ['Bludgeoning', 'Psychic', 'Radiant'],
  'Choir of Reeds': ['Piercing', 'Psychic', 'Slashing'],
  'Mirror Diver': ['Radiant', 'Slashing', 'Cold'],
  'Salt Physician': ['Piercing', 'Acid', 'Cold'],
  'Light Eater': ['Void', 'Slashing', 'Acid'],
  'Fen Surveyor': ['Electric', 'Bludgeoning', 'Piercing'],
  'Needle Walker': ['Piercing', 'Cold', 'Electric'],
  'Thirteenth Guest': ['Slashing', 'Void', 'Piercing'],
  'Fog Spinner': ['Slashing', 'Cold', 'Void'],
  'Last Ferryman': ['Bludgeoning', 'Void', 'Cold'],
  'Net of Stars': ['Radiant', 'Fire', 'Electric'],
  'Bridge Warden': ['Piercing', 'Slashing', 'Bludgeoning'],
  'Lifeboat Keeper': ['Piercing', 'Bludgeoning', 'Slashing'],
  'Dissonant Cantor': ['Psychic', 'Void'],
  'Steam Crab': ['Fire', 'Acid'],
  'Glasswing Examiner': ['Radiant', 'Slashing', 'Fire'],
  'Dawn Optician': ['Radiant', 'Fire'],
  'Wax Sentinel': ['Piercing', 'Fire'],
  'Twin Puppeteer': ['Bludgeoning', 'Cold'],
  'Salt Puppeteer': ['Bludgeoning', 'Acid'],
  'Night Heron': ['Piercing', 'Void', 'Cold'],
}
function kit(seed: number, role: Starter | Rival, tier: EnemyPackage | 'Flexible Basic') {
  const r = stream(seed),
    limit = budget(tier).limit
  const health = Math.round((limit * (50 + r.draw(11))) / 100)
  const build: Build = {
    seed,
    universal: ['Health', 'Stamina'].map((name, i) =>
      compile(name, i ? limit - health : health, [{ id: 'function.universal' }])
    ),
    skills: [],
    independent: [],
  }
  const element = r.pick(elements[role]),
    damage = 'damage.' + element.toLowerCase()
  const context = () => ({
    skills: build.skills.map((p) => p.name),
    independents: build.independent.map((i) => i.ownerSkill),
    summons: build.skills.filter((p) => p.labels.includes('Summon')).map((p) => p.name),
  })
  function purchase(name: string, points: number, tags: Tag[], independent = false) {
    return compile(
      name,
      points,
      tags.map((t) => (typeof t === 'string' ? { id: t } : t)),
      { context: context(), independent }
    )
  }
  function buy(name: string, ...tags: Tag[]) {
    build.skills.push(purchase(name, limit, tags))
  }
  function flaw(name: string, points: number, ...tags: Tag[]) {
    build.skills.push(purchase(name, points, ['flaw.function', ...tags]))
  }
  function body(name: string, bindings: Tag[], skill: string, tags: Tag[], last = false) {
    buy(name, 'function.independent', ...bindings)
    const weakness: Tag[] = last
      ? ['flaw.if-not-defeated', 'bane.amplify-bane']
      : [amplify(r.pick(['Bludgeoning', 'Slashing', 'Acid']))]
    build.independent.push({
      ownerSkill: name,
      skills: [purchase(skill, 100, tags, true)],
      flaws: [purchase('Paper Bones', 100, ['flaw.function', ...weakness], true)],
    })
  }
  const range = r.draw(2)
    ? ['range.any']
    : ['range.same-zone', 'range.distance-1', 'range.distance-2', 'range.distance-3']
  const shot = (name: string, ...tags: Tag[]) =>
    buy(name, 'function.action', 'effect.attack', damage, ...range, ...tags)
  function focus(name: string, a: string, b: string) {
    buy(
      name,
      passive,
      x('boon.boost-x-damage-bane-boon', element),
      x('boon.fortune-x-damage-bane-boon', element),
      boost(a),
      fortune(b)
    )
  }
  const guard = () => buy('Catch the Blow', ...protect, ...(r.draw(2) ? ['effect.remove-bane'] : []))
  const recover = () => buy('Catch Your Breath', ...heal, 'effect.remove-bane')
  const support = () =>
    buy(
      'Steady Pulse',
      passive,
      boost(r.pick(['Stamina', 'Health'])),
      boost('Recover'),
      boost('Defend'),
      fortune('Recover')
    )
  return {
    r,
    context,
    build,
    buy,
    flaw,
    body,
    shot,
    focus,
    guard,
    recover,
    support,
    damage,
    element,
    range,
    role,
  }
}

export function starter(role: Starter, seed: number) {
  const { r, build, buy, body, shot, focus, guard, recover, support, damage, element } = kit(
    seed,
    role,
    'Flexible Basic'
  )
  const escort = [
    'restriction.recipient-only',
    'restriction.reactive',
    'restriction.if-not-targeted',
    free,
    'restriction.cooldown-1',
    'range.same-zone',
    'range.distance-1',
  ]
  const defend = ['function.reaction', 'trigger.on-attack', 'opposition.defend', ...escort]
  switch (role) {
    case 'Second Bell':
      shot('Bell Clapper', amplify(element))
      buy(
        'Yield the Floor',
        ...reaction,
        'trigger.on-action',
        'effect.move',
        free,
        n('restriction.charges', 3)
      )
      buy(
        'Fold the Curtain',
        ...reaction,
        'trigger.on-reaction',
        ...blink,
        'restriction.if-not-targeted',
        n('restriction.charges', 3)
      )
      recover()
      focus('Listen for Brass', 'Move', 'Bolster')
      support()
      break
    case 'Choir of Reeds':
      shot('Pipe Dart')
      buy(
        'Carry the Note',
        'function.reaction',
        'trigger.on-stamina',
        'effect.support',
        'restriction.self-active',
        free,
        'range.self-only'
      )
      buy('Change Rows', ...follow, 'trigger.on-support', 'effect.move')
      buy(
        'Falling Reed',
        'function.reaction',
        'restriction.reactive',
        'range.self-only',
        'restriction.cooldown-1',
        'trigger.on-attack',
        'trigger.on-oppose',
        ...blink,
        free,
        n('restriction.charges', 3)
      )
      focus('Circular Breathing', 'Support', 'Support')
      buy('Willow Song', passive, 'boon.regenerate', boost('Move'), boost('Bolster'))
      break
    case 'Mirror Diver':
      shot('Crack the Mirror', 'bane.amplify-remove-boon')
      buy('Silver Cloth', 'function.action', 'effect.remove', 'range.any')
      buy('Step Through', ...follow, 'trigger.on-remove', 'effect.move')
      buy('Half Silver', passive, 'boon.reduce-remove-boon', 'boon.hidden', boost('Move'))
      recover()
      focus('True Reflection', 'Remove', 'Remove')
      break
    case 'Salt Physician':
      shot('Salt Needle')
      buy('Salt Draw', 'function.action', 'effect.remove-bane', 'range.self')
      buy(
        'Fresh Dressing',
        ...follow,
        'trigger.on-remove-bane',
        'effect.recover',
        'restriction.if-wounded'
      )
      buy('White Apron', passive, 'boon.amplify-remove-bane', boost('Recover'), fortune('Recover'))
      buy('Close the Wound', ...heal, 'restriction.if-wounded')
      focus('Distillation', 'Remove Bane', 'Remove Bane')
      break
    case 'Light Eater':
      shot('Score the Glass', x('bane.amplify-remove-x', 'Hidden'))
      buy('Snuff Light', 'function.action', 'effect.remove-boon', 'range.any')
      buy('Steal the Shade', ...follow, 'trigger.on-remove-boon', 'trigger.on-defend', ...blink)
      guard()
      focus('Light Leak', 'Remove Boon', 'Remove Boon')
      buy('Eyes in Shadow', passive, 'boon.regenerate', boost('Bolster'), boost('Defend'))
      break
    case 'Last Ferryman':
      // The owner retains a normal attack, guard and heal. Only the fallen
      // passenger gets a Health roll while combat continues.
      body(
        'Passenger',
        ['independent.detached'],
        'Fare Paid',
        [
          'function.reaction',
          'trigger.on-health',
          'effect.support',
          'unique.innate',
          'restriction.automatic',
          'restriction.self-active',
          'range.self-only',
          'restriction.if-defeated',
        ],
        true
      )
      shot('Oar Stroke')
      buy(
        'Warm Crossing',
        passive,
        'unique.shared',
        'boon.amplify-recover',
        'restriction.if-not-defeated',
        boost('Support')
      )
      buy(
        'Pull From the River',
        'function.action',
        'effect.recover',
        'unique.resuscitate',
        'range.same-zone',
        'range.distance-1',
        'restriction.cooldown-2',
        n('restriction.charges', 3)
      )
      buy('Ferry Toll', ...defend, 'unique.shared-only')
      focus('Pilot Light', 'Recover', 'Recover')
      break
    case 'Fen Surveyor':
      shot('Sounding Rod')
      buy('Oilskin', passive, 'boon.reduce-environmental-bane', boost('Move'), fortune('Move'))
      buy(
        'Ford the Mist',
        'function.action',
        'effect.move',
        'range.self',
        'effect.remove-bane',
        'unique.deployment'
      )
      guard()
      recover()
      focus('Sound Footing', 'Defend', 'Recover')
      break
    case 'Net of Stars':
      body('Tern', ['independent.detached'], 'Windbreak', defend)
      shot('Falling Star')
      buy(
        'Spread the Sky',
        'function.action',
        ...blink,
        n('unique.multitarget-n', 2),
        'range.same-zone',
        'range.distance-1',
        'range.distance-2',
        'restriction.cooldown-2',
        n('restriction.charges', 3)
      )
      buy(
        'Two Wishes',
        'function.action',
        'effect.recover',
        n('unique.n-targets', 2),
        'range.same-zone',
        'range.distance-1',
        'range.distance-2',
        'restriction.cooldown-1'
      )
      focus('Constellation', 'Bolster', 'Recover')
      support()
      break
    case 'Bridge Warden':
      body('Moorhen', ['independent.detached'], 'Spare Feather', [
        'function.reaction',
        'trigger.on-recover',
        'effect.support',
        ...escort,
      ])
      shot('Bridge Hook')
      buy('Take the Weight', ...defend, 'unique.interpose')
      buy(
        'Scatter',
        'function.reaction',
        'trigger.on-attack',
        'effect.move',
        'restriction.reactive',
        free,
        'restriction.cooldown-1',
        'restriction.if-targeted',
        'range.same-zone',
        'range.distance-1',
        'unique.dynamic'
      )
      buy(
        'Bind a Wing',
        'function.action',
        'effect.recover',
        'range.same-zone',
        'range.distance-1',
        'restriction.cooldown-2'
      )
      focus('Load Bearing', 'Defend', 'Recover')
      break
    case 'Lifeboat Keeper':
      body('Otter', ['independent.detached'], 'Keep Afloat', defend)
      shot('Cast the Line')
      buy(
        'Haul Aboard',
        'function.action',
        'effect.recover',
        'unique.resuscitate',
        'range.same-zone',
        'range.distance-1',
        'restriction.cooldown-1',
        'restriction.if-target-defeated',
        'restriction.others',
        n('restriction.charges', 3)
      )
      buy(
        'Patch the Hull',
        'function.action',
        'effect.recover',
        'effect.remove-bane',
        'range.same-zone',
        'range.distance-1',
        'range.distance-2',
        'restriction.if-target-not-defeated',
        'restriction.others'
      )
      focus('Safe Passage', 'Recover', 'Recover')
      buy('Sea Legs', passive, 'boon.regenerate', boost('Defend'))
      break
    case 'Needle Walker':
      buy(
        'Needle Cast',
        'function.action',
        'effect.attack',
        damage,
        ...(r.draw(2)
          ? ['range.same-zone', 'range.distance-1', 'range.distance-2']
          : ['range.distance-1', 'range.distance-2', 'range.distance-3'])
      )
      buy(
        'Pin Step',
        'function.action',
        'effect.move',
        'range.self',
        'effect.remove-bane',
        'restriction.minimal',
        'unique.deployment'
      )
      buy(
        'Stinging Thread',
        passive,
        'unique.activated',
        activate(r.pick([5, 8, 10])),
        fortune('Move'),
        fortune('Recover'),
        boost('Defend')
      )
      guard()
      recover()
      focus('Thread the Eye', 'Move', 'Defend')
      break
    case 'Fog Spinner':
      buy(
        'Cut the Wick',
        'function.action',
        'effect.attack',
        damage,
        'range.same-zone',
        'range.distance-1',
        'range.distance-2',
        'bane.blind'
      )
      buy(
        'Lantern Slip',
        'function.action',
        'effect.move',
        'effect.remove-bane',
        'range.self',
        'unique.deployment'
      )
      buy('Gather Dew', ...follow, 'trigger.on-move', 'effect.recover', 'restriction.if-wounded')
      guard()
      focus('Low Light', 'Recover', 'Move')
      buy('Night Oil', passive, 'boon.regenerate', boost('Health'), boost('Defend'))
      break
    case 'Thirteenth Guest':
      shot('Honest Cut')
      buy(
        'Crooked Draw',
        ...counter,
        'effect.attack',
        damage,
        'range.same-zone',
        'range.distance-1',
        'restriction.unlucky'
      )
      guard()
      recover()
      buy(
        'Clean Edge',
        passive,
        x('boon.boost-x-damage-bane-boon', element),
        fortune('Recover'),
        boost('Recover')
      )
      buy(
        'House Rules',
        passive,
        x('boon.fortune-x-function', 'Action'),
        boost('Defend'),
        boost('Stamina')
      )
      break
  }
  checkDefaultStarter(build)
  return build
}

// Status quo is one opponent. A three-card draw gets at most one Independent.
export function draft(seed: number) {
  const r = stream((seed ^ 0x1dd7be11) >>> 0),
    pool: Starter[] = [...solo]
  if (!r.draw(8)) pool.splice(r.draw(pool.length), 1, r.pick([...partners]))
  return [0, 1, 2].map(() => ({ role: pool.splice(r.draw(pool.length), 1)[0], seed: r.draw(2 ** 32) }))
}

// Counters are optional, limited to parties that can produce the event.
// No combat RNG is used and no future player action is assumed.
export function matchups(player: Build, tier: EnemyPackage, mist?: number) {
  const skills = [...player.skills, ...player.independent.flatMap((p) => p.skills)].filter(
    (p) => p.fn === 'Action' || p.fn === 'Reaction'
  )
  const has = (label: string) => skills.some((p) => p.labels.includes(label))
  const damage = [
    ...new Set(
      skills
        .filter((p) => p.labels.includes('Attack'))
        .flatMap((p) => p.labels.filter((l) => names.includes(l)))
    ),
  ]
  const roles: Rival[] = []
  if (tier === 'Basic Foe') {
    if (mist) roles.push('Steam Crab')
    roles.push('Night Heron')
    if (has('Support')) roles.push('Dissonant Cantor')
  }
  if (tier === 'Basic Elite') {
    if (has('Hidden') && damage.length) roles.push('Glasswing Examiner')
    if (
      skills.some(
        (p) =>
          p.labels.includes('Blind') && p.labels.includes('Attack') && !p.labels.includes('Permanent')
      )
    )
      roles.push('Dawn Optician')
    if (damage.length && (has('Remove Boon') || has('Remove'))) roles.push('Wax Sentinel')
  }
  if (tier === 'Basic Boss' || tier === 'Basic Elite') roles.push('Twin Puppeteer', 'Salt Puppeteer')
  return { roles, damage }
}
export function rival(
  role: Rival,
  seed: number,
  tier: EnemyPackage,
  player: Build,
  mist?: number,
  original = false
) {
  const options = matchups(player, tier, mist)
  if (!options.roles.includes(role)) throw Error('Missing encounter context for ' + role)
  const { r, build, context, buy, flaw, body, shot, focus, guard, recover, damage } = kit(
    seed,
    role,
    tier
  )
  const common = () => focus('True Aim', 'Stamina', 'Defend')
  if (role === 'Twin Puppeteer' || role === 'Salt Puppeteer') {
    body(
      'Gull',
      ['independent.summon', x('independent.x-summon', n('restriction.draining-n', r.pick([5, 8, 10])))],
      'Crosswind',
      [
        'function.reaction',
        'trigger.on-attack',
        'opposition.defend',
        'restriction.reactive',
        'restriction.recipient-only',
        'restriction.if-not-targeted',
        free,
        'restriction.cooldown-1',
        'range.same-zone',
      ]
    )
    body('Seal', ['independent.summon', 'independent.detached'], 'Push Ashore', [
      'function.reaction',
      'trigger.on-recover',
      'effect.support',
      'restriction.reactive',
      'restriction.if-not-targeted',
      'restriction.recipient-only',
      free,
      'restriction.cooldown-1',
      'range.same-zone',
      'range.distance-1',
    ])
    shot('Lead Weight')
    recover()
    focus('Taut Strings', 'Recover', 'Recover')
    buy('Ward the Flock', passive, 'unique.shared', boost('Defend'), boost('Support'), boost('Health'))
    flaw('Tide Rising', 80, n('flaw.n-when-summon', 1), amplify('Cold'))
    flaw('Static Feathers', 55, { id: 'flaw.n-when-summon-x', x: 'Gull', n: 5 }, amplify('Electric'))
    flaw(
      'Salt Thread',
      65,
      role === 'Twin Puppeteer' ? 'flaw.inherited' : 'flaw.inherited-only',
      amplify('Fire')
    )
    flaw('Slow Hands', 50, 'flaw-bane.hinder-initiative')
    if (tier === 'Basic Boss') {
      buy(
        'Call the Tide',
        'function.action',
        'effect.bolster',
        'boon.hidden',
        n('unique.multitarget-n', 2),
        'range.any',
        'restriction.cooldown-2',
        n('restriction.charges', 2)
      )
      buy('Rope Bridge', passive, 'unique.activated', activate(8), boost('Stamina'), fortune('Defend'))
      flaw('Sun Dried', 100, amplify('Radiant'))
      flaw('Loose Knots', 100, 'bane.amplify-bane')
    }
  } else {
    switch (role) {
      case 'Steam Crab':
        buy(
          'Scalding Vent',
          'function.action',
          'effect.attack',
          damage,
          'range.any',
          n('unique.explosive-n', 1),
          'restriction.self-destructive'
        )
        guard()
        common()
        buy('Spring Shell', passive, 'boon.regenerate', fortune('Stamina'))
        flaw('Porous Gills', 45, 'flaw-bane.amplify-environmental-bane')
        flaw('Open Hinge', 55, amplify('Slashing'))
        break
      case 'Night Heron':
        buy(
          'Dusk Needle',
          'function.action',
          'effect.attack',
          damage,
          'range.same-zone',
          'range.distance-1',
          'range.distance-2',
          'bane.blind'
        )
        guard()
        common()
        buy('Blue Hour', passive, 'boon.hidden', boost('Defend'))
        flaw('Hollow Bones', 100, amplify('Bludgeoning'))
        break
      case 'Dissonant Cantor':
        shot('Wrong Note')
        buy(
          'Dissonance',
          'function.reaction',
          'trigger.on-support',
          'opposition.oppose',
          'restriction.source-only',
          'restriction.reactive',
          'range.any',
          free,
          'restriction.cooldown-1'
        )
        guard()
        focus('Perfect Pitch', 'Oppose', 'Oppose')
        flaw('Hollow Reed', 100, amplify('Piercing'))
        break
      case 'Glasswing Examiner': {
        const type = r.pick(options.damage)
        shot(
          'Read the Flame',
          x('bane.hinder-x-damage-bane-boon', type),
          x('bane.misfortune-x-damage-bane-boon', type),
          'bane.reduce-remove-bane'
        )
        buy(
          'Break the Pattern',
          'function.reaction',
          'trigger.on-boon',
          'effect.attack',
          'restriction.reactive',
          'restriction.source-only',
          free,
          'restriction.cooldown-1',
          'range.any',
          'bane.reduce-boon',
          x('bane.reduce-x', 'Hidden')
        )
        guard()
        recover()
        common()
        buy('Prismatic Wings', passive, boost('Recover'), boost('Attack'), fortune('Attack'))
        break
      }
      case 'Dawn Optician':
        shot('Concentrate Light')
        buy(
          'Wash Eyes',
          'function.action',
          'range.self',
          x('effect.remove-specific', 'Blind'),
          'restriction.cooldown-1'
        )
        buy('Find the Path', ...follow, x('trigger.on-remove-x', 'Blind'), ...blink)
        buy(
          'Rose Lens',
          passive,
          x('boon.amplify-remove-x', 'Blind'),
          boost('Bolster'),
          fortune('Bolster')
        )
        guard()
        focus('Daybreak', 'Stamina', 'Defend')
        break
      case 'Wax Sentinel': {
        const ward = x('boon.reduce-x', r.pick(options.damage))
        shot('Wax Spike', 'effect.remove-boon')
        buy('Sealed Wick', passive, ward, 'unique.permanent', boost('Recover'), boost('Defend'))
        buy('Outer Coat', passive, ward, 'unique.stackable', 'restriction.if-wounded')
        guard()
        recover()
        common()
        break
      }
    }
    if (tier === 'Basic Elite') {
      flaw('Sunlit Wings', 125, amplify('Radiant'))
      flaw('Open Joints', 125, 'bane.amplify-bane')
    }
  }
  if (!original) varyKit(seed, build.skills, build.independent, context())
  checkDistinctChoices(build)
  const { left } = funding(tier, build)
  if (
    left.earned ||
    left.general ||
    left.expertise !== budget(tier).expertise ||
    build.skills.filter((p) => p.fn === 'Flaw').reduce((s, p) => s + p.points, 0) !==
      budget(tier).flaws ||
    !hasDamagePlan(build, 'enemy')
  )
    throw Error('Invalid Enemy ' + role)
  return build
}

// Context permits a specialist. The draw can still give an unrelated foe.
// Never re-roll opposition during the battle or consult a future result.
export function selectRival(
  seed: number,
  tier: EnemyPackage,
  player: Build,
  mist?: number,
  original = false
) {
  const { roles } = matchups(player, tier, mist)
  const r = stream((seed ^ 0x7122b33c) >>> 0)
  // Two Puppeteer variants are one family, never two tickets. Keep the
  // ordinary generator in the pool, especially without a matching condition.
  if (!roles.length) return
  const special: Rival[] = roles.filter((v) => v !== 'Night Heron' && !v.endsWith('Puppeteer'))
  const draw = r.draw(4)
  if (draw === 0 || (!special.length && draw !== 1)) return
  const role = draw > 1 ? r.pick(special) : r.pick(roles.filter((v) => !special.includes(v)))
  return { role, build: rival(role, seed, tier, player, mist, original) }
}

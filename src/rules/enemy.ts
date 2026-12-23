import { varyKit, type LegacyPool } from './archetypes/variation.ts'
// SRD 35, Enemy Rules. Every plan begins with four linked purchases. Keep the
// repeatable route open even without any charges, Free uses or conditions.
import { enemyFlaws } from './variedWeaknesses.ts'
import { favorInnate } from './innate.ts'
import { budget, enemyPackages, type EnemyPackage } from './creation.ts'
import type { Build } from './build.ts'
import { compile, stream, type Purchase } from './construction.ts'
import type { Binding } from './library.ts'

import { foeNames, addFoe } from './archetypes/foes.ts'
const classicPlans = [
  'Breakwater',
  'Spindle',
  'Tollkeeper',
  'Leech',
  'Harrier',
  'Ambusher',
  'Kiln',
  'Marksman',
  'Molting',
  'Gambit',
] as const
export const enemyPlans = [...foeNames, ...classicPlans] as const
export function enemyPlan(seed: number, legacy = false) {
  return stream(seed).pick(legacy ? classicPlans : enemyPlans)
}

type Tag = string | Binding
const x = (id: string, x: string) => ({ id, x })
const n = (id: string, n: number) => ({ id, n })
const free = n('unique.n-free', 1)
const boost = (s: string) => x('boon.boost-x-universal-or-category', s)
const fortune = (s: string) => x('boon.fortune-x-universal-or-category', s)
const amplify = (s: string) => x('bane.amplify-x', s)
const close = ['range.same-zone', 'range.distance-1']
const mid = [...close, 'range.distance-2']
const far = [...mid, 'range.distance-3']
const slow = 'flaw-bane.hinder-initiative'
const elements = [
  'Fire',
  'Cold',
  'Electric',
  'Acid',
  'Void',
  'Radiant',
  'Bludgeoning',
  'Piercing',
  'Slashing',
  'Psychic',
]

function purchase(name: string, points: number, tags: Tag[]) {
  return compile(
    name,
    points,
    tags.map((t) => (typeof t === 'string' ? { id: t } : t))
  )
}

export function generateEnemy(
  seed: number,
  tier: EnemyPackage = 'Basic Foe',
  nameSkills?: (skills: Purchase[], seed: number) => void,
  legacy: LegacyPool | false = false,
  variedFlaws = false,
  // New Journeys develop the signature before naming and funding. Older
  // ones keep the exact promotion and variation order used by their saves.
  design?: (plan: (typeof enemyPlans)[number], core: Purchase[], limit: number, seed: number) => void
): Build {
  if (!enemyPackages.includes(tier)) throw Error('Unknown Enemy package')
  const b = budget(tier)
  const rank = b.flaws / b.limit - 1
  const r = stream(seed)
  const plan = r.pick(legacy === true ? classicPlans : enemyPlans)
  const health = Math.round((b.limit * (46 + r.draw(13))) / 100)
  const skills: Purchase[] = []
  function buy(name: string, ...tags: Tag[]) {
    skills.push(purchase(name, b.limit, tags))
  }
  // Choose the name with the element. All follow-ups and specific Boons
  // bind to that very same element, including the Attack on a Reaction.
  function signature(names: Record<string, string>, reach: string[], effect?: (type: string) => Tag) {
    const type = r.pick(Object.keys(names))
    const damage = 'damage.' + type.toLowerCase()
    buy(
      names[type],
      'function.action',
      'effect.attack',
      damage,
      ...reach,
      ...(effect ? [effect(type)] : [])
    )
    function focus(name: string, ...support: Tag[]) {
      buy(name, 'function.passive', x('boon.boost-x-damage-bane-boon', type), ...support)
    }
    return { type, damage, focus, edge: x('boon.fortune-x-damage-bane-boon', type) }
  }
  // Review 14. Lower tiers can roll the repeatable version of their guard.
  // Match equivalent packages by BP limit, including the next rank's Foe.
  const developed = b.limit >= 200
  function guard(name: string, cleanse = false) {
    // Preserve the draw for subsequent purchases and weaknesses at every tier.
    const limit = r.pick([
      'restriction.cooldown-2',
      n('restriction.over-n-10-wounded', 5),
      n('restriction.under-n-10-wounded', 5),
    ])
    const repeat =
      ['Breakwater', 'Spindle', 'Harrier', 'Kiln', 'Molting'].includes(plan) &&
      (developed || favorInnate(seed, b.limit))
    const extra: Tag[] = []
    if (cleanse || (developed && plan === 'Leech')) extra.push('effect.remove-bane')
    if (!developed && !repeat) extra.push(limit)
    else if (plan === 'Harrier' || plan === 'Marksman') extra.push('effect.move')
    else if (plan === 'Molting' || plan === 'Ambusher') extra.push('restriction.if-wounded')
    else if (plan === 'Kiln') extra.push(n('restriction.under-n-10-wounded', 5))
    buy(
      name,
      'function.reaction',
      'trigger.on-attack',
      'opposition.defend',
      'restriction.reactive',
      'range.self-only',
      repeat ? 'unique.innate' : free,
      ...extra
    )
  }
  function rally(name: string) {
    buy(
      name,
      'function.reaction',
      'trigger.on-stamina',
      'effect.support',
      free,
      'restriction.self-active',
      'restriction.if-initial-failure',
      'range.self-only'
    )
  }
  const secondWind = () => (r.draw(2) ? boost('Stamina') : 'boon.boost-initiative')
  const counter = [
    'function.reaction',
    'trigger.on-attack',
    'restriction.reactive',
    'restriction.if-targeted',
    'restriction.source-only',
    'effect.attack',
    free,
  ]
  switch (plan) {
    case 'Breakwater': {
      const a = signature(
        { Bludgeoning: 'Pier Breaker', Cold: 'Ice Shove', Slashing: 'Keel Saw' },
        close,
        amplify
      )
      a.focus('Brace for Impact', boost('Defend'), fortune('Defend'), boost('Support'))
      guard('Catch the Wave', true)
      rally('Second Tide')
      break
    }
    case 'Spindle': {
      const a = signature(
        { Piercing: 'Barbed Thread', Acid: 'Caustic Silk', Electric: 'Live Wire' },
        mid,
        (type) => x('bane.recurring-x', type)
      )
      a.focus('Draw Taut', a.edge, boost('Defend'), boost('Recover'))
      guard('Cross Threads')
      buy(
        'Wind the Bobbin',
        'function.action',
        'effect.recover',
        'range.self',
        'restriction.if-wounded',
        'restriction.cooldown-2'
      )
      break
    }
    case 'Tollkeeper': {
      const a = signature(
        { Slashing: 'Hooked Toll', Bludgeoning: 'Gate Hammer', Piercing: 'Turnpike' },
        mid
      )
      a.focus('Hold the Gate', boost('Defend'), secondWind())
      guard('Bar the Way')
      buy('Collect the Toll', ...counter, a.damage, ...close, 'restriction.cooldown-1')
      break
    }
    case 'Leech': {
      const a = signature(
        { Void: 'Drink the Light', Psychic: 'Steal a Dream', Acid: 'Dissolve' },
        r.draw(2) ? close : mid
      )
      a.focus('Borrowed Pulse', boost('Recover'), boost('Defend'))
      guard('Slip Under')
      buy(
        'Feed',
        'function.reaction',
        x('trigger.on-x', a.type),
        'effect.recover',
        free,
        'restriction.self-active',
        'restriction.if-success',
        'restriction.if-not-targeted',
        'restriction.if-wounded',
        'effect.remove-bane',
        'restriction.cooldown-2',
        'range.self-only'
      )
      break
    }
    case 'Harrier': {
      const a = signature(
        { Electric: 'Forked Flash', Radiant: 'Sun Glare', Psychic: 'False Horizon' },
        close,
        () => 'bane.blind'
      )
      a.focus('Find the Blind Spot', a.edge, boost('Defend'), boost('Support'))
      guard('Duck and Weave')
      rally('Catch the Draft')
      break
    }
    case 'Ambusher': {
      const a = signature({ Piercing: 'Briar Fang', Void: 'Dark Talon', Slashing: 'Reed Knife' }, close)
      a.focus('Hunting Rhythm', boost('Defend'), boost('Health'))
      guard('Vanish')
      buy(
        'Lie in Wait',
        'function.passive',
        'boon.hidden',
        'boon.boost-initiative',
        'restriction.if-not-wounded'
      )
      break
    }
    case 'Kiln': {
      const a = signature(
        { Fire: 'Coal Spit', Acid: 'Vitriol Jet', Cold: 'Hoarfrost' },
        r.draw(2) ? far : ['range.any']
      )
      a.focus('Build Pressure', a.edge, boost('Defend'), secondWind())
      guard('Shut the Vent', true)
      buy(
        'Boil Over',
        'function.action',
        'effect.attack',
        a.damage,
        ...close,
        amplify(a.type),
        'restriction.cooldown-1'
      )
      break
    }
    case 'Marksman': {
      const a = signature(
        { Piercing: 'Needle Shot', Radiant: 'Sun Lance', Electric: 'Cloud Bolt' },
        ['range.any'],
        amplify
      )
      a.focus('Sight the Mark', a.edge, boost('Defend'), boost('Stamina'))
      guard('Drop Low')
      buy(
        'Quick Release',
        'function.passive',
        'boon.boost-initiative',
        fortune('Defend'),
        'boon.reduce-bane'
      )
      break
    }
    case 'Molting': {
      const a = signature(
        { Fire: 'Ember Scale', Slashing: 'Blade Scale', Bludgeoning: 'Shell Slam' },
        mid
      )
      a.focus('Layered Scales', boost('Defend'), secondWind())
      guard('Shed Skin', true)
      buy(
        'Hardened Core',
        'function.passive',
        n('restriction.over-n-10-wounded', 4 + r.draw(3)),
        'boon.reduce-bane',
        fortune('Defend'),
        a.edge
      )
      break
    }
    case 'Gambit': {
      const a = signature(
        { Cold: 'Winter Bite', Fire: 'Brand', Void: 'Night Bite', Psychic: 'Panic' },
        mid,
        () => x('bane.hinder-x-universal-or-category', r.pick(['Stamina', 'Defend']))
      )
      a.focus('Smell Fear', a.edge, boost('Support'), 'boon.boost-initiative')
      rally('Last Breath')
      buy(
        'Cornered',
        ...counter,
        a.damage,
        ...close,
        n('restriction.over-n-10-wounded', 4 + r.draw(2)),
        'restriction.cooldown-1'
      )
      break
    }
    default:
      if (!addFoe(plan, seed, b.limit, buy)) throw Error('Unknown Enemy archetype')
  }
  if (design) design(plan, skills, b.limit, seed)
  else {
    if (rank) extendPlan(rank, skills, buy, developed && (plan === 'Kiln' || plan === 'Molting'))
    // Vary the core four purchases and the first matching promotion.
    // Keep the remaining tier-specific counters and phase transitions intact.
    if (!legacy) varyKit(seed, skills, [], {}, Math.min(6, skills.length))
  }
  nameSkills?.(skills, seed)
  function flaw(name: string, cost: number, ...tags: Tag[]) {
    skills.push(purchase(name, cost, ['flaw.function', ...tags]))
  }
  if (variedFlaws) {
    skills.push(...enemyFlaws(seed, tier, plan, skills).flaws)
  } else if (rank) {
    // Buy distinct damage weaknesses. Each starts at 5 and grows on
    // successful incoming Damage. The remaining FP buy a static weakness.
    const types = [...elements]
    let growth = Math.floor((b.flaws - 30 * rank - 30) / 50)
    let left = b.flaws
    for (let i = rank; i > 0; i--) {
      const type = types.splice(r.draw(types.length), 1)[0]
      const increase = Math.floor(growth / i)
      const price = 30 + 50 * increase
      flaw(type + ' Fracture', price, n('flaw.n-on-damage', increase), amplify(type))
      growth -= increase
      left -= price
    }
    if (left >= 65 && r.draw(2)) flaw('Thin Skin', left, 'bane.amplify-bane')
    else if (r.draw(2)) flaw('Slow to Stir', left, slow)
    else flaw('Open Seam', left, amplify(r.pick(types)))
  } else {
    const weakness = r.pick(elements)
    switch (r.draw(7)) {
      case 0:
        flaw('Slow to Stir', 100, slow)
        break
      case 1:
        flaw('Exposed Core', 100, 'flaw.permanent', amplify(weakness))
        break
      case 2:
        flaw('Thin Skin', 100, 'bane.amplify-bane')
        break
      case 3:
        flaw('Cracked Shell', 45, amplify(weakness))
        flaw('Exposed Nerves', 55, 'flaw.if-wounded', 'bane.amplify-bane')
        break
      case 4:
        flaw('Late Start', 50, slow)
        flaw('Open Seam', 50, amplify(weakness))
        break
      case 5:
        flaw('Heavy Feet', 30, slow)
        flaw('Soft Spot', 35, amplify(weakness))
        flaw('Brittle Spine', 35, amplify(r.pick(elements.filter((s) => s !== weakness))))
        break
      case 6:
        flaw('Hesitation', 30, slow)
        flaw('Splintering', 70, n('flaw.n-on-bane', 1), amplify(weakness))
        break
    }
  }
  const fp = skills.filter((p) => p.fn === 'Flaw').reduce((t, p) => t + p.points, 0)
  const spent = skills.reduce((t, p) => t + p.points, 0) - fp
  if (fp !== b.flaws || spent !== b.skills + fp) throw Error('Invalid Enemy budget')
  return {
    seed,
    skills,
    independent: [],
    universal: [
      purchase('Health', health, ['function.universal']),
      purchase('Stamina', b.limit - health, ['function.universal']),
    ],
  }
}

// Each budget step adds two purchases. Keep role, element and
// supporting effects linked. A boss and the next power's foe share a step.
function extendPlan(
  rank: number,
  skills: Purchase[],
  buy: (name: string, ...tags: Tag[]) => void,
  resistElement: boolean
) {
  const has = (id: string) => skills.some((p) => p.bindings.some((b) => b.id === id))
  const boosts = (s: string) => skills.some((p) => p.labels.includes('Boost ' + s))
  // A mixed signature can have a second Effect before its Damage Tag.
  const element = skills[0].bindings.findIndex((t) => t.id.startsWith('damage.'))
  const type = skills[0].labels[element]
  const damage = skills[0].bindings[element]
  const passive = 'function.passive',
    react = 'function.reaction',
    self = 'range.self-only'
  const ready = 'restriction.self-active',
    opponent = 'restriction.reactive'
  const after = 'restriction.if-success',
    targeted = 'restriction.if-targeted'
  const cd = 'restriction.cooldown-1',
    rest = 'restriction.cooldown-2'
  const half = n('restriction.over-n-10-wounded', 5)
  const closeQuarters = !skills[0].labels.some((l) => ['2', '3', 'Any'].includes(l))
  const artillery = skills[0].labels.includes('Any') || skills[0].labels.includes('3')
  const counter = skills.some((p) => p.fn === 'Reaction' && p.labels.includes('Attack'))

  // Extend an actual opening. A counter specialist braces on being hit,
  // a healer protects its recovery, a runner converts movement into cover.
  if (counter) {
    buy(
      'Stand Ground',
      react,
      'trigger.on-damage',
      opponent,
      after,
      free,
      'effect.bolster',
      'boon.hidden',
      self,
      cd
    )
    buy('Fighting Stance', passive, boost('Bolster'), 'boon.reduce-remove-boon')
  } else if (has('effect.recover')) {
    buy(
      'Cast Off',
      react,
      'trigger.on-recover',
      ready,
      after,
      free,
      'effect.remove-bane',
      'effect.bolster',
      'boon.reduce-bane',
      self,
      cd
    )
    buy('New Skin', passive, 'boon.amplify-recover', boost('Bolster'))
  } else if (has('effect.support') || has('boon.hidden')) {
    buy(
      'Running Start',
      react,
      'trigger.on-move',
      ready,
      free,
      'effect.bolster',
      'boon.reduce-bane',
      boost('Stamina'),
      self,
      cd
    )
    buy('Light Foot', passive, boost('Bolster'), fortune('Bolster'))
  } else {
    buy('Hold Fast', react, 'trigger.on-stamina', 'effect.support', ready, free, self, cd)
    buy('Keep Time', passive, boost('Support'), fortune('Support'))
  }
  if (rank < 2) return
  // Strip a rival's protection on a successful strike, even at range.
  if (counter)
    buy(
      'Disarm',
      react,
      'trigger.on-attack',
      opponent,
      targeted,
      'restriction.source-only',
      'effect.remove-boon',
      free,
      ...mid,
      cd
    )
  else
    buy(
      'Peel Away',
      react,
      x('trigger.on-x', type),
      ready,
      after,
      'restriction.if-not-targeted',
      'restriction.recipient-only',
      'effect.remove-boon',
      free,
      'range.any',
      cd
    )
  buy(
    'Fault Finder',
    passive,
    boost('Remove Boon'),
    fortune('Remove Boon'),
    ...(resistElement ? [x('boon.reduce-x', type)] : [])
  )
  if (rank < 3) return
  // Let the signature gain Support in the second half. Hold Fast still
  // follows normal Stamina timing and the Boss can spend its entire turn.
  buy(
    'Steady Hand',
    react,
    'trigger.on-attack',
    ready,
    'restriction.if-not-targeted',
    'effect.support',
    free,
    self,
    half,
    cd
  )
  buy(
    'Second Temper',
    passive,
    half,
    x('boon.boost-x-function', 'Reaction'),
    boosts('Support') ? 'boon.reduce-remove-boon' : boost('Support')
  )
  if (rank < 4) return
  // Do not add a third Attack. A two-Attack plan banks a second phase
  // instead. A one-Attack plan earns a close anti-recovery option.
  if (skills.filter((p) => p.labels.includes('Attack')).length > 1)
    buy(
      'Dig In',
      react,
      'trigger.on-stamina',
      ready,
      half,
      free,
      self,
      'effect.bolster',
      'boon.reduce-bane',
      'boon.reduce-remove-boon',
      cd
    )
  else
    buy(
      'Break Formation',
      'function.action',
      'effect.attack',
      damage,
      ...close,
      'effect.remove-boon',
      x('bane.hinder-x-universal-or-category', 'Recover'),
      half,
      rest
    )
  buy(
    'Press the Breach',
    passive,
    boosts('Stamina') ? fortune('Stamina') : boost('Stamina'),
    closeQuarters ? 'boon.reduce-remove-boon' : 'boon.boost-initiative'
  )
  if (rank < 5) return
  buy(
    'Seal the Breach',
    react,
    'trigger.on-bane',
    opponent,
    after,
    free,
    'effect.remove-bane',
    'unique.multiremoval',
    self,
    cd
  )
  buy('Temper Ward', passive, boost('Remove Bane'), fortune('Remove Bane'))
  if (rank < 6) return
  // Oppose a restorative roll, never a routine paid response to Defend.
  buy(
    'Cut the Thread',
    react,
    artillery ? 'trigger.on-support' : 'trigger.on-recover',
    opponent,
    'restriction.source-only',
    'opposition.oppose',
    free,
    'range.any',
    cd
  )
  buy('Read Intent', passive, boost('Oppose'), fortune('Oppose'))
  if (rank < 7) return
  // Enemies leave on defeat. Spend the reserve while still on the field.
  buy(
    'Last Reserve',
    react,
    'trigger.on-damage',
    opponent,
    free,
    self,
    n('restriction.over-n-10-wounded', 6),
    'effect.recover',
    'effect.remove-bane',
    'unique.multiremoval',
    n('restriction.charges', 2)
  )
  buy(
    'Last Stand',
    passive,
    half,
    fortune('Recover'),
    boosts('Recover') ? 'boon.reduce-remove-boon' : boost('Recover')
  )
  if (rank < 8) return
  buy(
    'Turn the Tide',
    react,
    'trigger.on-stamina',
    ready,
    after,
    free,
    'effect.bolster',
    'boon.hidden',
    'boon.reduce-bane',
    self,
    rest
  )
  buy('Crown of Storms', passive, 'boon.amplify-boon', x('boon.fortune-x-function', 'Reaction'))
}

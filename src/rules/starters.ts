import { varyKit, type LegacyPool } from './archetypes/variation.ts'
// Build Review 09. Profile first, purchases second. No encounter, appearance,
// or future rolls enter this draw. Profiles are never stored on the character.
import { adaptiveFlaws } from './partnerFlaws.ts'
import { varyPartner } from './partnerRoles.ts'
import { partnerFlaws, alignPartner } from './partners.ts'
import { favorInnate } from './innate.ts'
import { compile, stream, type Purchase } from './construction.ts'
import { extend, boonCosts, type Build } from './build.ts'
import { checkDefaultStarter } from './packages.ts'
import type { Context } from './bindings.ts'
import type { Binding } from './library.ts'

import { additions, addStarter } from './archetypes/players.ts'

// Opening, defensive engine, change of plan, range options. These dimensions
// also guide which three candidates can appear together.
const classicProfiles = {
  'Seal Cutter': ['mark', 'guard', 'cash in', [3, 4]],
  'Wind Dancer': ['stride', 'cover', 'movement', [2, 3]],
  'Orchard Keeper': ['gather', 'stock', 'spend', [2, 3, 4]],
  'Town Crier': ['order', 'guard', 'pursue', [1, 2]],
  'Candle Tender': ['risk', 'recover', 'wound', [2, 3, 4]],
  'Tide Reader': ['pressure', 'cover', 'stamina', [2, 3]],
  'Twin Chime': ['choose', 'guard', 'element', [2, 3, 4]],
  'Briar Knight': ['challenge', 'counter', 'retaliate', [1, 2]],
  'Moon Moth': ['ambush', 'cover', 'wound', [1, 2, 3]],
  'Glass Diver': ['pressure', 'recover', 'dispel', [2, 3]],
  'Gale Sailor': ['stride', 'guard', 'movement', [1, 2]],
  'Storm Glass': ['forecast', 'guard', 'expiry', [2, 3, 4]],
  'River Smith': ['charge', 'stock', 'spend', [2, 3]],
  'Thread Mender': ['stitch', 'recover', 'failure', [2, 3, 4]],
  'Borrowed Hours': ['charge', 'guard', 'stamina', [2, 3]],
  'Dusk Hunter': ['mark', 'counter', 'ambush', [2, 3]],
  'Beacon Keeper': ['signal', 'partner', 'support', [3, 4]],
  'Lock Warden': ['escort', 'partner', 'intercept', [2, 3]],
  'Reed Piper': ['duet', 'partner', 'recover', [2, 3, 4]],
} as const
const profiles = { ...additions, ...classicProfiles }
export type Plan = keyof typeof profiles
export const plans = Object.keys(profiles) as Plan[]
const partnered = (plan: Plan) => profiles[plan][1] === 'partner'
const roster = (list: Plan[]) => ({
  solo: list.filter((p) => !partnered(p)),
  partners: list.filter(partnered),
})
const expanded = roster(plans)
const classic = roster(Object.keys(classicProfiles) as Plan[])

export type Card = { plan: Plan; seed: number; reach: number }
function contrast(a: Card, b: Card) {
  if (a.plan === b.plan) return 0
  const l = profiles[a.plan],
    r = profiles[b.plan]
  return (
    3 * Number(l[0] !== r[0]) +
    2 * Number(l[1] !== r[1]) +
    3 * Number(l[2] !== r[2]) +
    Math.min(2, Math.abs(a.reach - b.reach))
  )
}
export function draft(seed: number, legacy = false): Card[] {
  const { solo, partners } = legacy ? classic : expanded
  const s = stream(seed)
  const r = stream((s.draw(2 ** 32) ^ 0x9c29efa3) >>> 0)
  // Preserve an uncommon Independent (one of every eight drafts on average).
  // One random anchor prevents the same highly unusual plans winning every draw.
  const pool = [...solo]
  const take = () => pool.splice(r.draw(pool.length), 1)[0]
  const candidates = Array.from({ length: 24 }, (_, i) => {
    const plan = !i && !r.draw(8) ? r.pick(partners) : pool.length ? take() : r.pick(solo)
    const reach = r.pick<number>(profiles[plan][3])
    return { plan, reach, seed: r.draw(2 ** 32) }
  })
  const [a, ...others] = candidates
  let best = -1,
    pair: Card[] = [],
    ties = 0
  for (let i = 0; i < others.length; i++)
    for (let j = 0; j < i; j++) {
      const b = others[i],
        c = others[j]
      const value = Math.min(contrast(a, b), contrast(b, c), contrast(c, a))
      if (value > best) {
        ties = 0
        best = value
      }
      if (value === best && !r.draw(++ties)) pair = [b, c]
    }
  const cards = [a, ...pair]
  for (let i = 2; i > 0; i--) {
    const j = r.draw(i + 1)
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  return cards
}

type Tag = string | Binding
const x = (id: string, x: string | Binding): Binding => ({ id, x })
const n = (id: string, n: number): Binding => ({ id, n })
const damage = (type: string) => 'damage.' + type.toLowerCase()
const boost = (roll: string) => x('boon.boost-x-universal-or-category', roll)
const fortune = (roll: string) => x('boon.fortune-x-universal-or-category', roll)
const hinder = (roll: string) => x('bane.hinder-x-universal-or-category', roll)
const amplify = (type: string) => x('bane.amplify-x', type)
const recurring = (type: string) => x('bane.recurring-x', type)
const on = (type: string) => x('trigger.on-x', type)
const free = n('unique.n-free', 1),
  cd = 'restriction.cooldown-1',
  rest = 'restriction.cooldown-2'
const wound = 'restriction.if-wounded',
  own = 'restriction.self-active',
  other = 'restriction.reactive'
const notMe = 'restriction.if-not-targeted',
  self = 'range.self-only',
  success = 'restriction.if-success'
const recover = 'effect.recover',
  move = 'effect.move',
  clean = 'effect.remove-bane',
  hide = 'boon.hidden'
const bolster = 'effect.bolster',
  support = 'effect.support',
  quick = 'boon.boost-initiative'
const close = ['range.same-zone', 'range.distance-1']
const mid = [...close, 'range.distance-2']
const ranges = [[], close, mid, [...mid, 'range.distance-3'], ['range.any']]

export function generateBuild(
  seed: number,
  choice = 0,
  legacy: LegacyPool | false = false,
  partners: boolean | 'varied' | 'adaptive' = 'adaptive'
): Build {
  const card = draft(seed, legacy === true)[choice]
  if (!card) throw Error('Unknown starting choice')
  return assembleStarter(card, seed, !!legacy, !legacy && partners)
}

export function assembleStarter(
  card: Card,
  seed = card.seed,
  original = false,
  partners: boolean | 'varied' | 'adaptive' = 'adaptive'
): Build {
  const { plan, reach } = card
  const r = stream(card.seed)
  const words = stream((card.seed ^ 0x1a62e4cb) >>> 0)
  const flip = () => !!r.draw(2)
  const health = 46 + r.draw(13)
  const skills: Purchase[] = [],
    independent: Build['independent'] = []
  let context: Context = { skills: ['Health', 'Stamina'] }
  function buy(name: string, ...tags: Tag[]) {
    const p = compile(
      name,
      100,
      tags.map((t) => (typeof t === 'string' ? { id: t } : t)),
      { context }
    )
    if (boonCosts(p).some((s) => !context.boons?.includes(s))) throw Error('Missing source for ' + name)
    skills.push(p)
    context = extend(context, p)
  }
  const action = (name: string, ...tags: Tag[]) => buy(name, 'function.action', ...tags)
  const passive = (name: string, ...tags: Tag[]) => buy(name, 'function.passive', ...tags)
  const react = (name: string, trigger: Tag, ...tags: Tag[]) =>
    buy(name, 'function.reaction', trigger, ...tags)
  const reserve = () => r.pick([boost('Stamina'), fortune('Stamina'), boost('Health')])
  const threshold = () =>
    r.pick([wound, n('restriction.over-n-10-wounded', 2), n('restriction.over-n-10-wounded', 3)])
  const window = () => r.pick([cd, rest, n('restriction.charges', 4)])
  function guard(name: string, ...tags: Tag[]) {
    // Leave the shared and resource engines intact. On a supported
    // personal guard, clear the cooldown when buying repeated uses.
    const repeat =
      favorInnate(card.seed, 100) &&
      !tags.includes('unique.shared') &&
      !tags.some((t) => typeof t === 'object' && t.id === 'restriction.use-n-x')
    react(
      name,
      'trigger.on-attack',
      'opposition.defend',
      other,
      self,
      repeat ? 'unique.innate' : free,
      ...(repeat ? tags.filter((t) => t !== cd && t !== rest) : tags)
    )
  }
  function mend(name: string, ...tags: Tag[]) {
    action(name, recover, 'range.self', ...tags, window())
  }
  function rally(name: string) {
    react(
      name,
      'trigger.on-stamina',
      support,
      free,
      own,
      self,
      flip() ? 'restriction.if-initial-failure' : cd
    )
  }
  function follow(name: string, trigger: Tag, ...tags: Tag[]) {
    react(name, trigger, ...tags, own, notMe, success, self, free)
  }
  // Select the element and the image together. All references below use that
  // same type, or explicitly cover both choices on a dual-purpose Attack.
  function strike(names: Record<string, string>, effect?: (d: string) => Tag[]) {
    const type = r.pick(Object.keys(names)),
      element = damage(type)
    const name = words.pick(names[type].split('/'))
    action(name, 'effect.attack', element, ...ranges[reach], ...(effect?.(type) ?? []))
    const focus = (title: string, ...tags: Tag[]) =>
      passive(
        title,
        x('boon.boost-x-damage-bane-boon', type),
        x('boon.fortune-x-damage-bane-boon', type),
        ...tags
      )
    return { type, element, focus }
  }
  const guardWindow = () => r.pick([cd, clean, 'restriction.if-initial-success'])
  switch (plan) {
    case 'Seal Cutter': {
      const mark = flip() ? 'Immobile' : 'Hinder Defend'
      const a = strike(
        {
          Piercing: 'Etch the Lock/Punch Mark',
          Electric: 'Wire the Gate/Arc Stamp',
          Cold: 'Frost Seal/Rime Script',
        },
        () => [mark === 'Immobile' ? 'bane.immobile' : hinder('Defend')]
      )
      guard('Read the Seal', move, cd)
      action(
        'Break the Seal',
        'effect.attack',
        a.element,
        ...close,
        x('restriction.if-target-x', mark),
        flip() ? recurring(a.type) : 'bane.blind',
        cd
      )
      mend('Wax Dressing', clean)
      a.focus('Engraver’s Eye', boost('Defend'), boost('Recover'))
      passive('Steady Hands', fortune('Recover'), quick, flip() ? reserve() : fortune('Defend'))
      break
    }
    case 'Wind Dancer': {
      const a = strike(
        {
          Slashing: 'Ribbon Cut/Shear Wind',
          Cold: 'Frost Ribbon/Drifting Snow',
          Psychic: 'False Step/Mirror Waltz',
        },
        (d) => [flip() ? recurring(d) : hinder('Defend')]
      )
      action('Change Partners', move, clean, 'range.self', 'unique.deployment', cd)
      react('Afterimage', 'trigger.on-move', own, success, bolster, hide, self, free, window())
      guard('Turn Aside', move, cd)
      a.focus('Light Feet', boost('Move'), boost('Bolster'))
      passive('Wind at My Back', fortune('Move'), fortune('Defend'), reserve())
      break
    }
    case 'Orchard Keeper': {
      const a = strike(
        {
          Acid: 'Sour Plum/Bitter Rind',
          Piercing: 'Briar Dart/Thornfall',
          Bludgeoning: 'Windfall/Stone Fruit',
        },
        (d) => [flip() ? amplify(d) : hinder('Attack')]
      )
      const stock = words.pick(['Nectar', 'Wild Honey', 'Sap'])
      const use = (n: number) => ({ id: 'restriction.use-n-x', n, x: stock })
      react(
        'Gather the Crop',
        on(a.type),
        bolster,
        { id: 'boon.z-boon', z: stock },
        own,
        notMe,
        success,
        self,
        'unique.innate'
      )
      guard('Thorn Hedge', use(1))
      action('Drink Deep', recover, clean, 'range.self', use(2 + r.draw(3)))
      a.focus('Deep Roots', boost('Bolster'), boost('Defend'))
      passive('In Bloom', x('restriction.if-x', stock), hide, boost('Recover'), fortune('Recover'))
      break
    }
    case 'Town Crier': {
      const a = strike(
        {
          Bludgeoning: 'Clapper Blow/Bell Hammer',
          Psychic: 'Piercing Cry/Town Gossip',
          Radiant: 'Sunrise Call/High Noon',
        },
        (d) => [flip() ? amplify(d) : hinder('Stamina')]
      )
      action(
        'Hear Ye',
        'effect.attack',
        a.element,
        'range.any',
        x('bane.compel-x', words.pick(['Stand at Attention', 'Bow', 'Salute the Sun'])),
        'restriction.if-target-not-wounded',
        cd
      )
      guard('Hold the Square', guardWindow())
      mend('Wet the Whistle', clean)
      a.focus('Carry the Note', boost('Defend'), boost('Recover'))
      passive('First Bell', quick, reserve(), flip() ? fortune('Recover') : fortune('Defend'))
      break
    }
    case 'Candle Tender': {
      const a = strike(
        {
          Fire: 'Spend the Wick/Match Flare',
          Radiant: 'Borrow Light/Sun Drop',
          Void: 'Eat the Flame/Black Taper',
        },
        (d) => [n('restriction.draining-n', r.pick([5, 8, 10])), flip() ? recurring(d) : amplify(d)]
      )
      mend('Melt the Wax', clean)
      react('Smoke Screen', 'trigger.on-recover', own, success, bolster, hide, self, free, cd)
      guard('Cup the Flame', threshold())
      a.focus('Two Ends', boost('Recover'), fortune('Recover'))
      passive('Long Burn', boost('Defend'), boost('Bolster'), reserve())
      break
    }
    case 'Tide Reader': {
      const a = strike(
        {
          Cold: 'Tide Needle/Frozen Eddy',
          Electric: 'Storm Surge/Blue Current',
          Acid: 'Salt Spray/Brine Jet',
        },
        (d) => [r.pick([hinder('Attack'), hinder('Stamina'), recurring(d)])]
      )
      follow('Ride the Swell', 'trigger.on-bane', bolster, hide, boost('Stamina'), cd)
      rally('Catch the Tide')
      mend('Still Water', clean)
      a.focus('Read the Shoals', boost('Support'), boost('Recover'))
      passive('High Water', boost('Bolster'), quick, flip() ? fortune('Recover') : fortune('Bolster'))
      break
    }
    case 'Twin Chime': {
      const pair = r.pick([
        ['Cold', 'Fire'],
        ['Void', 'Radiant'],
        ['Electric', 'Psychic'],
      ])
      const [low, high] = pair
      action(
        words.pick(['Two Voices', 'Spiral Chime', 'Divided Note']),
        'effect.attack',
        damage(low),
        damage(high),
        ...ranges[reach]
      )
      follow('Low Note', on(low), recover, wound, cd)
      follow('High Note', on(high), bolster, hide, window())
      guard('Dampen', guardWindow())
      passive('Harmony', boost('Attack'), fortune('Attack'), boost('Recover'), boost('Bolster'))
      passive(
        'Hold the Note',
        boost('Defend'),
        reserve(),
        flip() ? fortune('Recover') : fortune('Bolster')
      )
      break
    }
    case 'Briar Knight': {
      const a = strike(
        {
          Slashing: 'Prune/Hooked Blade',
          Piercing: 'Thorn Lance/Blackthorn',
          Acid: 'Nettle Sting/Briar Sap',
        },
        (d) => [flip() ? amplify(d) : hinder('Defend')]
      )
      guard('Weave a Shield', guardWindow())
      react(
        'Hook and Tear',
        'trigger.on-attack',
        'effect.attack',
        a.element,
        other,
        'restriction.if-targeted',
        'restriction.source-only',
        free,
        ...close,
        flip() ? cd : threshold()
      )
      mend('Bind the Briars', clean)
      a.focus('Tangled Path', boost('Defend'), boost('Recover'))
      passive('Ring of Thorns', reserve(), quick, flip() ? fortune('Recover') : fortune('Defend'))
      break
    }
    case 'Moon Moth': {
      const a = strike(
        {
          Void: 'Dark Wing/Moonless Dust',
          Psychic: 'Dream Dust/Silk Mirage',
          Radiant: 'Lunar Ray/Halo Dust',
        },
        (d) => [flip() ? recurring(d) : hinder('Attack')]
      )
      passive('Unbroken Veil', hide, quick, 'restriction.if-not-wounded')
      guard('Fold the Wings', wound, flip() ? clean : cd)
      mend('Spin a Cocoon', clean)
      a.focus('Night Flight', boost('Recover'), boost('Defend'))
      passive('Second Skin', threshold(), fortune('Recover'), fortune('Defend'), boost('Stamina'))
      break
    }
    case 'Glass Diver': {
      const a = strike(
        {
          Cold: 'Shard Spray/Glacier Glass',
          Slashing: 'Mirror Edge/Shard Knife',
          Electric: 'Spark Lens/Forked Glass',
        },
        () => ['effect.remove-boon']
      )
      // Strip enemy protection on the strike. Set up a strong parry before
      // contact, then clear a Bane and heal on a successful defense.
      action('Slip the Surface', move, bolster, boost('Defend'), 'range.self', 'unique.deployment', cd)
      guard('Silver Back', clean)
      react('Pearl Diver', 'trigger.on-defend', own, success, recover, wound, self, free, window())
      a.focus('Refraction', boost('Recover'), boost('Move'))
      passive('Polished Glass', fortune('Defend'), fortune('Move'), fortune('Recover'), reserve())
      break
    }
    case 'Gale Sailor': {
      const a = strike(
        {
          Bludgeoning: 'Boom Swing/Keel Strike',
          Slashing: 'Cut the Lines/Sail Knife',
          Piercing: 'Spar Thrust/Harpoon',
        },
        (d) => [flip() ? recurring(d) : amplify(d)]
      )
      guard('Change Tack', move, guardWindow())
      react('Fresh Air', 'trigger.on-move', own, success, recover, wound, self, free, window())
      action('Full Sail', move, clean, 'range.self', free, cd)
      a.focus('Sea Legs', boost('Move'), boost('Defend'))
      passive('Following Wind', boost('Recover'), fortune('Move'), reserve(), fortune('Defend'))
      break
    }
    case 'Storm Glass': {
      const a = strike(
        {
          Electric: 'Forked Sky/Blue Lightning',
          Cold: 'Hailstones/Hard Frost',
          Fire: 'Dry Thunder/Heat Lightning',
        },
        (d) => [{ id: 'bane.delayed-n-x', n: 1, x: flip() ? recurring(d) : hinder('Attack') }]
      )
      guard('Storm Shutters', guardWindow())
      rally('Second Front')
      mend('Shelter', clean)
      a.focus('Low Pressure', boost('Defend'), boost('Support'))
      passive(
        'Clear Skies',
        boost('Recover'),
        fortune('Recover'),
        reserve(),
        flip() ? quick : fortune('Support')
      )
      break
    }
    case 'River Smith': {
      const a = strike(
        {
          Fire: 'Red Iron/Flung Cinder',
          Bludgeoning: 'Hammer Fall/Rivet',
          Piercing: 'Billet Spike/Iron Nail',
        },
        (d) => [flip() ? amplify(d) : hinder('Defend')]
      )
      const stock = words.pick(['Steam', 'Heat', 'Sparks'])
      action(
        'Work the Bellows',
        bolster,
        'range.self',
        x('boon.cumulative-x', { id: 'boon.z-boon', z: stock }),
        free,
        cd
      )
      guard('Quench', { id: 'restriction.use-n-x', x: stock, n: 2 + r.draw(2) }, clean)
      react('Temper', 'trigger.on-boon', own, success, wound, recover, self, free, {
        id: 'restriction.use-n-x',
        n: 1,
        x: stock,
      })
      a.focus('Hammer Rhythm', boost('Defend'), boost('Bolster'))
      passive('Forge Song', fortune('Bolster'), boost('Recover'), fortune('Recover'), reserve())
      break
    }
    case 'Thread Mender': {
      const a = strike(
        {
          Piercing: 'Stitch in Time/Silver Needle',
          Psychic: 'Tug the Thread/Fate Knot',
          Slashing: 'Silk Shears/Draw Thread',
        },
        (d) => [flip() ? recurring(d) : hinder('Stamina')]
      )
      follow('Mend the Seam', on(a.type), recover, wound, cd)
      react('Loose End', on(a.type), own, notMe, 'restriction.if-failure', bolster, hide, self, free)
      guard('Cross Stitch', guardWindow())
      a.focus('Needlework', boost('Recover'), boost('Defend'))
      passive(
        'Unravel',
        boost('Bolster'),
        fortune('Bolster'),
        reserve(),
        flip() ? fortune('Recover') : quick
      )
      break
    }
    case 'Borrowed Hours': {
      const a = strike(
        {
          Void: 'Stolen Hour/Borrow Tomorrow',
          Psychic: 'Missing Minute/Lost Time',
          Radiant: 'Sundial/Golden Minute',
        },
        (d) => [flip() ? amplify(d) : hinder('Stamina')]
      )
      action('Wind the Clock', bolster, boost('Stamina'), hide, 'range.self', cd)
      guard('Stop the Clock', guardWindow())
      mend('Turn Back Time', clean)
      a.focus('Keep Time', boost('Bolster'), boost('Defend'))
      passive(
        'Pendulum',
        boost('Recover'),
        fortune('Recover'),
        fortune('Bolster'),
        flip() ? quick : fortune('Defend')
      )
      break
    }
    case 'Dusk Hunter': {
      const a = strike(
        {
          Piercing: 'Owl Feather/Marked Arrow',
          Slashing: 'Night Claw/Talon Sweep',
          Cold: 'White Fang/Winter Trap',
        },
        (d) => [amplify(d)]
      )
      react(
        'Spring the Trap',
        'trigger.on-attack',
        'effect.attack',
        a.element,
        ...mid,
        other,
        'restriction.if-targeted',
        'restriction.source-only',
        x('restriction.if-source-x', 'Amplify ' + a.type),
        free,
        cd
      )
      guard('Crouch', guardWindow())
      mend('Field Dressing', clean)
      a.focus('Trail Signs', boost('Defend'), boost('Recover'))
      passive('Patient Eye', reserve(), quick, flip() ? fortune('Defend') : fortune('Recover'))
      break
    }
    case 'Beacon Keeper':
    case 'Lock Warden':
    case 'Reed Piper': {
      const escort = plan === 'Lock Warden',
        rescue = plan === 'Reed Piper'
      const owner = escort ? 'Latch' : rescue ? 'Echo' : 'Flicker'
      const a = strike(
        escort
          ? { Bludgeoning: 'Lock Beam', Cold: 'Freeze the Gate', Electric: 'Arc Gate' }
          : rescue
            ? { Psychic: 'Wild Tune', Slashing: 'Reed Knife', Piercing: 'Whistle Dart' }
            : { Fire: 'Light the Wick', Radiant: 'Beacon Ray', Void: 'Night Beacon' }
      )
      buy(owner, 'function.independent', escort ? 'independent.anchored' : 'independent.detached')
      guard(escort ? 'Iron Gate' : rescue ? 'Pipe Guard' : 'Light Screen', 'unique.shared', cd)
      action(
        escort ? 'Oil the Hinge' : rescue ? 'Lullaby' : 'Tend the Light',
        recover,
        clean,
        ...mid,
        window()
      )
      passive(
        escort ? 'Lockstep' : rescue ? 'Duet' : 'Lighthouse',
        'unique.shared',
        x('boon.boost-x-damage-bane-boon', a.type),
        x('boon.fortune-x-damage-bane-boon', a.type),
        boost('Defend'),
        boost('Recover')
      )
      passive(
        escort ? 'Heavy Shell' : rescue ? 'Quiet Refrain' : 'Guide Beam',
        'unique.shared',
        reserve(),
        escort ? fortune('Defend') : rescue ? fortune('Recover') : boost('Support'),
        quick
      )
      const tags: Tag[] = [
        'function.reaction',
        escort ? 'trigger.on-attack' : on(a.type),
        escort ? 'opposition.defend' : rescue ? recover : support,
        free,
        other,
        notMe,
        ...(rescue
          ? ['restriction.source-only', success, 'restriction.if-target-wounded']
          : ['restriction.recipient-only']),
        cd,
        ...(escort ? ['range.same-zone'] : mid),
      ]
      const skill = compile(
        escort ? 'Lock the Gate' : rescue ? 'Return the Breath' : 'Guide the Flame',
        100,
        tags.map((t) => (typeof t === 'string' ? { id: t } : t)),
        { independent: true }
      )
      const flaw = compile(
        'Fragile Bond',
        100,
        [{ id: 'flaw.function' }, amplify(r.pick(['Bludgeoning', 'Slashing', 'Cold']))],
        { independent: true }
      )
      independent.push({ ownerSkill: owner, skills: [skill], flaws: [flaw] })
      break
    }
    default:
      if (!addStarter(plan, card.seed, reach, buy, independent))
        throw Error('Unknown starting archetype')
  }
  const build = {
    seed,
    skills,
    independent,
    universal: ['Health', 'Stamina'].map((name, i) =>
      compile(name, i ? 100 - health : health, [{ id: 'function.universal' }])
    ),
  }
  if (!original) varyKit(card.seed, skills, independent, context)
  if (!original && partners)
    for (const child of independent) {
      const base = alignPartner(child.skills[0], skills)
      const p =
        partners === true
          ? base
          : varyPartner(card.seed, child.ownerSkill, base, skills, partners === 'adaptive')
      child.skills[0] = p
      child.flaws = (partners === 'adaptive' ? adaptiveFlaws : partnerFlaws)(card.seed, p, skills)
    }
  checkDefaultStarter(build)
  return build
}

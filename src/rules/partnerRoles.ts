// Build Review 41. SRD Independent Skills, Skill Tags and Trigger Events.
// Keep consequences of range, position, trigger timing and AP on the purchases
// themselves. The role and tactical family are generation inputs only.
import { compile, stream, type Purchase } from './construction.ts'
import { lookup } from './library.ts'
import { favorInnate } from './innate.ts'
import {
  at,
  aid,
  boost,
  cd,
  clean,
  fail,
  free,
  grant,
  heal,
  hinder,
  hit,
  luck,
  move,
  n,
  notMe,
  on,
  other,
  recur,
  rest,
  success,
  x,
  type Tag,
} from './archetypes/kit.ts'

type Job =
  | 'guard'
  | 'rescue'
  | 'aim'
  | 'supply'
  | 'position'
  | 'counter'
  | 'pursuit'
  | 'disrupt'
  | 'pressure'
  | 'relay'
  | 'reserve'
  | 'outpost'
  | 'intercept'
type Body = 'close' | 'roam' | 'summon' | 'direct' | 'nearby' | 'post' | 'decoy' | 'reborn'
export type PartnerRole = {
  role: string
  title: string
  job: Job
  body: Body
  weight: number
  tags: Tag[]
}
const reaction = 'function.reaction',
  action = 'function.action',
  attack = 'effect.attack'
const defend = 'opposition.defend',
  incoming = 'trigger.on-attack',
  damage = 'trigger.on-damage',
  stamina = 'trigger.on-stamina'
const source = 'restriction.source-only',
  recipient = 'restriction.recipient-only',
  hurt = 'restriction.if-target-wounded'
const initial = 'restriction.if-initial-success',
  miss = 'restriction.if-initial-failure'
const remove = 'effect.remove-boon'
const toOwner = [other, notMe, source]
const toTarget = [other, notMe, recipient]
const bind = (tags: Tag[]) => tags.map((t) => (typeof t === 'string' ? { id: t } : t))
const damageTypes = (p: Purchase) =>
  p.labels.filter((_, i) => lookup(p.bindings[i].id).category === 'Damage')
const names = (p: Purchase) => p.name.replace(/ \d+$/, '')
export function partnerOptions(
  owner: Purchase[],
  seed: number,
  points: number,
  element: string,
  expanded = false
) {
  const r = stream((seed ^ 0xef3972c5) >>> 0)
  // Keep the tactical draw independent of range and charge pricing.
  const alt = stream((seed ^ 0x9584a21b) >>> 0)
  const twist = (base: Tag, variant: Tag) => alt.pick([base, variant])
  const misfortune = (label: string) => x('bane.misfortune-x-universal-or-category', label)
  const daunt = () => twist(hinder('Defend'), misfortune('Defend'))
  const stifle = () => twist(hinder('Attack'), misfortune('Attack'))
  const actor = owner.filter(
    (p) => !p.labels.includes('Shared Only') && !p.labels.includes('No Improvement')
  )
  const knows = (t: string) => actor.some((p) => p.labels.includes(t))
  const shots = actor.filter(
    (p) =>
      p.fn === 'Action' &&
      p.labels.includes('Attack') &&
      !p.labels.includes('Unreactable') &&
      damageTypes(p).includes(element)
  )
  const far = shots.some((p) => p.labels.some((t) => ['Any', '3', '4'].includes(t)))
  const stock = actor
    .flatMap((p) => p.bindings.filter((b) => b.id === 'restriction.use-n-x').map((b) => b.x))
    .find(
      (b): b is string =>
        typeof b === 'string' &&
        actor.some((p) => p.bindings.some((t) => t.z === b || (typeof t.x === 'object' && t.x.z === b)))
    )
  const options: PartnerRole[] = []
  const add = (job: Job, role: string, title: string, body: Body, weight: number, ...tags: Tag[]) => {
    options.push({ job, role, title, body, weight, tags })
  }
  const charges = (...values: number[]) => n('restriction.charges', r.pick(values))
  const cadence = () => (r.draw(2) ? cd : charges(5, 6))
  const reach = far ? at(4) : at(2)
  const repeat = favorInnate(seed, points)
  const defense = knows('Defend') ? 3 : 5
  const relief = knows('Recover') ? 3 : 5
  const respond = [reaction, incoming, defend, free, ...toTarget]
  const strike = [reaction, on(element), attack, free, ...toTarget]
  const rally = [reaction, on(element), grant, free, ...toOwner]
  const backlash = [reaction, damage, attack, free, ...toOwner]
  // Damage interception, cleansing, and taking the hit are different decisions.
  add(
    'guard',
    'Warden',
    'Hold the Crossing',
    'close',
    defense,
    reaction,
    repeat ? damage : incoming,
    defend,
    ...toTarget,
    initial,
    ...(repeat ? ['unique.innate'] : [free, cd]),
    ...at(0)
  )
  add(
    'guard',
    'Bell',
    'Break the Curse',
    'nearby',
    defense,
    ...respond,
    clean,
    charges(4, 5, 6),
    ...at(1)
  )
  add(
    'guard',
    'Bastion',
    'Take My Place',
    'close',
    defense,
    ...respond,
    'unique.interpose',
    initial,
    cadence(),
    ...at(0)
  )
  add(
    'guard',
    'Mantle',
    'Sheltering Fold',
    'close',
    3,
    reaction,
    damage,
    defend,
    grant,
    r.draw(2) ? boost('Defend') : luck('Stamina'),
    free,
    ...toTarget,
    initial,
    cd,
    ...at(0)
  )
  if (actor.some((p) => p.labels.includes('Defend') && !p.labels.includes('Unreactable')))
    add(
      'guard',
      'Scabbard',
      'Catch the Edge',
      'nearby',
      3,
      reaction,
      'trigger.on-defend',
      aid,
      free,
      ...toOwner,
      charges(4, 5),
      ...at(2)
    )
  // Stamina and received Damage also work for owners with Unreactable Attacks.
  add(
    'rescue',
    'Nurse',
    'Morning Balm',
    'close',
    relief,
    reaction,
    stamina,
    heal,
    twist(clean, move),
    free,
    other,
    source,
    recipient,
    hurt,
    charges(3),
    ...at(0)
  )
  add(
    'rescue',
    'Diver',
    'Second Wind',
    'close',
    relief,
    reaction,
    damage,
    heal,
    free,
    ...toTarget,
    success,
    hurt,
    charges(4, 5),
    ...at(0)
  )
  add(
    'rescue',
    'Herbalist',
    'Winter Root',
    'close',
    3,
    reaction,
    damage,
    grant,
    'boon.regenerate',
    free,
    ...toTarget,
    success,
    hurt,
    rest,
    ...at(0)
  )
  add(
    'aim',
    'Chorus',
    'Count the Beats',
    'close',
    3,
    reaction,
    stamina,
    aid,
    free,
    source,
    recipient,
    other,
    charges(4, 5, 6),
    ...at(0)
  )
  add(
    'supply',
    'Standard',
    'Stand Together',
    'direct',
    3,
    action,
    grant,
    twist(luck('Defend'), boost('Defend')),
    boost('Stamina'),
    clean,
    'restriction.others',
    charges(6, 7),
    ...at(2)
  )
  add(
    'position',
    'Ferryman',
    'Break the Current',
    'nearby',
    3,
    reaction,
    damage,
    move,
    heal,
    free,
    ...toTarget,
    success,
    hurt,
    charges(4, 5),
    ...at(1)
  )
  add(
    'position',
    'Skiff',
    'Ride the Wake',
    'direct',
    3,
    action,
    move,
    grant,
    twist(boost('Attack'), luck('Attack')),
    clean,
    'restriction.others',
    charges(6, 7),
    ...at(2)
  )
  // An incoming hit points to its source. The other side of the timing
  // window can punish a miss. Neither requires the owner to land a hit.
  add(
    'counter',
    'Thorn',
    'Answer in Kind',
    'summon',
    4,
    ...backlash,
    hit(element),
    success,
    charges(4, 5),
    ...at(4)
  )
  add('counter', 'Mirror', 'Turn the Blade', 'nearby', 3, ...backlash, hit(element), fail, cd, ...at(4))
  add(
    'counter',
    'Kite',
    'Spoil the Aim',
    'roam',
    3,
    ...backlash,
    stifle(),
    remove,
    initial,
    charges(4, 5),
    ...at(4)
  )
  add(
    'counter',
    'Rook',
    'Watch the Nest',
    'summon',
    3,
    reaction,
    damage,
    attack,
    free,
    other,
    'restriction.if-targeted',
    source,
    hit(element),
    r.draw(2) ? 'bane.immobile' : hinder('Defend'),
    initial,
    charges(4, 5),
    ...at(4)
  )
  // The following responses require a shot of that exact Damage type.
  if (shots.length) {
    add(
      'aim',
      'Guide',
      'Mark the Opening',
      'nearby',
      4,
      reaction,
      on(element),
      aid,
      free,
      ...toTarget,
      far ? charges(4, 5, 6) : cd,
      ...reach
    )
    add(
      'aim',
      'Seer',
      'Bend the Arrow',
      'roam',
      4,
      reaction,
      on(element),
      aid,
      free,
      ...toTarget,
      miss,
      'unique.lucky',
      charges(4, 5),
      ...reach
    )
    add(
      'rescue',
      'Piper',
      'Mending Refrain',
      'nearby',
      relief,
      reaction,
      on(element),
      heal,
      free,
      ...toOwner,
      success,
      hurt,
      cd,
      ...at(2)
    )
    add(
      'supply',
      'Drummer',
      'Steady Rhythm',
      'nearby',
      3,
      ...rally,
      boost('Stamina'),
      luck('Defend'),
      success,
      cadence(),
      ...at(2)
    )
    add(
      'supply',
      'Censer',
      'Shake the Ash',
      'summon',
      3,
      ...rally,
      clean,
      twist(luck('Attack'), boost('Attack')),
      fail,
      cd,
      ...at(2)
    )
    add(
      'pursuit',
      'Hound',
      'Take the Trail',
      'nearby',
      4,
      ...strike,
      hit(element),
      fail,
      charges(6, 7),
      ...reach
    )
    add(
      'pursuit',
      'Adder',
      'Slow Venom',
      'summon',
      3,
      ...strike,
      twist(recur(element), { id: 'bane.delayed-n-x', n: 1, x: recur(element) }),
      success,
      charges(6, 7),
      ...reach
    )
    add(
      'pursuit',
      'Lantern',
      'Find the Seam',
      'nearby',
      3,
      ...strike,
      x('bane.amplify-x', element),
      daunt(),
      initial,
      cadence(),
      ...reach
    )
    add(
      'disrupt',
      'Moth',
      'Scatter Dust',
      'roam',
      3,
      ...strike,
      'bane.blind',
      success,
      charges(4, 5),
      ...reach
    )
    add(
      'disrupt',
      'Magpie',
      'Pluck the Thread',
      'roam',
      3,
      ...strike,
      remove,
      twist(hinder('Stamina'), hinder('Attack')),
      cadence(),
      ...reach
    )
    add(
      'disrupt',
      'Siren',
      'Follow the Song',
      'summon',
      3,
      ...strike,
      x('bane.compel-x', r.pick(['Follow the Lights', 'Chase a Shadow'])),
      success,
      charges(3, 4),
      ...reach
    )
    add(
      'position',
      'Heron',
      'Hook and Haul',
      'roam',
      3,
      ...strike,
      move,
      twist('bane.immobile', hinder('Attack')),
      success,
      cadence(),
      ...reach
    )
  }
  // Only copy an existing, spendable, named reserve onto its owner.
  if (stock)
    add(
      'supply',
      'Keeper',
      'Fill the Stores',
      'direct',
      10,
      action,
      grant,
      { id: 'boon.z-boon', z: stock },
      boost('Stamina'),
      'restriction.others',
      ...at(2)
    )
  // Direct Actions are paid from the Independent's own AP. Each either
  // creates an opening, changes position, or supplies a different payoff.
  add(
    'pressure',
    'Sapper',
    'Crack the Shell',
    'direct',
    4,
    action,
    attack,
    x('bane.amplify-x', element),
    daunt(),
    remove,
    charges(5, 6),
    ...at(4)
  )
  add(
    'pressure',
    'Spinner',
    'Silken Snare',
    'direct',
    3,
    action,
    attack,
    'bane.immobile',
    recur(element),
    charges(5, 6),
    ...at(3)
  )
  add(
    'disrupt',
    'Chanter',
    'Drown the Shout',
    'direct',
    3,
    action,
    attack,
    stifle(),
    twist(hinder('Stamina'), misfortune('Stamina')),
    charges(5, 6),
    ...at(3)
  )
  add(
    'pressure',
    'Harrier',
    'Chase the Wounded',
    'direct',
    4,
    action,
    attack,
    hit(element),
    hurt,
    twist('bane.immobile', hinder('Attack')),
    charges(5, 6),
    ...at(4)
  )
  add(
    'rescue',
    'Tender',
    'Field Dressing',
    'direct',
    3,
    action,
    heal,
    twist(clean, move),
    hurt,
    charges(4, 5, 6),
    ...at(2)
  )
  if (expanded) {
    const live = (label: string) =>
      actor.some(
        (p) =>
          ['Action', 'Reaction'].includes(p.fn) &&
          p.labels.includes(label) &&
          !p.labels.includes('Unreactable')
      )
    const defendRoll = 'trigger.on-defend'
    // Earn the exact reserve a real owner purchase spends. A blocked shot
    // still has value, and guarding creates a different way to charge up.
    if (stock) {
      const token = { id: 'boon.z-boon', z: stock }
      if (shots.length)
        add(
          'reserve',
          'Spool',
          'Salvage the Shot',
          'close',
          9,
          ...rally,
          token,
          luck('Attack'),
          fail,
          cd,
          ...at(0)
        )
      if (live('Defend'))
        add(
          'reserve',
          'Dynamo',
          'Bank the Impact',
          'nearby',
          9,
          reaction,
          defendRoll,
          grant,
          token,
          boost('Stamina'),
          free,
          ...toOwner,
          success,
          charges(4, 5),
          ...at(1)
        )
    }
    // A shield can turn into a counteroffensive or a second chance to recover.
    if (live('Defend')) {
      add(
        'relay',
        'Bugler',
        'Sound the Return',
        'close',
        4,
        reaction,
        defendRoll,
        grant,
        twist(boost('Attack'), luck('Attack')),
        free,
        ...toOwner,
        success,
        cd,
        ...at(0)
      )
      add(
        'relay',
        'Stitcher',
        'Stitch the Gap',
        'nearby',
        4,
        reaction,
        defendRoll,
        heal,
        clean,
        free,
        ...toOwner,
        hurt,
        charges(3, 4),
        ...at(2)
      )
    }
    if (live('Recover'))
      add(
        'relay',
        'Cradle',
        'Shelter the Mended',
        'nearby',
        5,
        reaction,
        'trigger.on-recover',
        grant,
        twist(luck('Defend'), boost('Defend')),
        clean,
        free,
        ...toTarget,
        success,
        charges(4, 5),
        ...at(2)
      )
    if (live('Bolster'))
      add(
        'relay',
        'Shuttle',
        'Ride the Blessing',
        'nearby',
        5,
        reaction,
        'trigger.on-boon',
        move,
        clean,
        grant,
        boost('Stamina'),
        free,
        ...toTarget,
        success,
        charges(4, 5),
        ...at(2)
      )
    add(
      'rescue',
      'Sieve',
      'Wash Out the Hex',
      'close',
      3,
      reaction,
      'trigger.on-bane',
      clean,
      grant,
      twist(luck('Defend'), boost('Defend')),
      free,
      ...toTarget,
      success,
      charges(5, 6),
      ...at(0)
    )
    // Oppose the defender only on a promising roll. Never spend the owner's AP.
    if (shots.some((p) => !p.labels.includes('Undefendable')))
      add(
        'disrupt',
        'Lockpick',
        'Pick the Guard',
        'roam',
        3,
        reaction,
        defendRoll,
        'opposition.oppose',
        free,
        ...toOwner,
        initial,
        charges(4, 5),
        ...reach
      )
    // Fixed emplacements must cover a lane on deployment. A forward
    // battery works at close range even when the owner stays back.
    if (shots.length)
      add(
        'outpost',
        'Ballista',
        'Pin to the Bank',
        'post',
        4,
        ...strike,
        hit(element),
        'bane.immobile',
        initial,
        charges(4, 5),
        ...at(2)
      )
    add(
      'outpost',
      'Palisade',
      'Hold the Ford',
      'post',
      4,
      ...respond,
      move,
      initial,
      charges(4, 5),
      ...at(1)
    )
    // Summon is never a trigger. Transfer a hit using Interpose, then
    // repair at scene end, or on redeployment for the more expensive form.
    if (points >= 125)
      add(
        'intercept',
        'Effigy',
        'Borrow My Shell',
        'decoy',
        4,
        ...respond,
        'unique.interpose',
        clean,
        initial,
        charges(3, 4),
        ...at(1)
      )
    if (points >= 175)
      add(
        'intercept',
        'Firebird',
        'Ashen Exchange',
        'reborn',
        4,
        ...respond,
        'unique.interpose',
        move,
        initial,
        charges(3, 4),
        ...at(1)
      )
    add(
      'position',
      'Drover',
      'Drive Them Back',
      'direct',
      4,
      action,
      attack,
      move,
      twist(hinder('Defend'), x('bane.amplify-x', element)),
      charges(5, 6),
      ...at(3)
    )
    add(
      'supply',
      'Veil',
      'Hide the Trail',
      'direct',
      4,
      action,
      grant,
      'boon.hidden',
      n('unique.n-targets', 2),
      charges(3, 4),
      ...at(2)
    )
  }
  return options
}

const directed = [n('independent.autonomous-n', 1), 'independent.self-directed']
function bodyTags(entry: PartnerRole, points: number, seed: number): Tag[] {
  const form = entry.body
  const r = stream((seed ^ 0xd737c51b) >>> 0)
  if (form === 'post') return ['independent.detached', 'independent.stationary']
  if (form === 'decoy') return ['independent.summon', 'independent.reset']
  if (form === 'reborn') return ['independent.summon', 'independent.reset', 'independent.revive']
  if (form === 'close') return ['independent.anchored']
  if (form === 'roam') return ['independent.detached']
  if (form === 'summon') return ['independent.summon']
  if (form === 'direct') {
    // A single successful dressing can leave no wounded target.
    // Spend those points on durability for this job.
    if (points >= 175 && r.draw(4) === 0 && entry.job !== 'rescue')
      return [n('independent.autonomous-n', 2), 'independent.self-directed']
    return r.draw(2) ? directed : [...directed, 'independent.anchored']
  }
  return []
}

export function makeResponse(entry: PartnerRole, points: number) {
  return compile(entry.title, points, bind(entry.tags), { independent: true })
}
export function makeBody(
  name: string,
  entry: PartnerRole,
  points: number,
  seed: number,
  reward: boolean
) {
  return compile(name, points, bind(['function.independent', ...bodyTags(entry, points, seed)]), {
    purpose: reward ? 'Reward' : 'Skill',
  })
}

// Preserve the original identity and shared purchases. Each alternative
// connects to that owner's shot, shared school, or existing defensive plan.
const styles: Record<string, string[]> = {
  Wisp: ['Seer', 'Lantern', 'Sapper'],
  Flicker: ['Seer', 'Chorus', 'Magpie', 'Sapper'],
  Latch: ['Bastion', 'Mantle', 'Standard'],
  Echo: ['Nurse', 'Ferryman', 'Tender'],
  Patter: ['Chorus', 'Censer', 'Standard'],
  Hitch: ['Skiff', 'Diver', 'Heron'],
  Rattle: ['Nurse', 'Herbalist', 'Tender'],
  Crest: ['Bastion', 'Bell', 'Skiff'],
}
const additions: Record<string, string[]> = {
  Wisp: ['Lockpick', 'Ballista'],
  Flicker: ['Lockpick', 'Drover'],
  Latch: ['Palisade', 'Bugler'],
  Echo: ['Stitcher', 'Sieve'],
  Patter: ['Bugler', 'Veil'],
  Hitch: ['Palisade', 'Drover'],
  Rattle: ['Stitcher', 'Sieve'],
  Crest: ['Palisade', 'Bugler'],
}
export function varyPartner(
  seed: number,
  name: string,
  base: Purchase,
  owner: Purchase[],
  expanded = false
) {
  const stylesFor = expanded && styles[name] ? [...styles[name], ...additions[name]] : styles[name]
  const r = stream((seed ^ 0x51c672d1) >>> 0)
  if (!stylesFor || r.draw(3) === 0) return base
  const element = damageTypes(owner.find((p) => p.fn === 'Action' && p.labels.includes('Attack'))!)[0]
  const options = partnerOptions(owner, seed, 100, element, expanded).filter((p) =>
    stylesFor.includes(p.role)
  )
  const pick = r.pick(options)
  const index = owner.findIndex((p) => p.fn === 'Independent' && p.name === name)
  if (pick.body === 'direct' || pick.body === 'close' || pick.body === 'post')
    owner[index] = makeBody(name, pick, 100, seed, false)
  const response = makeResponse(pick, 100)
  // Keep a dedicated Shared specialist on the partner's actual school.
  // Only swap within the same price band when the old school has no user.
  for (const [was, now] of [
    ['Support', 'Attack'],
    ...(expanded
      ? [
          ['Support', 'Oppose'],
          ['Move', 'Bolster'],
        ]
      : []),
    ['Bolster', 'Support'],
  ]) {
    if (!response.labels.includes(now) || owner.some((p) => p.labels.includes(was))) continue
    for (const [i, p] of owner.entries()) {
      if (p.fn !== 'Passive' || !p.labels.includes('Shared') || !p.bindings.some((t) => t.x === was))
        continue
      const tags = p.bindings.map((t) => (t.x === was ? { ...t, x: now } : t))
      owner[i] = compile(p.name, p.points, tags, { context: { independents: [name] } })
    }
  }
  return response
}

export function newPartner(
  owner: Purchase[],
  seed: number,
  points: number,
  element: string,
  image: string,
  fresh: (n: string) => string,
  otherThan?: Purchase,
  owned: Purchase[] = [],
  expanded = false
) {
  const options = partnerOptions(owner, seed, points, element, expanded)
  const previous = otherThan && options.find((p) => p.title === names(otherThan))?.job
  const existing = new Set([...owner, ...owned].map(names))
  const alternatives = options.filter((p) => p.job !== previous)
  const freshRoles = alternatives.filter((p) => !existing.has(p.title))
  const choices = freshRoles.length ? freshRoles : alternatives
  const r = stream((seed ^ 0xfd423e71) >>> 0)
  let roll = r.draw(choices.reduce((total, p) => total + p.weight, 0))
  const pick = choices.find((p) => (roll -= p.weight) < 0)!
  const skill = makeResponse(pick, points)
  skill.name = fresh(skill.name)
  const body = makeBody(fresh(image + ' ' + pick.role), pick, points, seed, true)
  return { body, skill }
}

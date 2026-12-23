// Review 55. Journey v15 and later use archetype-specific progression.
// A seed fixes the creature's affinities, starting technique and growth order.
// The rank only pays for more of the plan and reprices it under SRD creation.
import { generateEnemy } from '../enemy.ts'
import type { EnemyPackage } from '../creation.ts'
import { compile, stream, type Purchase } from '../construction.ts'
import { priceTags, type Binding } from '../library.ts'
import { concrete } from '../bindings.ts'
import { varyKit, type LegacyPool } from './variation.ts'
import { lineages, type Plan, type Thread } from './lineages.ts'
import {
  at,
  boost,
  cd,
  clean,
  edge,
  focus,
  free,
  grant,
  heal,
  hide,
  hinder,
  hurt,
  luck,
  move,
  n,
  notMe,
  on,
  other,
  own,
  quick,
  recur,
  rest,
  self,
  success,
  fail,
  x,
  type Tag,
} from './kit.ts'
const action = 'function.action',
  reaction = 'function.reaction',
  passive = 'function.passive'
const aid = 'effect.support',
  strip = 'effect.remove-boon',
  attack = 'effect.attack'
const tough = 'boon.reduce-bane',
  hold = 'boon.reduce-remove-boon',
  regen = 'boon.regenerate'
const lucky = 'unique.lucky',
  multi = 'unique.multiremoval',
  source = 'restriction.source-only'
const recipient = 'restriction.recipient-only',
  targeted = 'restriction.if-targeted'
const defend = 'opposition.defend',
  oppose = 'opposition.oppose'
const onHit = 'trigger.on-damage',
  onCast = 'trigger.on-attack',
  onBlock = 'trigger.on-defend',
  onStep = 'trigger.on-move',
  onBane = 'trigger.on-bane',
  onBreath = 'trigger.on-stamina'
const early = (v: number) => n('restriction.under-n-10-wounded', v)
const late = (v: number) => n('restriction.over-n-10-wounded', v)
const charges = (v: number) => n('restriction.charges', v)
const tag = (t: Tag): Binding => (typeof t === 'string' ? { id: t } : t)
const has = (kit: Purchase[], label: string) => kit.some((p) => p.labels.includes(label))
const key = (tags: Binding[]) =>
  tags
    .map((b) => JSON.stringify([b.id, b.x, b.n]))
    .sort()
    .join('/')
const typeOf = (p: Purchase) => p.labels[p.bindings.findIndex((b) => b.id.startsWith('damage.'))]
const resist = (t: string) => x('boon.reduce-x', t)
const train = (t: string) => x('boon.boost-x-function', t)
const favor = (t: string) => x('boon.fortune-x-function', t)

// Keep a Defend if a defining move actually needs it. Other lineages may
// replace that purchase entirely, including the support that formerly paid for it.
function opening(plan: Plan, kit: Purchase[], bp: number, seed: number) {
  const [word, shelter, primary] = lineages[plan]
  const r = stream((seed ^ 0x55405f01) >>> 0)
  const [main, stance, guard, trick] = kit
  const type = typeOf(main)
  // Reserve the last Zone of range until the signature can afford it.
  // Keep the defining rider and reliable close coverage at every rank.
  if (bp === 100 && main.total! < 40) {
    let tags = main.bindings
    for (const range of ['range.distance-3', 'range.distance-2']) {
      if (bp - priceTags(tags.map(concrete)) >= 40) break
      tags = tags.filter((b) => b.id !== range)
    }
    kit[0] = compile(main.name, bp, tags)
  }
  const replace =
    guard.labels.includes('Defend') &&
    !trick.labels.includes('On Defend') &&
    shelter !== 'guard' &&
    r.draw(4) !== 0
  if (replace) {
    const reserve: Record<Exclude<typeof shelter, 'guard'>, [string, ...Tag[]]> = {
      shell: ['Plates', passive, boost('Health'), tough, resist(type)],
      mist: ['Haze', passive, hide, hold, early(r.pick([6, 7, 8]))],
      escape: ['Sidestep', reaction, onCast, other, self, free, move, grant, hide, cd],
      renew: ['Roots', passive, regen, hurt, hold],
      mend: ['Poultice', reaction, onHit, other, self, free, success, heal, clean, hurt, rest],
    }
    const [label, ...tags] = reserve[shelter]
    kit[2] = compile(word + ' ' + label, bp, tags.map(tag))
  }
  // Route the more expensive secondary support through the actual trick.
  // Shieldless builds can invest in a different roll or in surviving a hit.
  const route = kit.filter((p) => p !== stance)
  const effects = ['Recover', 'Support', 'Defend', 'Move', 'Bolster', 'Remove Boon', 'Remove Bane']
  const priority = effects.filter((s) => trick.labels.includes(s) && trick.fn !== 'Passive')
  const targets = [
    ...new Set([...priority, ...effects.filter((s) => has(route, s) && !priority.includes(s))]),
  ]
  const boons: Binding[] = [focus(type)]
  const grantOnce = (b: Binding) => {
    if (
      !boons.some((t) => t.id === b.id && t.x === b.x) &&
      !route.some((p) => p.fn === 'Passive' && p.bindings.some((t) => t.id === b.id && t.x === b.x))
    )
      boons.push(b)
  }
  // Pay for precision on long shots, recurring cuts and counters. Sometimes
  // the stronger use of BP is a more reliable guard or a better escape.
  if (main.total! - (bp - 100) < 70 || has([trick], 'Attack') || r.draw(3) !== 0) grantOnce(edge(type))
  const support = targets[0]
  if (support) grantOnce(boost(support))
  if (targets.includes('Defend')) grantOnce(boost('Defend'))
  if (replace && shelter !== 'shell' && !has(route, 'Boost Health')) grantOnce(boost('Health'))
  if (primary === 'tempo' && !has(route, 'Boost Initiative') && r.draw(2)) grantOnce(luck('Stamina'))
  else if (support && r.draw(2)) grantOnce(luck(support))
  else if (targets[1]) grantOnce(boost(targets[1]))
  else if (!support) grantOnce(edge(type))
  // Gambit's fourth purchase is a counter, not a source of Support.
  if (plan === 'Gambit') grantOnce(tag(quick))
  kit[1] = compile(stance.name, bp, [{ id: passive }, ...boons])
  // Some creatures combine precision and protection in one passive.
  // That frees a purchase to express their preferred state even at 100 BP.
  if (replace && kit[2].fn === 'Passive' && r.draw(2)) {
    const protection =
      shelter === 'shell' ? boost('Health') : shelter === 'renew' ? tag(regen) : tag(hide)
    const bonuses = [focus(type), edge(type), protection]
    if (priority[0]) bonuses.push(boost(priority[0]))
    kit[1] = compile(stance.name, bp, [tag(passive), ...bonuses])
    kit.splice(2, 1)
  }
  varyKit(seed, kit, [], {}, kit.length)
  // A moving guard may have supplied the only Move roll, and a former
  // block may have received Fortune. Rebind these to the surviving roll.
  for (const [i, p] of kit.entries()) {
    const broken = (b: Binding) =>
      ['Defend', 'Move'].includes(String(b.x)) && b.id.startsWith('boon.') && !has(kit, String(b.x))
    let tags = p.bindings
    if (tags.some(broken)) {
      tags = tags.filter((b) => !broken(b))
      const forWhom = p.labels.includes('Bolster') ? luck('Bolster') : favor('Action')
      if (!tags.some((b) => key([b]) === key([forWhom]))) tags = [...tags, forWhom]
    }
    // A failed initial roll is impossible unopposed above 99. Preserve
    // the second try for lower totals, save it for a wounded rally later.
    if (
      p.labels.includes('If Initial Failure') &&
      p.labels.includes('Support') &&
      (p.labels.includes('On Stamina') ? bp >= 175 : main.total! >= 100)
    ) {
      tags = [...tags.filter((b) => b.id !== 'restriction.if-initial-failure'), late(5), tag(lucky)]
    }
    if (tags !== p.bindings) kit[i] = compile(p.name, bp, tags)
  }
}

type Option = {
  name: string
  family: Thread[]
  group: string
  tags: Binding[]
  needs?: string
  priority: number
}
function techniques(plan: Plan, core: Purchase[], seed: number) {
  const [word, , ...threads] = lineages[plan]
  const themes: Thread[] = threads
  const r = stream((seed ^ 0x55deca11) >>> 0)
  const main = core[0],
    type = typeOf(main),
    damage = main.bindings.find((t) => t.id.startsWith('damage.'))!
  const long = main.labels.includes('Any') || main.labels.includes('3')
  const close = at(1),
    reach = at(long ? 3 : 2)
  const under = early(r.pick([4, 5, 6, 7])),
    over = late(r.pick([3, 4, 5, 6]))
  const recovery = r.pick([cd, rest]),
    window = r.pick([cd, rest, charges(5)])
  const benefit = r.pick([lucky, clean])
  const list: Option[] = []
  const follows = (...values: Thread[]) => values.some((v) => themes.includes(v))
  // Removing a Bane and disappearing are identities, not default riders.
  // The core may itself supply either, but only relevant lines develop them.
  const mist = follows('veil') || themes[0] === 'pounce'
  const clears = follows('shed') || themes[0] === 'mend'
  const tonic = follows('drain', 'mend')
  const resists = follows('shell', 'vow', 'shed')
  const wardType = long ? 'Blind' : 'Immobile'
  const imprint = core[0].bindings.find((b) => b.id.startsWith('bane.') && !b.id.includes('delayed'))
  const use = (v: string) => ({ id: 'restriction.use-n-x', x: v, n: r.pick([2, 3, 4]) })
  const flair = themes[0] === 'stride' || themes[0] === 'pounce' ? favor('Action') : train('Reaction')
  function offer(family: Thread[], name: string, group: string, tags: Tag[], needs?: string) {
    const match = family.filter((t) => themes.includes(t))
    if (!match.length) return
    // A thematic cue is a preference, never a compulsory slot. Choose
    // independent growth orders even for two members of the same lineage.
    if (tags.includes(heal) && !tonic) return
    if (tags.includes(regen) && !tonic) return
    if (tags.includes(clean) && !clears) {
      if (tags.includes(multi) || !tags.some((t) => [move, grant, heal, defend].includes(String(t))))
        return
      tags = tags.map((t) => (t === clean ? lucky : t))
    }
    if (tags.includes(hide) && !mist) {
      if (tags.includes(passive)) return
      tags = tags.map((t) => (t === hide ? flair : t))
    }
    if (tags.includes(tough) && !resists) {
      if (tags.includes(passive)) return
      tags = tags.flatMap((t) => (t === tough ? [resist(wardType), favor('Reaction')] : [t]))
    }
    if (tags.includes(strip) && !follows('strip') && themes[0] !== 'duel' && themes[0] !== 'bleed')
      return
    // Punishing a runner or a cleansing opponent is a disruption tactic.
    // Keep the same affinity requirement for an intercept and an Oppose.
    const interrupt =
      tags.includes(oppose) ||
      (tags.includes(other) && (tags.includes(onStep) || tags.includes('trigger.on-remove-bane')))
    if (
      interrupt &&
      !['hex', 'duel', 'bind', 'strip', 'aim', 'vow'].includes(themes[0]) &&
      !follows('hex')
    )
      return
    if (
      tags.includes(aid) &&
      !follows('tempo', 'duel', 'vow', 'aim') &&
      !has(core, 'Support') &&
      themes[0] !== 'bind'
    )
      return
    const weight = match.reduce((sum, t) => sum + [7, 4, 3, 2][themes.indexOf(t)], 0)
    const priority = (r.draw(10000) + 1) / weight
    const bindings = tags.map(tag)
    const price = priceTags(bindings.map(concrete))
    if (price < 0 && !tags.includes(passive) && !tags.includes(lucky)) bindings.push(tag(lucky))
    list.push({ name: word + ' ' + name, family, group, tags: bindings, needs, priority })
  }
  const selfOn = (trigger: Tag, ...effects: Tag[]): Tag[] => [
    reaction,
    trigger,
    own,
    free,
    self,
    ...effects,
  ]
  const answer = (trigger: Tag, ...effects: Tag[]): Tag[] => [
    reaction,
    trigger,
    other,
    free,
    self,
    ...effects,
  ]
  const after = (...effects: Tag[]) => selfOn(on(type), notMe, success, ...effects)
  const block = (...effects: Tag[]) => selfOn(onBlock, success, ...effects)
  const foe = (trigger: Tag, ...effects: Tag[]): Tag[] => [
    reaction,
    trigger,
    other,
    source,
    free,
    ...effects,
  ]
  const dispel = (...effects: Tag[]): Tag[] => [
    reaction,
    on(type),
    own,
    free,
    success,
    notMe,
    recipient,
    strip,
    ...effects,
    ...at(4),
  ]
  const guard = (...effects: Tag[]) => answer(onCast, defend, ...effects)
  const ward = (...effects: Tag[]): Tag[] => [passive, ...effects]
  const wind = (...effects: Tag[]) => selfOn(onBreath, success, ...effects)
  const boostRoll = (t: string) => (r.draw(2) ? boost(t) : luck(t))
  // Position. Some pursuers lock a runner down, others chase, punish a
  // retreat, disappear after landing a hit or gamble on closing the gap.
  // A normal step has a success event but no roll to Oppose. Intercept
  // with a short snare or take cover before the runner's next action.
  offer(
    ['bind', 'pounce'],
    'Tripwire',
    'intercept',
    foe(onStep, success, attack, damage, 'bane.immobile', ...reach, window)
  )
  offer(['bind', 'hex'], 'Knot', 'rescue', answer(onBane, success, clean, grant, tough, rest))
  offer(
    ['bind', 'bleed'],
    'Barbs',
    'ambush',
    foe(onCast, targeted, attack, damage, ...close, 'bane.immobile', cd)
  )
  offer(['bind', 'stride'], 'Tether', 'pursuit', answer(onHit, success, move, grant, hide, cd))
  offer(['bind', 'shell'], 'Ballast', 'anchor', ward(tough, resist('Immobile'), hold))
  offer(['stride', 'pounce'], 'Dash', 'pursuit', selfOn(onStep, success, grant, hide, clean, cd))
  offer(['stride', 'aim'], 'Crosswind', 'escape', after(move, grant, tough, benefit))
  offer(
    ['stride', 'veil'],
    'Slipstream',
    'shed',
    selfOn(onStep, success, grant, boost('Move'), tough, clean, rest)
  )
  offer(
    ['stride', 'tempo'],
    'Tailwind',
    'flow',
    selfOn(onStep, success, grant, boostRoll('Stamina'), hold, lucky, cd)
  )
  offer(['stride', 'drain'], 'Circuit', 'patch', selfOn(onStep, success, hurt, heal, clean, recovery))
  offer(['pounce', 'veil'], 'Prowl', 'cover', ward(hide, under, hold))
  offer(['pounce', 'aim'], 'First Light', 'start', ward(quick, under, train('Action'), resist('Blind')))
  offer(
    ['pounce', 'duel'],
    'Snap',
    'ambush',
    foe(onCast, targeted, attack, damage, ...close, under, strip, cd)
  )
  offer(['pounce', 'flare'], 'Rake', 'ambush', [
    action,
    attack,
    damage,
    ...close,
    over,
    hinder('Defend'),
    recur(type),
    rest,
  ])
  // Damage over time, stolen protection and payoffs for a successful mark.
  offer(['bleed', 'drain'], 'Leech', 'feed', after(heal, hurt, benefit, recovery))
  offer(
    ['bleed', 'flare'],
    'Kindling',
    'wax',
    after(grant, 'boon.amplify-boon', clean, hold, cd),
    'Bolster'
  )
  offer(['bleed', 'strip'], 'Flense', 'peel', dispel(lucky, cd))
  offer(
    ['bleed', 'hex'],
    'Irritant',
    'interfere',
    foe('trigger.on-remove-bane', success, attack, damage, ...reach, cd)
  )
  offer(
    ['bleed', 'bind', 'hex'],
    'Thicket',
    'press',
    selfOn(onBane, success, notMe, grant, hide, hold, cd),
    'Bane'
  )
  offer(['strip', 'hex'], 'Disenchant', 'peel', dispel(multi, window))
  offer(
    ['strip', 'aim'],
    'Ricochet',
    'stripHit',
    selfOn('trigger.on-remove-boon', success, notMe, grant, hide, move, cd),
    'Remove Boon'
  )
  offer(
    ['strip', 'drain'],
    'Plunder',
    'stripHit',
    selfOn('trigger.on-remove-boon', success, notMe, heal, hurt, clean, cd),
    'Remove Boon'
  )
  offer(['strip', 'vow'], 'Tithe', 'theft', foe('trigger.on-boon', strip, multi, success, ...reach, cd))
  offer(['strip', 'bind'], 'Pry', 'scour', foe(onCast, targeted, strip, ...reach, cd))
  offer(['hex', 'vow'], 'Silence', 'intercept', foe('trigger.on-support', oppose, ...at(4), window))
  offer(['hex', 'drain'], 'Wither', 'interfere', foe('trigger.on-recover', oppose, ...reach, window))
  offer(['hex', 'aim'], 'Blind Spot', 'mask', ward(resist('Blind'), tough, under))
  // Warding and Molting. A successful Defend, a broken guard and an actual
  // wound are separate events. Require a real shield for either parry branch.
  offer(
    ['shell', 'duel'],
    'Return',
    'ambush',
    selfOn(onBlock, success, 'unique.dynamic', attack, damage, ...close, rest).filter((t) => t !== self),
    'Defend'
  )
  offer(['shell', 'vow'], 'Rampart', 'brace', block(grant, tough, hold, rest), 'Defend')
  offer(['shell', 'shed'], 'Outer Layer', 'armor', ward(boost('Health'), resist(type), hold))
  offer(['shell', 'bind'], 'Bulwark', 'guard', guard(clean, grant, resist('Immobile'), rest))
  offer(['shell', 'mend'], 'Mortar', 'mend', block(heal, hurt, benefit, recovery), 'Defend')
  offer(['duel', 'veil'], 'Feint', 'brace', selfOn(onBlock, fail, grant, hide, move, cd), 'Defend')
  offer(['duel', 'aim'], 'Precision', 'aim', ward(favor('Reaction'), resist('Blind'), over), 'Reaction')
  offer(
    ['duel', 'vow'],
    'Oath',
    'answer',
    answer(onHit, success, grant, tough, boostRoll('Defend'), rest),
    'Defend'
  )
  offer(['duel', 'strip'], 'Disarm', 'scour', foe(onCast, targeted, strip, multi, ...close, cd))
  offer(['shed', 'veil'], 'Castoff', 'rescue', answer(onBane, success, clean, multi, move, lucky, cd))
  offer(['shed', 'mend'], 'New Skin', 'shed', answer(onHit, success, clean, grant, regen, hold, rest))
  offer(['shed', 'flare'], 'Split Seam', 'armor', ward(over, hide, tough))
  offer(['shed', 'vow'], 'Purify', 'veil', wind(clean, multi, grant, tough, rest))
  offer(
    ['shed', 'stride'],
    'Slough',
    'shake',
    selfOn('trigger.on-remove-bane', success, grant, hide, move, cd),
    'Remove Bane'
  )
  offer(
    ['shed', 'drain'],
    'Second Skin',
    'anchor',
    ward('boon.amplify-remove-bane', hold, boostRoll('Remove Bane')),
    'Remove Bane'
  )
  // Sustain is a style choice. Distinct body states and resources leave gaps.
  offer(['mend', 'bleed'], 'Garden', 'bloom', ward(regen, hurt, hold))
  offer(['mend', 'drain'], 'Salve', 'patch', [action, 'range.self', heal, clean, multi, over, rest])
  offer(['mend', 'vow'], 'Resolve', 'mend', wind(heal, hurt, clean, rest))
  offer(
    ['mend', 'veil'],
    'Refuge',
    'shelter',
    selfOn('trigger.on-recover', success, grant, hide, hold, cd),
    'Recover'
  )
  offer(
    ['mend', 'drain'],
    'Deep Well',
    'heart',
    ward('boon.amplify-recover', boostRoll('Recover'), hurt),
    'Recover'
  )
  offer(['drain', 'veil'], 'Consolation', 'feed', selfOn(on(type), notMe, fail, heal, clean, hurt, rest))
  offer(['drain', 'flare'], 'Ration', 'patch', answer(onHit, success, heal, clean, late(6), charges(3)))
  offer(['veil', 'tempo'], 'Afterimage', 'cover', selfOn(on(type), notMe, fail, grant, hide, clean, cd))
  offer(['veil', 'hex'], 'Cloak', 'press', after(grant, hide, hold, cd))
  offer(['veil', 'aim'], 'Smoke', 'guard', guard(move, grant, resist('Blind'), cd))
  // Tempo is optional and never buys both opening initiative and Stamina.
  offer(['tempo', 'vow'], 'Upbeat', 'breath', selfOn(onBreath, aid, 'restriction.if-initial-failure'))
  offer(
    ['tempo', 'duel'],
    'Syncopation',
    'sync',
    selfOn(onCast, aid, notMe, 'restriction.if-initial-failure', cd)
  )
  offer(['tempo', 'flare'], 'Fever', 'start', ward(over, boostRoll('Stamina'), favor('Action')))
  offer(['tempo', 'pounce'], 'Pulse', 'flow', wind(grant, hide, clean, rest))
  offer(
    ['tempo', 'mend'],
    'Reprise',
    'recovery',
    selfOn('trigger.on-recover', aid, hurt, rest),
    'Recover'
  )
  offer(['vow', 'aim'], 'Vigil', 'rescue', answer(onHit, success, clean, grant, tough, hold, rest))
  offer(
    ['vow', 'flare'],
    'Overture',
    'wax',
    selfOn('trigger.on-boon', success, clean, grant, hide, cd),
    'Bolster'
  )
  offer(['flare', 'aim'], 'Backdraft', 'heat', after(grant, tough, hold, rest))
  offer(['flare', 'hex'], 'Heat Haze', 'combust', answer(onHit, success, grant, hide, clean, rest))
  offer(['aim', 'flare'], 'Focus', 'sync', selfOn(on(type), aid, notMe, over, lucky, cd))
  offer(
    ['aim', 'strip'],
    'Opening',
    'draw',
    ward(resist('Blind'), boostRoll('Remove Boon'), hold),
    'Remove Boon'
  )
  // The signature can supply the exact condition required by its sequel.
  if (imprint) {
    const marked = x('restriction.if-recipient-x', imprint)
    offer(themes, 'Follow Through', 'sync', selfOn(onCast, aid, notMe, marked, lucky, cd))
    offer(
      ['bind', 'hex', 'bleed', 'drain'],
      'Recoil',
      'recoil',
      foe(onCast, targeted, x('restriction.if-source-x', imprint), attack, damage, ...reach, cd)
    )
    offer(
      ['pounce', 'stride', 'flare', 'aim'],
      'Pressure',
      'mark',
      selfOn(on(type), success, notMe, marked, grant, train('Reaction'), hold, lucky)
    )
  }
  // Spend part of an existing Boon. Never put a cost on the repeatable Attack.
  offer(
    ['veil', 'pounce'],
    'False Trail',
    'cash',
    foe(onCast, targeted, use('Hidden'), attack, damage, ...close, 'bane.blind', rest),
    'Hidden'
  )
  offer(
    ['veil', 'stride'],
    'Refraction',
    'cash',
    selfOn(onCast, aid, notMe, use('Hidden'), lucky),
    'Hidden'
  )
  offer(
    ['shell', 'vow', 'shed'],
    'Brace',
    'cash',
    guard(use('Reduce Bane'), lucky, grant, resist(type)),
    'Reduce Bane'
  )
  offer(
    ['mend', 'drain'],
    'Graft',
    'cash',
    answer(onHit, success, use('Regenerate'), heal, hurt, benefit, cd),
    'Regenerate'
  )
  // Disruptions vary with the creature's strategy. Timing, payment and
  // range are different from the unconditional strike even on a second hit.
  offer(['aim', 'strip'], 'Pinpoint', 'aim', ward(under, train('Action'), resist('Blind')))
  offer(['aim', 'flare'], 'Parallax', 'shot', [
    action,
    attack,
    damage,
    ...close,
    'bane.blind',
    over,
    rest,
    'unique.unreducable',
  ])
  offer(['bind', 'hex'], 'Clamp', 'hold', foe('trigger.on-remove', oppose, ...close, window))
  offer(['tempo', 'vow'], 'Count In', 'breath', selfOn(onBreath, aid, over, lucky))
  offer(
    ['stride', 'pounce'],
    'Launch',
    'dash',
    selfOn(onStep, success, grant, focus(type), edge(type), lucky)
  )
  offer(['strip', 'hex'], 'Backwash', 'backwash', foe('trigger.on-remove-boon', oppose, ...reach, rest))
  offer(
    ['duel', 'shell'],
    'Quillon',
    'riposte',
    selfOn(onBlock, aid, 'restriction.if-initial-failure', lucky),
    'Defend'
  )
  offer(['flare', 'bleed'], 'Flare', 'guard', guard(hurt, grant, resist(type), lucky, rest))
  offer(['bleed', 'hex'], 'Spur', 'temper', ward(over, train('Reaction'), resist(type)))
  offer(
    ['shell', 'duel', 'vow'],
    'Reprisal',
    'riposte',
    block(grant, edge(type), focus(type), lucky),
    'Defend'
  )
  offer(['vow', 'aim', 'tempo'], 'Chorus', 'chorus', ward('boon.amplify-boon', hold), 'Bolster')
  offer(['strip', 'drain', 'veil'], 'Lure', 'vigil', ward(favor('Reaction'), hold, under))
  offer(
    ['stride', 'pounce', 'aim'],
    'Sidestep',
    'dash',
    answer(onCast, move, grant, boost('Move'), lucky, cd)
  )
  offer(
    ['drain', 'mend'],
    'Sap',
    'link',
    selfOn('trigger.on-recover', success, grant, boost('Stamina'), hold, lucky, cd),
    'Recover'
  )
  offer(['hex', 'bind', 'vow'], 'Edict', 'edict', ward(hold, train('Reaction'), resist('Immobile')))
  // Edges with an explicit supplier. These effects are useful whether
  // protection is bought first or earned through the signature.
  offer(
    ['duel', 'shell', 'shed'],
    'Hard Lesson',
    'guardCycle',
    selfOn(onBlock, fail, grant, train('Reaction'), hold, lucky, cd),
    'Defend'
  )
  offer(
    ['aim', 'shell', 'duel'],
    'High Guard',
    'high',
    ward(under, boostRoll('Defend'), resist('Blind')),
    'Defend'
  )
  offer(
    ['shell', 'shed', 'vow'],
    'Reforge',
    'mold',
    selfOn('trigger.on-remove-bane', success, grant, focus(type), edge(type), lucky),
    'Remove Bane'
  )
  offer(
    ['duel', 'stride', 'veil'],
    'Rebound',
    'somersault',
    selfOn(onStep, success, grant, train('Action'), hold, lucky, cd)
  )
  offer(
    ['shell', 'vow', 'duel'],
    'Reversal',
    'backwash',
    foe('trigger.on-support', oppose, ...close, lucky, cd)
  )
  offer(
    ['shed', 'flare', 'bind'],
    'Wake',
    'salute',
    selfOn(onBreath, fail, grant, train('Reaction'), lucky, hold)
  )
  offer(
    ['strip', 'flare', 'veil'],
    'Flicker',
    'spark',
    selfOn(on(type), notMe, fail, grant, boost('Attack'), hold, lucky)
  )
  offer(['bleed', 'veil', 'drain'], 'Vigilance', 'sense', ward(over, resist(type), favor('Action')))
  offer(
    ['aim', 'hex', 'bind'],
    'Sightline',
    'focus',
    ward(under, hold, resist('Blind'), favor('Action'))
  )
  offer(
    ['veil', 'pounce', 'stride'],
    'Smoke Ring',
    'chase',
    answer(onStep, success, 'unique.target-self', grant, hide, resist('Blind'), rest)
  )
  offer(['shell', 'vow', 'shed'], 'Rebuild', 'repair', wind(grant, train('Reaction'), hold, lucky, rest))
  offer(
    ['flare', 'aim', 'duel'],
    'Recall',
    'recoil',
    answer(onHit, success, grant, edge(type), focus(type), lucky, cd)
  )
  offer(
    ['tempo', 'vow', 'hex'],
    'Cadence',
    'practice',
    ward(over, boostRoll('Support'), train('Reaction')),
    'Support'
  )
  offer(['mend', 'strip', 'bind'], 'Spiral', 'circuit', after(grant, train('Reaction'), lucky, hold))
  offer(
    ['shell', 'mend', 'vow'],
    'Stand Firm',
    'tenacity',
    ward(over, hold, resist('Immobile'), favor('Reaction'))
  )
  // Defensive openings for lineages that do not interrupt other rolls.
  offer(
    ['stride', 'drain', 'bleed'],
    'Momentum',
    'stride',
    selfOn(onStep, success, grant, boostRoll('Move'), focus(type), lucky, hold)
  )
  offer(
    ['pounce', 'veil', 'stride'],
    'Windfall',
    'evade',
    answer(onCast, grant, train('Reaction'), hold, lucky, over, cd)
  )
  offer(
    ['mend', 'shed', 'drain'],
    'Salvage',
    'decay',
    selfOn('trigger.on-recover', success, grant, train('Action'), lucky, hold),
    'Recover'
  )
  offer(
    ['flare', 'bleed', 'pounce'],
    'Flashpoint',
    'fire',
    ward(over, resist('Blind'), hold, train('Action'))
  )
  offer(
    ['mend', 'shell', 'shed'],
    'Bandage',
    'salve',
    selfOn('trigger.on-recover', success, grant, tough, hold, cd),
    'Recover'
  )
  offer(
    ['drain', 'bleed', 'mend'],
    'Bramble',
    'thorn',
    answer(onHit, success, grant, resist(type), favor('Reaction'), hold, cd)
  )
  offer(
    ['bind', 'flare', 'shell'],
    'Vanguard',
    'early',
    ward(under, resist('Immobile'), train('Reaction'))
  )
  return list
}

// Unlock a practice only when the actual kit has a roll to benefit.
// A practice cannot pay twice for an existing passive bonus.
function practices(word: string, seed: number) {
  const r = stream((seed ^ 0x520edd75) >>> 0)
  const practices: Option[] = []
  for (const [need, title] of [
    ['Defend', 'Parapet'],
    ['Remove Bane', 'Rinse'],
    ['Remove Boon', 'Appetite'],
    ['Support', 'Rehearsal'],
    ['Oppose', 'Watch'],
    ['Recover', 'Remedy'],
    ['Move', 'Footwork'],
    ['Bolster', 'Resolve'],
  ]) {
    practices.push({
      needs: need,
      group: 'practice' + need,
      name: word + ' ' + title,
      family: [],
      priority: 400 + r.draw(2200),
      tags: [passive, boost(need), luck(need)].map(tag),
    })
  }
  return practices
}

function grow(plan: Plan, skills: Purchase[], bp: number, seed: number) {
  opening(plan, skills, bp, seed)
  const slots = 4 + ((bp - 100) / 25) * 2 - skills.length
  if (!slots) return
  const [word, , primary] = lineages[plan]
  const pool = [...techniques(plan, skills, seed), ...practices(word, seed)]
  const used = new Set<string>()
  const names = new Set(skills.map((p) => p.name))
  const existing = new Set(skills.map((p) => key(p.bindings)))
  const triggered = (id: string) => skills.filter((p) => p.bindings.some((t) => t.id === id))
  const available = (p: Option) => {
    if (used.has(p.group) || names.has(p.name) || existing.has(key(p.tags))) return false
    if (p.needs === 'Bane') {
      if (
        !skills.some(
          (s) => s.bindings.some((b) => b.id.startsWith('bane.')) && !s.labels.includes('Unreactable')
        )
      )
        return false
    } else if (p.needs && !has(skills, p.needs)) return false
    const hasTag = (s: string) => p.tags.some((b) => b.id === s)
    if (hasTag(onStep) && hasTag(own) && skills[0].labels.includes('Any') && !has(skills, 'Move'))
      return false
    if (
      p.tags.some((t) => t.x === 'Move' && t.id.startsWith('boon.')) &&
      !hasTag(move) &&
      !has(skills, 'Move')
    )
      return false
    if (hasTag(attack)) {
      if (skills.filter((s) => s.labels.includes('Attack')).length > 1) return false
      if (hasTag(action) && !skills[0].labels.some((s) => ['2', '3', 'Any'].includes(s))) return false
    }
    if (hasTag('restriction.use-n-x') && triggered('restriction.use-n-x').length) return false
    if (hasTag(hide) && triggered(hide).length >= 2) return false
    if (hasTag(clean) && triggered(clean).length >= 2) return false
    if (hasTag(tough) && triggered(tough).length >= 2) return false
    if (hasTag(defend) && has(skills, 'Defend')) return false
    if (hasTag(regen) && has(skills, 'Regenerate')) return false
    if (hasTag(heal) && triggered(heal).length >= 2) return false
    if (hasTag(oppose) && triggered(oppose).length >= 2) return false
    if (hasTag(quick) && has(skills, 'Boost Initiative')) return false
    if (
      hasTag('boon.boost-x-universal-or-category') &&
      p.tags.some((b) => b.x === 'Health') &&
      has(skills, 'Boost Health')
    )
      return false
    if (
      hasTag('restriction.if-initial-failure') &&
      hasTag(own) &&
      ((hasTag(onBreath) && bp >= 175) || (hasTag(onCast) && skills[0].total! >= 100))
    )
      return false
    if (
      hasTag(own) &&
      (hasTag(onCast) || hasTag('trigger.on-x')) &&
      skills[0].labels.includes('Unreactable')
    )
      return false
    if (
      hasTag(aid) &&
      hasTag(own) &&
      (hasTag(onCast) || hasTag('trigger.on-x')) &&
      triggered(aid).some((s) => s.bindings.some((t) => t.id === onCast || t.id === 'trigger.on-x'))
    )
      return false
    if (
      hasTag(aid) &&
      p.tags.some(
        (t) => t.id.startsWith('trigger.') && triggered(t.id).some((u) => u.labels.includes('Support'))
      )
    )
      return false
    if (hasTag(aid) && triggered(aid).length >= 2) return false
    if (hasTag('unique.multiremoval') && triggered(multi).length >= 1) return false
    return true
  }
  const candidates = pool.sort((a, b) => a.priority - b.priority)
  const passiveTags = new Set(
    skills
      .filter((p) => p.fn === 'Passive')
      .flatMap((p) => p.bindings.filter((b) => b.id.startsWith('boon.')).map((b) => key([b])))
  )
  for (let slot = 0; slot < slots; slot++) {
    let purchased = false
    // Prefer a thematic extension first. If its supplier is absent, a
    // different route can unlock it later. Never consume a battle draw.
    for (const p of slot
      ? candidates
      : [...candidates.filter((p) => p.family.includes(primary)), ...candidates]) {
      if (!available(p)) continue
      let tags = p.tags
      if (tags[0].id === passive) {
        tags = tags.filter((b) => !passiveTags.has(key([b])))
        if (!tags.some((b) => b.id.startsWith('boon.')) || existing.has(key(tags))) continue
      }
      const cost = priceTags(tags.map(concrete))
      if (cost < 0 || cost > bp - (tags[0].id === passive ? 10 : 45)) continue
      // Alternate the lineage motif with the name of the technique itself.
      const short = p.name.slice(word.length + 1)
      const title = slot % 3 === 0 || names.has(short) ? p.name : short
      const skill = compile(title, bp, tags)
      if (skill.fn === 'Passive')
        for (const b of tags) if (b.id.startsWith('boon.')) passiveTags.add(key([b]))
      skills.push(skill)
      names.add(title)
      used.add(p.group)
      existing.add(key(tags))
      purchased = true
      break
    }
    if (!purchased)
      throw Error(
        'No coherent extension for ' +
          plan +
          ' at ' +
          bp +
          ' after ' +
          skills.map((p) => p.name).join(', ') +
          ' seed ' +
          seed
      )
  }
}
export function generateProgressiveEnemy(
  seed: number,
  tier: EnemyPackage = 'Basic Foe',
  nameSkills?: (skills: Purchase[], seed: number) => void,
  legacy: LegacyPool | false = false,
  variedFlaws = true
) {
  return generateEnemy(seed, tier, nameSkills, legacy, variedFlaws, legacy ? undefined : grow)
}

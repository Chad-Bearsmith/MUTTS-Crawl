// Crawl Build Design Guide §29 and SRD 35 Reaction Skills, Targeting, Skill Costs.
// Construction checks the price and structure separately. Test actual role changes
// before crediting a Reaction Restriction, including in an exchange.
import { concrete, labelOf, reference } from './bindings.ts'
import { inRange, reactionTarget, type Event } from './events.ts'
import { lookup, type Binding } from './library.ts'
import type { Kit } from './earnedBindings.ts'

const targetModes = ['Multitarget N', 'Explosive N', 'N Targets']
const roles = [
  'Reactive',
  'Self-Active',
  'If Targeted',
  'If Not Targeted',
  'Source Only',
  'Recipient Only',
  'Others',
]
const resultGates = ['If Success', 'If Failure']
const numbers = ['0', '1', '2', '3', '4']
const masks = new Map<string, number>()
function roleMask(labels: string[]) {
  const key = [
    ...roles,
    'Dynamic',
    'Target Self',
    'Self Only',
    'Self',
    'Any',
    ...numbers,
    'Defend',
    'Oppose',
  ]
    .filter((t) => labels.includes(t))
    .join('|')
  const roleTags = key.split('|')
  const old = masks.get(key)
  if (old !== undefined) return old
  let mask = 0
  // The reactor, the other participant, and a bystander can each be
  // source, recipient, or target of our Reaction.
  const ids = ['me', 'them', 'ally']
  const e: Event = {
    kind: 'Action',
    tags: labels.includes('Defend') ? ['Attack'] : [],
    effects: [],
    source: '',
    targets: [],
  }
  for (const source of ids)
    for (const recipient of ids)
      for (const target of ids) {
        e.source = source
        e.targets = [recipient]
        const self = target === 'me'
        const range = self
          ? inRange(labels, 0, true)
          : numbers.some((n) => inRange(labels, Number(n), false))
        const allowed =
          range && !(self && labels.includes('Others')) && reactionTarget(e, roleTags, 'me', target)
        mask = (mask << 1) | Number(allowed)
      }
  if (masks.size > 1024) masks.clear()
  masks.set(key, mask)
  return mask
}
function reactionRoles(before: string[], after: string[], added: string) {
  const mask = roleMask(after)
  if (!mask) return false
  if (roles.includes(added)) {
    if (!(roleMask(before) & ~mask)) return false
    // Don't turn a previously paid condition into free BP either.
    for (const role of roles)
      if (
        before.includes(role) &&
        roleMask(after.filter((t) => t !== role)) === mask &&
        roleMask(before.filter((t) => t !== role)) !== roleMask(before)
      )
        return false
  }
  if (['Dynamic', 'Target Self'].includes(added) && !(mask & ~roleMask(before))) return false
  return true
}

function newTrigger(k: Kit, before: string[], b: Binding) {
  const t = lookup(b.id).label
  const x = reference(b)
  const has = (l: string) => before.includes(l)
  if (has('Self-Active') && has('If Not Targeted') && ['On Stamina', 'On Health'].includes(t))
    return false
  if (has('On All') || (has('Defend') && has('On Attack'))) return false
  if (has('On Attack') && ['On Damage', 'On Bane'].includes(t)) return false
  if (has('On Other') && ['On Stamina', 'On Health'].includes(t)) return false
  if (has('On Reaction') && ['On Support', 'On Oppose', 'On Defend'].includes(t)) return false
  const attack = ['On Attack', 'On Bane', 'On Damage']
  if (t === 'On X' && x) {
    const kind =
      typeof b.x === 'object'
        ? lookup(b.x.id).category
        : k.boons.some((v) => v.z === x)
          ? 'Boon'
          : k.banes.some((v) => v.z === x)
            ? 'Bane'
            : 'Damage'
    if (has('On ' + kind) || (['Damage', 'Bane'].includes(kind) && has('On Attack'))) return false
    if (kind !== 'Boon') attack.push(t)
  }
  if (has('Defend') && !['On Action', 'On Reaction', 'On Other', 'On All', ...attack].includes(t))
    return false
  if (has('Oppose') && attack.includes(t)) return false
  if (has('Self-Active')) {
    const matches = k.others.some((q) => {
      if (!['Action', 'Reaction', 'Universal'].includes(q.fn)) return false
      if (t === 'On X') return q.labels.includes(x!) || q.bindings.some((v) => v.z === x)
      if (t === 'On Remove X') return q.labels.includes('Remove ' + x)
      if (['On Damage', 'On Bane', 'On Boon'].includes(t))
        return q.bindings.some((v) => lookup(v.id).category === t.slice(3))
      return q.labels.includes(t.slice(3)) || q.name === t.slice(3)
    })
    if (!matches && !['On All', 'On Other', 'On Move'].includes(t)) return false
  }
  return true
}

function meaningfulRestriction(before: string[], tag: Binding, bindings: Binding[], k: Kit) {
  const name = lookup(tag.id).label
  const has = (l: string) => before.includes(l)
  const any = (...ls: string[]) => ls.some(has)
  const self = has('Self Only') || (has('Self') && !numbers.some(has) && !has('Any'))
  const counter = any('Defend', 'Oppose', 'Support', 'Interpose')
  if (has('Ignore') && bindings.some((b) => b.id.startsWith('restriction.'))) return false
  switch (name) {
    case 'Unlucky':
      return !has('Lucky')
    case 'If Target X':
      if (before.includes('If Target X')) return false
      if (
        self &&
        bindings.some((b) => b.id === 'restriction.use-n-x' && reference(b) === reference(tag))
      )
        return false
      if (
        has('If X') &&
        self &&
        bindings.some((b) => b.id === 'restriction.if-x' && reference(b) === reference(tag))
      )
        return false
      return true
    case 'If Source X':
    case 'If Recipient X': {
      const boon =
        typeof tag.x === 'object'
          ? lookup(tag.x.id).category === 'Boon'
          : k.activeBoons.some((b) => b.z === tag.x)
      if (name === 'If Source X' && ((has('Self-Active') && !boon) || (has('Reactive') && boon)))
        return false
      if (name === 'If Recipient X' && (has('If Targeted') || (self && has('Reactive'))) && !boon)
        return false
      return true
    }
    case 'If Targeted':
    case 'If Not Targeted':
      if (
        has('Self-Active') &&
        before.filter((l) => l.startsWith('On ')).every((l) => ['On Health', 'On Stamina'].includes(l))
      )
        return false
      break
    case 'If Success':
    case 'If Failure':
      return !counter && !any(...resultGates)
    case 'Delayed N':
      return !counter && !has('Delay')
    case 'Automatic':
      return !any('Interpose', ...targetModes)
    case 'If Defeated':
    case 'If Not Defeated': {
      if (!has('Passive')) return has('Automatic') && has('Innate')
      if (name === 'If Defeated' && any('Boost', 'Boost Universal')) return false
      return (
        any(
          'Regenerate',
          'Hidden',
          'Reduce Bane',
          'Reduce X',
          'Amplify Recover',
          'Amplify Boon',
          'Amplify X'
        ) || k.others.some((q) => q.labels.includes('Innate') && q.labels.includes('Automatic'))
      )
    }
    case 'If Target Defeated':
    case 'If Target Not Defeated':
      return k.allies && !self && !has('Attack') && has('Recover')
    case 'If Target Not Wounded':
      return !has('Recover') && !(self && any('If Wounded', 'If Not Wounded', 'Over (N×10)% Wounded'))
    case 'If Target Wounded':
      return !(self && any('If Wounded', 'If Not Wounded', 'Over (N×10)% Wounded'))
    case 'If Not Wounded':
    case 'If Wounded':
    case 'Over (N×10)% Wounded':
    case 'Under (N×10)% Wounded':
      if (
        self &&
        (any('If Target Wounded', 'If Target Not Wounded') ||
          (name === 'If Not Wounded' && has('Recover')))
      )
        return false
      if (
        (name === 'Over (N×10)% Wounded' && has('Under (N×10)% Wounded')) ||
        (name === 'Under (N×10)% Wounded' && has('Over (N×10)% Wounded'))
      )
        return false
      break
    case 'If X':
    case 'Use N X':
      if (
        bindings.some(
          (b) =>
            ['restriction.if-x', 'restriction.use-n-x'].includes(b.id) && reference(b) === reference(tag)
        )
      )
        return false
      if (
        name === 'If X' &&
        has('Passive') &&
        bindings.some((b) => (b.z ?? labelOf(b)) === reference(tag))
      )
        return false
      break
    case 'Others':
      return !self && any('Any', '0', 'Self', 'Target Self') && (k.allies || !any('Recover', 'Bolster'))
    case 'Self-Active':
      if (has('Defend')) return false
      return bindings.some(
        (b) =>
          lookup(b.id).category === 'Trigger' &&
          newTrigger(k, [...before.filter((l) => !l.startsWith('On ')), name], b)
      )
    case 'Self-Destructive':
      return has('Explosive N') && any('0', 'Any')
    case 'Cooldown 1':
    case 'Cooldown 2':
      return (
        !any('Cooldown 1', 'Cooldown 2') &&
        !bindings.some((b) => b.id === 'restriction.charges' && b.n === 1)
      )
    case 'N Charges':
      return tag.n !== 1 || !any('Cooldown 1', 'Cooldown 2')
    case 'Minimal':
    case 'Weak':
      return !any('Weak', 'Minimal')
    case 'X Activation':
      return has('Activated') && !has(name)
  }
  return true
}

// after omitting the explicitly exchanged Tag, before adding the new Tag
export function useful(k: Kit, bindings: Binding[], tag: Binding) {
  const t = lookup(tag.id),
    name = t.label
  const before = bindings.map((b) => lookup(b.id).label)
  const has = (l: string) => before.includes(l)
  const any = (...ls: string[]) => ls.some(has)
  const self = has('Self Only') || (has('Self') && !numbers.some(has) && !has('Any'))
  const opposition = any('Defend', 'Oppose')
  const adjust = opposition || has('Support')
  const after = any(...resultGates, 'Delayed N')
  const owner = !k.child && k.allies
  const range = any('0', 'Any', 'Self', 'Self Only', 'Target Self')
  const hand = has('Action') || has('Reaction')
  if (
    has('Reaction') &&
    (roles.includes(name) ||
      ['Target Self', 'Dynamic', 'Self Only'].includes(name) ||
      t.category === 'Range') &&
    !reactionRoles(before, [...before, name], name)
  )
    return false
  switch (t.category) {
    case 'Trigger':
      return newTrigger(k, before, tag)
    case 'Opposition': {
      if (after || adjust || any('Dynamic', 'Target Self', 'Self-Active')) return false
      const events = bindings.filter((v) => lookup(v.id).category === 'Trigger')
      return events.some((b) => newTrigger(k, [...before.filter((l) => !l.startsWith('On ')), name], b))
    }
    case 'Range':
      if (name === 'Self Only') {
        if (has('Reactive') && has('If Targeted') && !has('Dynamic')) return false
        return !any('Interpose', ...targetModes, 'Others', 'Target Self')
      }
      if (has('Any') || has('Self Only')) return false
      return name !== 'Self' || (!range && !has('Others'))
    case 'Restriction':
      return meaningfulRestriction(before, tag, bindings, k)
    case 'Independent':
      if (name === 'X Summon') return has('Summon') && !has(name)
      if (name === 'Self-Directed') return has('Autonomous N')
      if (name === 'Revive') return has('Summon') && has('Reset')
      return true
    case 'Bane':
    case 'Boon': {
      if (t.id === 'bane.control') return false
      if (name === 'Boost Initiative' && k.child) return false
      if (name === 'Compel X' && any('Compel', 'Compel X')) return false
      if (name === 'Cumulative X' || name === 'Delayed N X') {
        const nested = concrete(tag.x as Binding)
        if (bindings.some((b) => labelOf(concrete(b)) === labelOf(nested))) return false
        if (
          has('Passive') &&
          lookup(nested.id).functions &&
          !lookup(nested.id).functions!.includes('Passive')
        )
          return false
      }
      return true
    }
    case 'Effect':
      // Only consider a new role together with its required effect. All
      // effects share the same targets, so avoid harmful ally-only offers.
      if (name === 'Attack')
        return (
          !self &&
          !(has('Defend') && has('Recipient Only')) &&
          !any(
            'Others',
            'Recover',
            'Bolster',
            'Support',
            'Remove Bane',
            'Deployment',
            'If Target Defeated',
            'If Target Not Defeated',
            'Unopposable'
          ) &&
          bindings.some((b) => ['Damage', 'Bane'].includes(lookup(b.id).category))
        )
      if (name === 'Bolster')
        return (
          !any('Attack', 'Remove Boon', 'Oppose') &&
          !(has('Source Only') && has('Reactive')) &&
          (range || k.allies) &&
          bindings.some((b) => lookup(b.id).category === 'Boon')
        )
      if (name === 'Support') return !after && !opposition && !any('Dynamic', 'Target Self')
      // SRD 42 delegates Automatic destinations to the game, including multiple recipients.
      if (name === 'Move' && any(...targetModes)) return false
      if (name === 'Recover')
        return !has('Attack') && !has('If Target Not Wounded') && !(self && has('If Not Wounded'))
      if (
        name === 'Move' &&
        self &&
        k.actor.body?.labels.some((l) => l === 'Stationary' || l === 'Anchored')
      )
        return false
      if (name === 'Remove X' && typeof tag.x === 'object') {
        const bane = lookup(tag.x.id).category === 'Bane'
        if ((has('Attack') && bane) || (self && !bane)) return false
      }
      return true
  }
  if (t.category !== 'Unique') return true
  if (name === 'Shared' || name === 'Shared Only') return owner && !any('Shared', 'Shared Only')
  if (name === 'Stackable') return bindings.some((b) => k.staticBoons.has(labelOf(b)))
  if (['Activated', 'Permanent'].includes(name)) return has('Passive')
  if (!hand) return false
  if (targetModes.includes(name)) {
    if (has('Move')) return false
    if (self || any(...targetModes, 'Source Only', 'Automatic') || (!numbers.some(has) && !has('Any')))
      return false
    if (adjust && !has('Recipient Only')) return false
    return true
  }
  switch (name) {
    case 'Interpose':
      return opposition && !self && k.allies && !after && !has('Automatic')
    case 'Dynamic':
      return !adjust
    case 'Target Self':
      return !has('Others') && (!adjust || has('Recipient Only'))
    case 'Multiremoval':
      return any('Remove', 'Remove Bane', 'Remove Boon')
    case 'Resuscitate':
      return (
        k.allies && !self && has('Recover') && !any('If Target Not Defeated', 'If Target Not Wounded')
      )
    case 'Delay':
      return !adjust
    case 'N Free':
      return !has('Innate')
    case 'Innate':
      return !has('N Free')
    case 'Versatile':
      return false
    case 'Ignore':
      return bindings.filter((b) => b.id.startsWith('restriction.')).length === 1
    case 'Unopposable':
      return !has('Attack')
    case 'Undefendable':
      return has('Attack')
    case 'Deployment':
      return !has('Attack') && !any('If Wounded', 'If Target Wounded') && (range || k.allies)
  }
  return true
}

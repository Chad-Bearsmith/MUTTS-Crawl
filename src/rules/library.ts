// Published SRD 35 with SRD 40–41 selection text. See SOURCES.md for the override procedure and adaptations.
import tags from './tags.json' with { type: 'json' }
import conditions from './conditions.json' with { type: 'json' }
import chapters from './chapters.json' with { type: 'json' }
export { tags, conditions, chapters }
export type Definition = (typeof tags)[number]
const byId = new Map(tags.map((t) => [t.id, t]))
export function lookup(id: string) {
  const t = byId.get(id)
  if (!t) throw Error('Unknown Tag ' + id)
  return t
}
export type Binding = { id: string; n?: number; x?: string | Binding; z?: string }
const integerCosts: Record<string, (n: number) => number> = {
  '(N×5)': (n) => n * 5,
  '(N×10)': (n) => n * 10,
  '(N×20)': (n) => n * 20,
  '(N×25)': (n) => n * 25,
  '(N×40)': (n) => n * 40,
  '(N×50)': (n) => n * 50,
  '((N-1)×10)': (n) => (n - 1) * 10,
  '-(N)': (n) => -n,
  '-(N×5)': (n) => -n * 5,
  '-(N×10)': (n) => -n * 10,
  '-((N×5)+10)': (n) => -(n * 5 + 10),
  '-((N-1)×25)': (n) => (1 - n) * 25,
  '-((10-N)×5)': (n) => (n - 10) * 5,
  '-((10-N)×10)': (n) => (n - 10) * 10,
  '-((11-N)×5)': (n) => (n - 11) * 5,
  '-((11-N)×25)': (n) => (n - 11) * 25,
}

function integer(n: number) {
  if (!Number.isSafeInteger(n)) throw Error('Invalid Tag arithmetic')
  return n
}
// A quotation is not permission to apply a Tag or grant a Restriction credit.
export function quote(b: Binding, depth = 0): number {
  if (depth > tags.length) throw Error('Recursive Tag')
  const t = lookup(b.id)
  const n = b.n ?? 0
  for (const p of t.parameters) {
    if (p.name === 'N') {
      if (
        integer(n) < (('minimum' in p ? p.minimum : null) ?? 1) ||
        n > (('maximum' in p ? p.maximum : null) ?? Number.MAX_SAFE_INTEGER)
      )
        throw Error('Invalid N')
    } else if (p.name === 'Z' ? !b.z?.trim() : !b.x || (typeof b.x === 'string' && !b.x.trim()))
      throw Error('Missing binding ' + p.name)
  }
  if (b.n !== undefined && !t.parameters.some((p) => p.name === 'N')) throw Error('Unexpected N')
  const c = t.cost
  if (c.kind === 'inherent') return 0
  if (c.kind === 'fixed') return c.amount!
  const expr = c.expression!
  if (Object.hasOwn(integerCosts, expr)) return integer(integerCosts[expr](n))
  const nested = b.x
  if (!nested || typeof nested === 'string') throw Error('A priced Tag must be bound to X')
  const target = lookup(nested.id)
  const restriction = t.id === 'restriction.x-activation' || t.id === 'independent.x-summon'
  if (
    target.category !== (restriction ? 'Restriction' : t.category) ||
    !target.contexts.includes('Skill') ||
    nested.id === t.id
  )
    throw Error('Invalid nested Tag')
  const amount = quote(nested, depth + 1)
  if (restriction) return target.id === 'restriction.exhausting-n' ? integer(-25 * nested.n!) : amount
  if (expr === '((X Cost)+25)') return integer(amount + 25)
  if (expr === '((X Cost)-(N×5))') return integer(Math.max(5, amount - n * 5))
  throw Error('Unknown cost expression')
}
export function priceTags(bindings: Binding[], stunt = false) {
  let trigger = 0,
    cost = 0,
    damage = 0
  for (const b of bindings) {
    const { category, id, cost: printed } = lookup(b.id)
    if (printed.unit === 'Flaw Points') throw Error('Flaw Points are separate')
    if (
      stunt &&
      (['Function', 'Trigger', 'Restriction', 'Independent', 'Expertise', 'Flaw'].includes(category) ||
        id === 'unique.deployment' ||
        (category === 'Range' && id !== 'range.any'))
    )
      throw Error('Cannot apply by Skill Stunting')
    const amount = quote(b)
    if (category === 'Trigger') trigger += amount
    else if (category === 'Damage') cost += damage++ && !stunt ? 5 : 10
    else cost += amount
  }
  return integer(cost + Math.min(60, trigger) + (stunt ? 10 : 0))
}

// The price of an added Damage Tag depends on the Attack it joins.
export function additionCost(existing: Binding[], tag: Binding) {
  if (lookup(tag.id).category !== 'Damage') return quote(tag)
  const damage = existing.filter((b) => lookup(b.id).category === 'Damage')
  return priceTags([...damage, tag]) - priceTags(damage)
}

// SRD 38, Skill Tags and Upgrading a Skill. Return the alternatives for
// the first missing prerequisite. A repair still has to pass every check.
// Conflicts, pricing and tactical preferences never authorize an extra edit.
export function missingRequirement(defs: Definition[]): string[] | undefined {
  const has = (name: string) => defs.some((t) => t.label === name)
  const any = (category: string) => defs.some((t) => t.category === category)
  if (has('Attack') && !any('Damage') && !any('Bane')) return ['Damage', 'Bane']
  if ((any('Damage') || any('Bane')) && !has('Attack')) return ['effect.attack']
  if ((has('Bolster') || has('Passive')) && !any('Boon')) return ['Boon']
  if (any('Boon') && !has('Passive') && !has('Bolster')) return ['effect.bolster']
  if (has('Reaction') && !any('Trigger')) return ['Trigger']
  if ((has('Action') || has('Reaction')) && !any('Range')) return ['Range']
  if (has('Action') && !any('Effect')) return ['Effect']
  if (has('Reaction') && !any('Effect') && !any('Opposition')) return ['Effect', 'Opposition']
  if (has('Interpose') && !any('Opposition')) return ['Opposition']
  if (has('Resuscitate') && !has('Recover')) return ['effect.recover']
  if (has('Multiremoval') && !['Remove', 'Remove Bane', 'Remove Boon'].some(has))
    return ['effect.remove', 'effect.remove-bane', 'effect.remove-boon']
  if ((has('Revive') || has('X Summon')) && !has('Summon')) return ['independent.summon']
  if (has('Revive') && !has('Reset')) return ['independent.reset']
  if (has('Self-Directed') && !has('Autonomous N')) return ['independent.autonomous-n']
  if ((has('Self-Destructive') || has('Undefendable')) && !has('Attack')) return ['effect.attack']
  if (has('Self-Destructive') && !has('Explosive N')) return ['unique.explosive-n']
  if (has('X Activation') && !has('Activated')) return ['unique.activated']
  if ((has('If Defeated') || has('If Not Defeated')) && !has('Passive') && !has('Automatic'))
    return ['restriction.automatic']
}

// Structural checks from Skill Tags and R28. These do not establish
// meaningful Restriction credit, valid narrative bindings or engine support.
export function checkStructure(bindings: Binding[], reward = false) {
  const defs = bindings.map((b) => lookup(b.id))
  const labels = defs.map((t) => t.label)
  const has = (label: string) => labels.includes(label)
  const count = (category: string) => defs.filter((t) => t.category === category).length
  const fn = defs.find((t) => t.category === 'Function')?.label
  if (!fn || count('Function') !== 1) throw Error('Requires one Function')
  const seen = new Set<string>()
  for (const [i, b] of bindings.entries()) {
    const t = defs[i]
    quote(b)
    if (
      (!t.contexts.includes('Skill') && !(reward && t.contexts.includes('Reward'))) ||
      (t.functions && !t.functions.includes(fn))
    )
      throw Error('Invalid context ' + t.label)
    const key = JSON.stringify([
      t.id,
      t.label === 'Attached To X' || !t.parameters.some((p) => p.name === 'X') ? null : b.x,
      t.parameters.some((p) => p.name === 'Z') ? b.z : null,
    ])
    if (seen.has(key)) throw Error('Repeated Tag')
    seen.add(key)
  }
  if (
    (fn === 'Independent' && count('Independent') !== bindings.length - 1) ||
    (fn === 'Universal' && bindings.length !== 1) ||
    (fn === 'Expertise' && (count('Expertise') !== 1 || (!reward && bindings.length !== 2))) ||
    (['Activated', 'Permanent', 'Stackable', 'No Reset'].some(has) && fn !== 'Passive') ||
    (has('Deployment') && fn !== 'Action') ||
    missingRequirement(defs) ||
    (has('Self Only') && count('Range') !== 1) ||
    (has('Automatic') && count('Damage') > 1) ||
    ((has('Attached To X') || has('Transferable')) && !has('No Improvement'))
  )
    throw Error('Invalid Skill structure')
  const incompatible: Record<string, string[]> = {
    Automatic: [
      'On All',
      'On Other',
      'N Targets',
      'Delay',
      'Dynamic',
      'Explosive N',
      'Ignore',
      'Multitarget N',
      'Multiremoval',
      'Versatile',
    ],
    Innate: ['On All', 'On Other', 'Exhausting N'],
    'Exhausting N': ['N Free', 'Deployment'],
    'If Defeated': ['If Not Defeated', 'If Wounded', 'If Not Wounded'],
    'If Not Wounded': ['If Not Defeated', 'If Wounded', 'Over (N×10)% Wounded', 'Under (N×10)% Wounded'],
    'If Wounded': ['Over (N×10)% Wounded'],
    'If Target Defeated': [
      'Explosive N',
      'If Target Not Defeated',
      'If Target Wounded',
      'If Target Not Wounded',
    ],
    'If Target Not Defeated': ['Explosive N', 'If Target Not Wounded'],
    'If Target Wounded': ['If Target Not Wounded'],
    'If Targeted': ['If Not Targeted'],
    'Self-Active': ['Reactive', 'Source Only'],
    'Source Only': ['Dynamic', 'Self Only'],
    'Recipient Only': ['Dynamic', 'Self Only'],
    Anchored: ['Stationary', 'Detached'],
    'Attached To X': ['Transferable'],
    Delay: ['Delayed N'],
    Others: ['Attack'],
  }
  for (const [label, conflicts] of Object.entries(incompatible)) {
    if (has(label) && conflicts.some(has)) throw Error('Incompatible with ' + label)
  }
  const over = bindings.find((b) => lookup(b.id).label === 'Over (N×10)% Wounded')?.n
  const under = bindings.find((b) => lookup(b.id).label === 'Under (N×10)% Wounded')?.n
  if (
    over &&
    ((under && over > under) || (over === 10 && (has('If Defeated') || has('If Not Defeated'))))
  )
    throw Error('Conflicting wound limits')
  if (
    bindings.some(
      (b) =>
        b.id === 'restriction.if-x' &&
        bindings.some((t) => t.id === 'restriction.use-n-x' && t.x === b.x)
    )
  )
    throw Error('Redundant Boon requirement')
}

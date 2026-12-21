// Study 02. Original test fixtures only. The supplied examples teach design
// principles. They are never input data for the generator or its review UI.
const bane = (label, magnitude, x) => ({ kind: 'Bane', label, magnitude, ...(x ? { x } : {}) })
const boon = (label, magnitude, x) => ({ ...bane(label, magnitude, x), kind: 'Boon' })
export const sources = {
  chimes: {
    name: 'Ward Chimes',
    field: 'belfry',
    patterns: ['24', '3'],
    interactable: true,
    effects: [boon('Boost X', 10, 'Defend'), bane('Hinder X', 5, 'Attack')],
    details: ['+10 Skill Total on Defend rolls.', '−5 Skill Total on Attack rolls.'],
  },
  water: {
    name: 'Stillwater',
    field: 'belfry',
    patterns: ['23', '34', '3'],
    interactable: false,
    drained: true,
    effects: [boon('Reduce Bane', 5), bane('Reduce Boon', 5)],
    details: [
      '−5 Final Degrees for Banes applied to you.',
      '−5 Final Degrees for Boons applied to you.',
    ],
  },
  pennants: {
    name: 'Rally Pennants',
    field: 'hills',
    patterns: ['2', '4'],
    interactable: true,
    effects: [boon('Boost X', 10, 'Bolster')],
    details: ['+10 Skill Total on Bolster rolls.'],
  },
  ridge: {
    name: 'Ridge Gusts',
    field: 'hills',
    patterns: ['13', '35'],
    interactable: false,
    effects: [boon('Boost X', 10, 'Piercing'), bane('Hinder X', 5, 'Defend')],
    details: ['+10 Skill Total on Piercing rolls.', '−5 Skill Total on Defend rolls.'],
  },
  draft: {
    name: 'Kiln Draft',
    field: 'forge',
    patterns: ['2', '4', '24'],
    interactable: false,
    effects: [boon('Boost X', 10, 'Fire'), bane('Amplify X', 5, 'Fire')],
    details: ['+10 Skill Total on Fire rolls.', '+5 Final Degrees for Fire Damage dealt to you.'],
  },
  brand: {
    name: 'Cinder Brands',
    field: 'forge',
    patterns: ['3', '23', '34'],
    interactable: true,
    effects: [bane('Reduce Recover', 10)],
    details: ['−10 Final Degrees for Recover. Other reductions to your Damage Value also lose 10.'],
  },
}
// Pilot weights, not playtest defaults.
export const pools = {
  'Flooded Belfry': { clear: 5, chimes: 3, water: 2 },
  'Sunken Kiln': { clear: 5, draft: 2, water: 2, brand: 1 },
  'Windmill Hills': { clear: 5, pennants: 3, ridge: 2 },
  'Riverside Plaza': { clear: 6, pennants: 2, water: 2 },
  'Ferry Crossing': { clear: 6, pennants: 2, ridge: 2 },
  'Autumn Weir': { clear: 5, water: 3, chimes: 2 },
  'Ember Foundry': { clear: 5, draft: 3, brand: 2 },
}
export function footprint(pattern) {
  return [...pattern].map(Number)
}
export function environment(id, pattern = sources[id]?.patterns[0]) {
  if (id === 'clear') return {}
  const source = sources[id]
  if (!source?.patterns.includes(pattern)) throw Error('Unknown source or footprint')
  return {
    [source.name]: {
      zones: footprint(pattern),
      effects: structuredClone(source.effects),
      interactable: source.interactable,
    },
  }
}
// Occupancy is evaluated at site creation, before actual deployment.
// Use a conservative upper bound even if several combatants can share.
export function oneStepExit(pattern) {
  const cells = footprint(pattern)
  return cells.every((z) => [z - 1, z + 1].some((n) => n >= 1 && n <= 5 && !cells.includes(n)))
}
export function candidates(place, { mandatory = false, opposingColumns = 1 } = {}) {
  if (
    !Object.hasOwn(pools, place) ||
    !Number.isInteger(opposingColumns) ||
    opposingColumns < 0 ||
    opposingColumns > 5
  )
    throw Error('Invalid encounter context')
  return Object.entries(pools[place]).flatMap(([id, weight]) => {
    if (id === 'clear') return [{ id, weight, patterns: [''] }]
    const s = sources[id]
    if (mandatory && id !== 'water') return []
    const harmful = s.effects.some((e) => e.kind === 'Bane')
    const patterns = s.patterns.filter(
      (p) => !harmful || (oneStepExit(p) && 5 - p.length - opposingColumns >= (mandatory ? 2 : 1))
    )
    return patterns.length ? [{ id, weight, patterns }] : []
  })
}
// A stable, isolated draw. The name and footprint use separate salts.
// Avoid depending on object traversal order outside the versioned pools.
function draw(seed, key, n) {
  let a = seed >>> 0
  for (const c of 'crawl/env/review-2/' + key) a = Math.imul(a ^ c.charCodeAt(0), 16777619)
  a = Math.imul(a ^ (a >>> 16), 0x7feb352d)
  a = Math.imul(a ^ (a >>> 15), 0x846ca68b)
  return Math.floor((((a ^ (a >>> 16)) >>> 0) / 4294967296) * n)
}
export function plan(place, seed, context) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw Error('Expected an encounter seed')
  const options = candidates(place, context)
  let r = draw(
    seed,
    place + '/source',
    options.reduce((n, o) => n + o.weight, 0)
  )
  for (const { id, weight, patterns } of options) {
    if (r < weight)
      return { id, pattern: patterns[draw(seed, place + '/' + id + '/shape', patterns.length)] }
    r -= weight
  }
  throw Error('Empty source table')
}
export function atBattle(locked, drained) {
  return drained && sources[locked.id]?.drained ? { id: 'clear', pattern: '' } : { ...locked }
}

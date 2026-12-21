// Isolated 31d proposal. No game RNG, reads of a party's purchases or
// tracking of which sources a player has seen.
import { sources, outdoors, themes, columns, hazardous } from './catalog.mjs'
export const rates = { world: 15, optional: 25, required: 10 }
export const version = '31d.1'
function roll(key, limit) {
  if (!(Number.isInteger(limit) && limit > 0)) throw Error('Empty lottery')
  let a = 2166136261
  for (const c of JSON.stringify([version, ...key])) a = Math.imul(a ^ c.charCodeAt(0), 16777619)
  a = Math.imul(a ^ (a >>> 16), 0x7feb352d)
  a = Math.imul(a ^ (a >>> 15), 0x846ca68b)
  return Math.floor((((a ^ (a >>> 16)) >>> 0) / 4294967296) * limit)
}
function valid(seed) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw Error('Invalid seed')
}
export function family(origin, site, visit, place, depth) {
  valid(origin)
  valid(site)
  valid(visit)
  if (!Object.hasOwn(themes, place) || ![1, 2, 3].includes(depth)) throw Error('Invalid visit')
  const key = [origin, site, visit, place]
  const names = Object.keys(themes[place])
  const theme = names[roll([...key, 'theme'], names.length)]
  const options = themes[place][theme]
  const first = options[roll([...key, 'lead'], 2)]
  const remaining = options.filter((id) => id !== first)
  const [one, two] = [
    [60, 95],
    [35, 85],
    [20, 70],
  ][depth - 1]
  const r = roll([...key, 'size'], 100)
  const limit = r < one ? 1 : r < two ? 2 : 3
  const pool = [first]
  while (pool.length < limit)
    pool.push(...remaining.splice(roll([...key, 'other', pool.length], remaining.length), 1))
  return { version, place, theme, pool, origin, site, visit, depth }
}
export function allowed(s, mandatory, bound, gated) {
  if (!Number.isInteger(bound) || bound < 1 || bound > 5) throw Error('Invalid occupancy bound')
  if (s.wet && gated) return []
  if (!hazardous(s)) return s.layouts
  const need = mandatory ? 2 : 1
  return s.layouts.filter((pattern) => {
    const cells = columns(pattern)
    return (
      5 - bound - cells.length >= need &&
      cells.every((z) => [z - 1, z + 1].some((n) => n >= 1 && n <= 5 && !cells.includes(n)))
    )
  })
}
export function atBattle(plan, drained) {
  if (plan.id === 'clear' || (drained && sources[plan.id].wet)) return { id: 'clear', pattern: '' }
  return { ...plan }
}
function choose(s, f, last, rev) {
  const { seed, place, where, opposingColumns, gated } = s
  valid(seed)
  const world = where === 'world',
    mandatory = where === 'required'
  if (
    !Object.hasOwn(rates, where) ||
    !Number.isInteger(opposingColumns) ||
    opposingColumns < 1 ||
    opposingColumns > 5
  )
    throw Error('Invalid site')
  if (
    world
      ? !Object.hasOwn(outdoors, place)
      : place !== f?.place || s.origin !== f.origin || s.site !== f.site || s.depth !== f.depth
  )
    throw Error('Wrong site')
  const key = world ? ['world', seed, place] : [f.origin, f.site, f.visit, seed, place]
  const clear = { id: 'clear', pattern: '' }
  if (roll([...key, 'gate'], 100) >= rates[where]) return clear
  const ids = world ? outdoors[place] : f.pool
  const eligible = []
  for (const [i, id] of ids.entries()) {
    if (mandatory && !themes[place][f.theme].slice(0, 2).includes(id)) continue
    const layouts = allowed(sources[id], mandatory, opposingColumns, gated)
    if (!layouts.length) continue
    eligible.push({ id, layouts })
    if (i === 0 && !world && rev !== 'uniform') eligible.push({ id, layouts })
  }
  if (!eligible.length) return clear
  const { id, layouts } = eligible[roll([...key, 'source'], eligible.length)]
  let usable =
    (rev === 'weighted-rotate' || rev === 'balanced') && layouts.length > 1
      ? layouts.filter((p) => p !== last.get(id))
      : layouts
  if (rev === 'balanced') {
    const hits = (p) => last.get(id + '/' + p) ?? 0
    const fewest = Math.min(...usable.map(hits))
    usable = usable.filter((p) => hits(p) === fewest)
  }
  const pattern = usable[roll([...key, 'shape', id], usable.length)]
  last.set(id, pattern)
  last.set(id + '/' + pattern, (last.get(id + '/' + pattern) ?? 0) + 1)
  return { id, pattern }
}
export function worldPlan(s) {
  if (s.where !== 'world') throw Error('Expected overworld site')
  return choose(s, undefined, new Map(), 'uniform')
}
export function assign(f, sites, rev = 'balanced') {
  if (!['uniform', 'weighted', 'weighted-rotate', 'balanced'].includes(rev) || f.version !== version)
    throw Error('Unknown study revision')
  const last = new Map(),
    seen = new Set()
  // Creation order, never exploration order. Track placement counts
  // during creation only. Eligibility and odds are independent of these counts.
  return sites
    .toSorted((a, b) => a.floor - b.floor || a.index - b.index)
    .map((s) => {
      if (s.where === 'world' || seen.has(s.seed) || s.floor < 0 || s.floor >= f.depth)
        throw Error('Invalid dungeon site')
      seen.add(s.seed)
      return { seed: s.seed, ...choose(s, f, last, rev) }
    })
}

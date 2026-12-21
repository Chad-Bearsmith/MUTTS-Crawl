// Bellwater · Flooded Belfry. Positions are tile indices in a fixed stride.
// The room graph, contents and appearance have independent random streams.
import { stream } from '../rules/construction.ts'
import type { Build } from '../rules/build.ts'
import type { EnemyPackage } from '../rules/creation.ts'
import type { SoloKind } from '../encounters/generate.ts'

export const stride = 80
export const directions = [-stride, 1, stride, -1]
export const at = (x: number, y: number) => x + y * stride
export const X = (p: number) => p % stride
export const Y = (p: number) => Math.floor(p / stride)
export const distance = (a: number, b: number) => Math.abs(X(a) - X(b)) + Math.abs(Y(a) - Y(b))
export function derive(seed: number, key: string) {
  let hash = (seed ^ 0x9a63be79) >>> 0
  for (const c of 'bellwater/belfry/1/' + key) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619)
  return hash >>> 0
}
export const moods = ['Stationary', 'Patrolling', 'Wandering', 'Aggressive', 'Timid'] as const
export type Mood = (typeof moods)[number]
export type Feature =
  'exit' | 'up' | 'down' | 'key' | 'chest' | 'secret' | 'valve' | 'merchant' | 'bell' | 'relic' | 'seal'
export type Site = { pos: number; kind: Feature; seed: number; model?: string }
export type Room = { center: number; name: string; id: number }
export type Spawn = {
  terrain?: import('../encounters/zonePlan.ts').Placement
  pos: number
  home: number
  seed: number
  mood: Mood
  kind: SoloKind
  tier: EnemyPackage
  group?: EnemyPackage[]
  rival?: Build
  guardian: boolean
}
export type Level = {
  seed: number
  rooms: Room[]
  sites: Site[]
  spawns: Spawn[]
  ground: Set<number>
  flood: Set<number>
  bridges: Set<number>
  vertical: Set<number>
  start: number
  end: number
}
export function design(seed: number, cycle: number) {
  const root = derive(seed, 'expedition/' + cycle)
  const r = stream(root)
  return { root, depth: 1 + r.draw(3), goal: r.pick(['bell', 'relic', 'seal'] as const) }
}
const names = [
  'Toll Gallery',
  'Chain Vault',
  'Echo Hall',
  'Vesper Court',
  'Cistern',
  'Broken Choir',
  'North Weir',
  'Bronze Arcade',
  'Chimeworks',
  'Bell Foundry',
  'Floodgate',
  'Rain Chapel',
]
export type Layout = 'classic' | 'belfry' | 'kiln'

// A Kiln may have one extra way back from a required side room. Compare only
// dry routes. The flooded treasury is never eligible, even after draining.
function kilnLink(
  count: number,
  dry: number[][],
  unused: number[][],
  start: number,
  via: number,
  end: number
) {
  const adj = Array.from({ length: count }, (): number[] => [])
  function link([a, b]: number[]) {
    adj[a].push(b)
    adj[b].push(a)
  }
  dry.forEach(link)
  function choices(room: number, visited = 0): number {
    if (room === end) return Number(Boolean(visited & (1 << via)))
    visited |= 1 << room
    let n = 0
    for (const next of adj[room]) if (!(visited & (1 << next))) n += choices(next, visited)
    return n
  }
  if (choices(start)) return
  function shortest() {
    const queue = [via],
      distance = Array<number>(count).fill(-1)
    distance[via] = 0
    for (const room of queue)
      for (const next of adj[room])
        if (distance[next] === -1) {
          distance[next] = distance[room] + 1
          queue.push(next)
        }
    return distance[start] + distance[end]
  }
  // Preserve the longest minimum trip, then favour more options. Break ties
  // by room order independently of the original edge shuffle.
  const minimum = shortest() - 2
  let best: { edge: number[]; length: number; paths: number } | undefined
  for (const edge of unused.sort(([a, b], [c, d]) => a - c || b - d)) {
    link(edge)
    const paths = choices(start),
      length = shortest()
    if (
      paths &&
      length >= minimum &&
      (!best || length > best.length || (length === best.length && paths > best.paths))
    )
      best = { edge, length, paths }
    for (const room of edge) adj[room].pop()
  }
  return best?.edge
}

export function floor(
  root: number,
  index: number,
  final?: 'bell' | 'relic' | 'seal',
  layout: Layout = 'classic'
): Level {
  const seed = derive(root, 'floor/' + index)
  const r = stream(derive(seed, 'plan'))
  const cols = r.pick([3, 4]),
    rows = 2 + r.draw(2)
  const ground = new Set<number>(),
    flood = new Set<number>(),
    bridges = new Set<number>(),
    vertical = new Set<number>()
  const titles = names.slice(),
    title = stream(derive(seed, 'names'))
  const rooms = Array.from({ length: cols * rows }, (_, id) => {
    const center = at(10 + 18 * (id % cols), 8 + 14 * Math.floor(id / cols))
    const w = 5 + r.draw(3),
      h = 4 + r.draw(2)
    for (let y = -h; y <= h; y++)
      for (let x = -w; x <= w; x++) {
        if (Math.abs(x) === w && Math.abs(y) === h) continue
        ground.add(center + at(x, y))
      }
    return { center, id, name: titles.splice(title.draw(titles.length), 1)[0] }
  })
  // Shuffle connections independently of room contents. A single flooded
  // bridge must separate a treasure chamber from the entire dry graph.
  const edges = rooms.flatMap(({ id }) =>
    [...(id % cols < cols - 1 ? [id + 1] : []), ...(id + cols < rooms.length ? [id + cols] : [])].map(
      (to) => [id, to]
    )
  )
  const ranked: number[][] = []
  while (edges.length) ranked.push(...edges.splice(r.draw(edges.length), 1))
  // Keep the plan stream for room assignments independent of the final graph.
  const loops = Array.from({ length: ranked.length - rooms.length - 1 }, () => !r.draw(3))
  const dry: number[][] = []
  function connect(edge: number[], wet = false) {
    const [a, b] = edge
    if (!wet) dry.push(edge)
    const dx = b - a === 1 ? 1 : stride,
      dy = dx === 1 ? stride : 1
    const length = dx === 1 ? 18 : 14
    for (let i = 0; i <= length; i++)
      for (let side = -1; side <= 1; side++) {
        const p = rooms[a].center + i * dx + side * dy
        ground.add(p)
        if (Math.abs(i - length / 2) <= 1) {
          bridges.add(p)
          if (dx === stride) vertical.add(p)
          if (wet) flood.add(p)
        }
      }
  }
  const order = rooms.slice()
  const take = () => order.splice(r.draw(order.length), 1)[0].center
  const start = take()
  // Leave some distance between stairs even on a small floor.
  order.sort((a, b) => distance(start, a.center) - distance(start, b.center))
  const end = order.pop()!.center
  const sites: Site[] = [],
    spawns: Spawn[] = []
  function place(kind: Feature, pos: number) {
    sites.push({ kind, pos, seed: derive(seed, kind + '/' + pos) })
  }
  place(index ? 'up' : 'exit', start)
  place(final ?? 'down', end)
  // Reserve both rooms even on keyless floors so later draws stay the same.
  const key = take(),
    wheel = take()
  if (layout === 'classic' || !final || final === 'relic') place('key', key)
  place('valve', wheel)
  const loot = stream(derive(seed, 'loot'))
  const treasure = 1 + loot.draw(Math.min(order.length, 3))
  for (let i = 0; i < treasure; i++) place('chest', take())
  const treasury = sites.find((t) => t.kind === 'chest')!.pos
  const vault = rooms.find((t) => t.center === treasury)!.id
  const group = rooms.map((t) => t.id)
  const spare: number[][] = []
  for (const edge of ranked) {
    if (edge.includes(vault)) continue
    const [a, b] = edge,
      prev = group[b]
    if (group[a] === prev) spare.push(edge)
    else {
      connect(edge)
      for (const t of rooms) if (group[t.id] === prev) group[t.id] = group[a]
    }
  }
  // Removing any one vertex of this rectangular grid leaves it connected.
  for (const [i, edge] of spare.entries()) if (!i || loops[i - 1]) connect(edge)
  if (layout === 'kiln' && final !== 'seal') {
    const room = (pos: number) => rooms.findIndex((r) => r.center === pos)
    const extra = kilnLink(
      rooms.length,
      dry,
      spare.filter((e) => !dry.includes(e)),
      room(start),
      room(final === 'bell' ? wheel : key),
      room(end)
    )
    if (extra) connect(extra)
  }
  connect(
    ranked.find((edge) => edge.includes(vault))!,
    true
  )
  if (loot.draw(3)) place('merchant', start + at(3, -2))
  // Branch secrets into their own eligible rooms. The entrance never pays for re-entry.
  const remote = rooms.filter((r) => r.center !== start && r.center !== treasury)
  for (let i = 0, n = loot.draw(3); i < n; i++)
    place('secret', remote[loot.draw(remote.length)].center + at(i ? -4 : 4, -3))
  const foes = stream(derive(seed, 'encounters'))
  const homes = rooms.map((t) => t.center).filter((p) => p !== start && p !== end)
  const n = 2 + foes.draw(Math.min(4, homes.length - 1))
  function spawn(home: number, guardian = false) {
    const mood = guardian ? 'Stationary' : foes.pick(moods)
    const kind: SoloKind = guardian
      ? 'Boss'
      : foes.pick(['Skirmish', 'Skirmish', 'Skirmish', 'Skirmish', 'Skirmish', 'Elite'] as const)
    spawns.push({
      home,
      pos: home + at(2, 1),
      seed: derive(seed, 'enemy/' + home),
      mood,
      kind,
      tier: 'Basic Foe',
      guardian,
    })
  }
  for (let i = 0; i < n - Number(final === 'seal'); i++)
    spawn(homes.splice(foes.draw(homes.length), 1)[0])
  if (final === 'seal') spawn(end, true)
  return { seed, ground, flood, bridges, vertical, rooms, sites, spawns, start, end }
}
export function path(from: number, to: number, open: (p: number) => boolean) {
  const queue = [from],
    via = new Map([[from, from]])
  for (let i = 0; i < queue.length; i++) {
    let p = queue[i]
    if (p === to) {
      const out: number[] = []
      while (p !== from) {
        out.push(p)
        p = via.get(p)!
      }
      return out.reverse()
    }
    for (const d of directions)
      if (!via.has(p + d) && open(p + d)) {
        via.set(p + d, p)
        queue.push(p + d)
      }
  }
  return []
}

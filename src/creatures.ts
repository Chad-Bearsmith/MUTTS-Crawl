import type { Unit } from './engine.ts'
import { roster } from './independent.ts'

export type Pool = 'enemy' | 'independent'
export type Footprint = { width: number; height: number; airborne: boolean }
type Creature = {
  pool: Pool | 'shared'
  size: Footprint
  facesLeft: boolean
  family: 'frog' | 'pip' | 'cog' | 'glim'
  hue: number
}

// Cosmetic families share a silhouette. Each palette applies to every pose and portrait.
const frog = {
  family: 'frog',
  size: { width: 128, height: 122, airborne: false },
  facesLeft: true,
} as const
const pip = { family: 'pip', size: { width: 88, height: 76, airborne: true }, facesLeft: false } as const
const cog = {
  family: 'cog',
  size: { width: 100, height: 72, airborne: true },
  facesLeft: false,
} as const
const glim = {
  family: 'glim',
  size: { width: 88, height: 68, airborne: true },
  facesLeft: false,
} as const
export const creatures = {
  frog: { ...frog, pool: 'enemy', hue: 0 },
  riverbell: { ...frog, pool: 'shared', hue: 106 },
  pip: { ...pip, pool: 'shared', hue: 0 },
  dawn: { ...pip, pool: 'shared', hue: -30 },
  cog: { ...cog, pool: 'independent', hue: 0 },
  verdigris: { ...cog, pool: 'independent', hue: 54 },
  glim: { ...glim, pool: 'independent', hue: 0 },
  sunset: { ...glim, pool: 'independent', hue: 90 },
} as const satisfies Record<string, Creature>
export type CreatureId = keyof typeof creatures
export type ArtId = 'rowan' | CreatureId
const hero = { size: { width: 120, height: 110, airborne: false }, facesLeft: false }
export const figures = { rowan: hero, ...creatures }

export function availableArt(pool: Pool) {
  return (Object.keys(creatures) as CreatureId[]).filter((id) => {
    const entry = creatures[id]
    return entry.pool === 'shared' || entry.pool === pool
  })
}

const foes = availableArt('enemy').filter((id) => creatures[id].family === 'frog')
const allies = availableArt('independent')
// Named examples keep their signature art. The same seed must preview and replay
// the same appearances regardless of draft, deployment order or combat draws.
export function castArt(seed?: number): Record<Unit, ArtId> {
  const cast: Record<Unit, ArtId> = { 0: 'rowan', 1: 'frog', pip: 'pip', cog: 'cog', glim: 'glim' }
  if (seed === undefined) return cast
  let x = seed ^ 0x69a14b23
  function pick<T>(pool: T[]) {
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
    return pool[(x >>> 0) % pool.length]
  }
  const enemy = pick(foes)
  cast[1] = enemy
  let options = allies.filter((id) => id !== enemy)
  for (const id of roster) {
    const chosen = pick(options)
    cast[id] = chosen
    options = options.filter((k) => creatures[k].family !== creatures[chosen].family)
  }
  return cast
}

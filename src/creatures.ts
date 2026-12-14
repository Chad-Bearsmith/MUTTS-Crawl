// Art selection has its own seed. No MUTTS stats, Tags or combat random draws.
export type Pool = 'enemy' | 'independent'
export type Footprint = { width: number; height: number; airborne: boolean }
type Creature = {
  pool: Pool | 'shared'
  size: Footprint
  facesLeft: boolean
}

export const creatures = {
  frog: { pool: 'enemy', size: { width: 92, height: 88, airborne: false }, facesLeft: true },
  pip: { pool: 'shared', size: { width: 67, height: 55, airborne: true }, facesLeft: false },
  cog: { pool: 'independent', size: { width: 73, height: 54, airborne: true }, facesLeft: false },
  glim: { pool: 'independent', size: { width: 64, height: 51, airborne: true }, facesLeft: false },
} as const satisfies Record<string, Creature>
export type CreatureId = keyof typeof creatures

export function availableArt(pool: Pool) {
  return (Object.keys(creatures) as CreatureId[]).filter((id) => {
    const entry = creatures[id]
    return entry.pool === 'shared' || entry.pool === pool
  })
}

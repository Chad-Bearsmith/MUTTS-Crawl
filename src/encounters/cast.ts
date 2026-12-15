// One silhouette can appear with different Skills. Cosmetic choices never
// consume combat draws and the same opponent persists across draft previews.
import { type ArtId, figures, type Pool } from '../creatures.ts'
import { nameRoll, damageOf, damageWords } from '../naming.ts'
import { stream } from '../rules/construction.ts'
import type { Combat } from '../rules/combat.ts'
import type { Kind } from './generate.ts'
type Form = {
  family: string
  name: string
  pool: Pool | 'shared'
  cell?: number
  original?: ArtId
  hues: readonly number[]
  airborne?: boolean
  variant?: boolean
}
export const forms: Form[] = [
  { family: 'frog', name: 'Lantern Frog', pool: 'enemy', original: 'frog', hues: [0, 106, -56] },
  { family: 'pip', name: 'Bellcat', pool: 'shared', original: 'pip', hues: [0, -30, 128] },
  { family: 'cog', name: 'Clock Owl', pool: 'independent', original: 'cog', hues: [0, 54, -94] },
  { family: 'glim', name: 'Star Wisp', pool: 'independent', original: 'glim', hues: [0, 90, -72] },
  { family: 'courier', name: 'Courier', cell: 0, pool: 'shared', hues: [0, 169, 47] },
  { family: 'gryphon', name: 'Gryphon', cell: 1, pool: 'shared', hues: [0, 68, -63] },
  { family: 'scarab', name: 'Scarab', cell: 2, pool: 'shared', hues: [0, 124, -85] },
  { family: 'fox', name: 'Reed Fox', cell: 3, pool: 'shared', hues: [0, -42, 163] },
  { family: 'stump', name: 'Rootling', cell: 4, pool: 'shared', hues: [0, 74, -72] },
  { family: 'golem', name: 'Belltower', cell: 5, pool: 'enemy', hues: [0, -42, 146] },
  {
    family: 'teapot',
    name: 'Tea Spirit',
    cell: 6,
    pool: 'independent',
    hues: [0, 98, -75],
    airborne: true,
  },
  { family: 'owl', name: 'Snow Owl', cell: 7, pool: 'independent', hues: [0, 55, 155], airborne: true },
  { family: 'courier', name: 'Postmaster', variant: true, cell: 8, pool: 'shared', hues: [0, 105, -73] },
  {
    family: 'gryphon',
    name: 'Ibis Gryphon',
    variant: true,
    cell: 9,
    pool: 'shared',
    hues: [0, 102, -104],
  },
  {
    family: 'scarab',
    name: 'Geode Scarab',
    variant: true,
    cell: 10,
    pool: 'shared',
    hues: [0, -100, 110],
  },
]
export type Look = {
  style?: import('../world/style.ts').Style
  form: Form
  hue: number
  name: string
  flip: boolean
  airborne: boolean
}
export function appearance(form: Form, palette: number, allied: boolean, name: string): Look {
  const old = form.original && figures[form.original]
  return {
    form,
    hue: form.hues[palette],
    name,
    flip: (old ? old.facesLeft : true) === allied,
    airborne: old ? old.size.airborne : !!form.airborne,
  }
}
export const hero: Form = {
  family: 'rowan',
  original: 'rowan',
  name: 'Rowan',
  pool: 'independent',
  hues: [0],
}
export function cast(c: Combat, kind: Kind, allies?: Record<string, Look>) {
  const result: Record<string, Look> = { player: allies?.player ?? appearance(hero, 0, true, 'Rowan') }
  const used = new Set<string>()
  // Select Enemy forms first so a player's Independent cannot reroll the group.
  for (const u of [...c.state.field].sort((a, b) => Number(a.allied) - Number(b.allied))) {
    if (u.id === 'player') continue
    if (u.allied && allies?.[u.id]) {
      result[u.id] = allies[u.id]
      continue
    }
    const pick = nameRoll(c.seed, u.id)
    const r = stream(
      (c.seed ^
        Math.imul(u.allied ? Object.keys(result).length : 1 + Number(u.id.slice(5)), 0x584a3bc5)) >>>
        0
    )
    const pool = forms.filter(
      (f) =>
        f.family !== 'golem' &&
        !used.has(f.family) &&
        (f.pool === 'shared' || f.pool === (u.allied ? 'independent' : 'enemy'))
    )
    const form = kind === 'Boss' && !u.allied ? forms.find((f) => f.family === 'golem')! : r.pick(pool)
    used.add(form.family)
    const damage = u.catalog.map((i) => damageOf(i.purchase.labels)).find(Boolean)
    const prefix = pick(damage ? damageWords[damage] : 'Bridge River Mill')
    result[u.id] = appearance(
      form,
      r.draw(form.hues.length),
      u.allied,
      u.body?.name ?? prefix + ' ' + form.name
    )
  }
  return result
}

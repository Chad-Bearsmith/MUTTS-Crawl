// One silhouette can appear with different Skills. Cosmetic choices never
// consume combat draws and the same opponent persists across draft previews.
import { nameRoll, damageOf, damageWords } from '../naming.ts'
import { stream } from '../rules/construction.ts'
import type { Combat } from '../rules/combat.ts'
import type { Kind } from './generate.ts'
type Form = {
  family: string
  name: string
  pool: 'enemy' | 'independent' | 'shared' | 'player'
  airborne?: boolean
  variant?: boolean
}
export const forms: Form[] = [
  { family: 'frog', name: 'Lantern Frog', pool: 'enemy' },
  { family: 'pip', airborne: true, name: 'Bellcat', pool: 'shared' },
  { family: 'cog', airborne: true, name: 'Clock Owl', pool: 'independent' },
  { family: 'glim', airborne: true, name: 'Star Wisp', pool: 'independent' },
  { family: 'courier', name: 'Undead Courier', pool: 'shared' },
  { family: 'gryphon', name: 'Gryphon', pool: 'shared' },
  { family: 'scarab', name: 'Scarab', pool: 'shared' },
  { family: 'fox', name: 'Reed Fox', pool: 'shared' },
  { family: 'stump', name: 'Rootling', pool: 'shared' },
  { family: 'golem', name: 'Belltower', pool: 'enemy' },
  {
    family: 'teapot',
    name: 'Porcelain Carp',
    pool: 'independent',
    airborne: true,
  },
  { family: 'owl', name: 'Snow Owl', pool: 'independent', airborne: true },
  { family: 'courier', name: 'Postmaster', variant: true, pool: 'shared' },
  {
    family: 'gryphon',
    name: 'Ibis Gryphon',
    variant: true,
    pool: 'shared',
  },
  {
    family: 'scarab',
    name: 'Geode Scarab',
    variant: true,
    pool: 'shared',
  },
]
// The alternate drawing is cosmetic. All masters keep their original colors.
export type Look = { form: Form; drawing: number; name: string }
export function appearance(form: Form, drawing: number, name: string): Look {
  return {
    form,
    drawing: form.family === 'teapot' || (form.variant && form.family === 'courier') ? drawing % 2 : 0,
    name,
  }
}
export const hero: Form = { family: 'rowan', name: 'Rowan', pool: 'player' }
export function cast(c: Combat, kind: Kind, allies?: Record<string, Look>) {
  const result: Record<string, Look> = { player: allies?.player ?? appearance(hero, 0, 'Rowan') }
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
        Math.imul(
          u.allied || u.owner ? Object.keys(result).length : 1 + Number(u.id.slice(5)),
          0x584a3bc5
        )) >>>
        0
    )
    const pool = forms.filter(
      (f) =>
        f.family !== 'golem' &&
        !used.has(f.family) &&
        (f.pool === 'shared' || f.pool === (u.allied || u.owner ? 'independent' : 'enemy'))
    )
    const form =
      kind === 'Boss' && !u.allied && !u.owner ? forms.find((f) => f.family === 'golem')! : r.pick(pool)
    used.add(form.family)
    const damage = u.catalog.map((i) => damageOf(i.purchase.labels)).find(Boolean)
    const prefix = pick(damage ? damageWords[damage] : 'Bridge River Mill')
    result[u.id] = appearance(form, r.draw(2), u.body?.name ?? prefix + ' ' + form.name)
  }
  return result
}
export function modelOf({ form: f, drawing }: Look) {
  if (f.pool === 'player') return f.name
  if (f.variant)
    return f.family === 'courier' ? (drawing % 2 ? 'B1' : 'A1') : f.family === 'gryphon' ? 'B2' : 'B3'
  const models: Record<string, string> = {
    courier: 'C01',
    frog: 'C02',
    golem: 'C03',
    gryphon: 'C04',
    fox: 'C05',
    scarab: 'C06',
    stump: 'C07',
    pip: 'C08',
    cog: 'C17',
    glim: 'C18',
    owl: 'C20',
    teapot: drawing % 2 ? 'B4' : 'A4',
  }
  return models[f.family]
}

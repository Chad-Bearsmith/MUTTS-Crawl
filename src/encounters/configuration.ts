// Deployment and Summon keep one command per owner Zone. Saved adjustments
// are indexes into these local choices, never imported actor or Boon names.
import type { Combat, Input } from '../rules/combat.ts'
import { deploymentZones } from '../rules/combat.ts'
import { nameOf } from '../rules/conditions.ts'
import type { Unit } from '../rules/runtime.ts'

type Starts = Record<string, string[]>
type Placement = Extract<Input, { type: 'deploy' | 'summon' }>
export type Setup = {
  units: { id: string; zones?: (number | null)[]; initial: Starts }[]
}
export type Settings = { positions: number[]; unchecked: number[] }

export function startingBoons(u: Unit) {
  const starts: Starts = Object.create(null)
  for (const { purchase: p } of u.catalog) {
    if (!p.labels.includes('Activated')) continue
    starts[p.name] = p.bindings.some((b) => b.id === 'restriction.x-activation')
      ? []
      : u.conditions
          .filter((t) => t.origin === p.name && t.kind === 'Boon' && t.static !== undefined)
          .map(nameOf)
  }
  return starts
}

export function deploymentSetup(c: Combat, zone: number, actor = 'player'): Setup {
  const allowed = deploymentZones(c)
  return {
    units: c.state.field
      .filter((u) => u.id === actor || u.owner === actor)
      .map((u) => {
        if (u.id === actor) return { id: u.id, initial: startingBoons(u) }
        const body = u.body!
        const forced = body.bindings.some((b) => b.id === 'independent.x-summon')
        const zones: (number | null)[] = forced
          ? [null]
          : body.labels.includes('Detached')
            ? [...allowed]
            : [zone]
        if (!forced && body.labels.includes('Summon')) zones.push(null)
        return { id: u.id, zones, initial: forced ? {} : startingBoons(u) }
      }),
  }
}
export function defaultSettings(form: Setup): Settings {
  return { positions: form.units.filter((u) => u.zones).map(() => 0), unchecked: [] }
}
export function hasSettings(form: Setup) {
  return form.units.some(
    (u) => (u.zones?.length ?? 0) > 1 || Object.values(u.initial).some((a) => a.length)
  )
}
export function configure(cmd: Placement, form: Setup, settings = defaultSettings(form)): Placement {
  const { positions, unchecked } = settings
  if (!Array.isArray(positions) || !Array.isArray(unchecked))
    throw Error('Invalid deployment selections')
  let position = 0,
    flag = 0
  const independents: Record<string, number | null> = {}
  const activated: Record<string, Starts> = {}
  for (const { id, zones, initial } of form.units) {
    if (zones) {
      const n = positions[position++]
      if (!Number.isSafeInteger(n) || n < 0 || n >= zones.length) throw Error('Invalid placement')
      independents[id] = zones[n]
    }
    const chosen = Object.fromEntries(
      Object.entries(initial).map(([name, boons]) => [
        name,
        boons.filter(() => !unchecked.includes(flag++)),
      ])
    )
    if (independents[id] !== null && Object.keys(chosen).length) activated[id] = chosen
  }
  if (
    position !== positions.length ||
    unchecked.length > flag ||
    unchecked.some(
      (n, i) => !Number.isSafeInteger(n) || n < 0 || n >= flag || (i > 0 && n <= unchecked[i - 1])
    )
  )
    throw Error('Invalid Boon selections')
  if (cmd.type === 'summon') return { ...cmd, activated: activated[cmd.id] }
  return {
    type: 'deploy',
    zone: cmd.zone,
    independents,
    ...(Object.keys(activated).length ? { activated } : {}),
  }
}

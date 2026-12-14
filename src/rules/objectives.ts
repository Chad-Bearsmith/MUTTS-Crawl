// SRD 33 Objectives & Obstacles. Scenario data declares the goal, who
// benefits and whether achieving it ends combat. No implicit BP or loot.
import type { Encounter } from './encounter.ts'
import type { Unit } from './runtime.ts'
import { spendPoint } from './rounds.ts'
export type Goal = { name: string; allied: boolean; endsCombat?: boolean } & (
  | { kind: 'task'; zone: number; points: number }
  | { kind: 'occupy'; zone: number; entities: string[] }
  | { kind: 'protect'; zone: number; throughRound: number }
  | { kind: 'clear'; environment: string }
)
export type Objective = Goal & { progress: number; status: 'open' | 'completed' | 'failed' }
export function objectives(goals: Goal[], s: Encounter): Objective[] {
  const names = new Set<string>()
  return goals.map((g) => {
    if (!g.name.trim() || names.has(g.name)) throw Error('Invalid Objective name')
    names.add(g.name)
    if ('zone' in g && (!Number.isInteger(g.zone) || g.zone < 1 || g.zone > 5))
      throw Error('Invalid Objective zone')
    switch (g.kind) {
      case 'task':
        if (!Number.isSafeInteger(g.points) || g.points < 1) throw Error('Invalid AP requirement')
        break
      case 'occupy':
        if (!g.entities.length || g.entities.some((id) => !s.field.some((u) => u.id === id)))
          throw Error('Missing Objective entity')
        break
      case 'protect':
        if (!Number.isSafeInteger(g.throughRound) || g.throughRound < 1) throw Error('Invalid round')
        break
      case 'clear':
        if (!Object.hasOwn(s.environments, g.environment)) throw Error('Missing Environmental Zone')
        break
      default:
        throw Error('Unknown Objective')
    }
    return { ...g, status: 'open', progress: 0 }
  })
}
export function work(list: Objective[], name: string, u: Unit, payer: Unit) {
  const g = list.find((t) => t.name === name)
  if (!g || g.status !== 'open' || g.kind !== 'task' || g.allied !== u.allied || u.zone !== g.zone)
    throw Error('Ineligible Objective')
  spendPoint(u, payer)
  g.progress++
}
export function assess(list: Objective[], s: Encounter, roundEnded = false) {
  for (const g of list) {
    if (g.status !== 'open') continue
    switch (g.kind) {
      case 'task':
        if (g.progress === g.points) g.status = 'completed'
        break
      case 'occupy':
        g.progress = g.entities.filter((id) =>
          s.field.some((u) => u.id === id && !u.removed && u.zone === g.zone)
        ).length
        if (g.progress === g.entities.length) g.status = 'completed'
        break
      case 'protect':
        if (s.field.some((u) => !u.removed && u.allied !== g.allied && u.zone === g.zone))
          g.status = 'failed'
        else if (roundEnded && s.time.round >= g.throughRound) g.status = 'completed'
        break
      case 'clear':
        if (s.environments[g.environment].effects.every((c) => c.magnitude === 0)) g.status = 'completed'
        break
    }
  }
}

// Out-of-combat Objectives have no generic progress meter. A scenario
// supplies the consequences of a choice, including alternate routes.
export type Obstacle = { name: string; success: string; failure: string; difficulty: number }
export type ActiveObjective = {
  name: string
  obstacles: Obstacle[]
  outcomes: string[]
  completed: boolean
}
export function beginObjective(name: string, obstacles: Obstacle[]): ActiveObjective {
  const seen = new Set<string>()
  if (!name.trim()) throw Error('Missing Objective')
  for (const t of obstacles) {
    if (
      !t.name.trim() ||
      seen.has(t.name) ||
      !t.success.trim() ||
      !t.failure.trim() ||
      t.success === t.failure ||
      !Number.isSafeInteger(t.difficulty)
    )
      throw Error('Expected distinct Obstacle outcomes')
    seen.add(t.name)
  }
  return { name, obstacles, outcomes: [], completed: false }
}

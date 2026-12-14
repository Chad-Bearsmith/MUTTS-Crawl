// Use the current duel rules for fixed test loadouts and procedural builds.
export * from '../src/engine.ts'
import { restoreDuel, step, type Command } from '../src/engine.ts'
import type { Choice } from '../src/generation.ts'
import type { IndependentId } from '../src/independent.ts'
export function start(seed: number, choice?: Choice, fixed: readonly IndependentId[] = []) {
  return restoreDuel(seed, choice, fixed)
}
export function replay(seed: number, commands: Command[], choice?: Choice, fixed?: IndependentId[]) {
  return commands.reduce(step, start(seed, choice, fixed))
}

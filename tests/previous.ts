// Keep the original duel and generator regression fixtures pinned to their save versions.
export * from '../src/engine.ts'
import { restoreDuel, step, type Command } from '../src/engine.ts'
import type { Choice, Generator } from '../src/generation.ts'
import type { IndependentId } from '../src/independent.ts'
export function start(
  seed: number,
  choice?: Choice,
  fixed: readonly IndependentId[] = [],
  generator: Generator = 'bellwater-2'
) {
  return restoreDuel(seed, choice, fixed, generator)
}
export function replay(seed: number, commands: Command[], choice?: Choice, fixed?: IndependentId[]) {
  return commands.reduce(step, start(seed, choice, fixed))
}

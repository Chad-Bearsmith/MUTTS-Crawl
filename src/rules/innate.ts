import { random } from '../random.ts'

// Review 14. A bias for eligible designs, never a legality or BP gate.
// Use a separate draw so the rest of a Build cannot change with this roll.
// 10%, 35%, 60%, 85% at 100, 125, 150, 175 BP. Keep both routes possible.
export function favorInnate(seed: number, points: number) {
  const chance = Math.max(5, Math.min(90, points - 90))
  return random({ rng: (seed ^ 0x6df3a40b) >>> 0 }, 100) < chance
}

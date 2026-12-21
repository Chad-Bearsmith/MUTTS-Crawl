// Both the calibration studies and the live game use the approved catalogue.
export * from '../../../src/encounters/zones.ts'
import { sources, environment } from '../../../src/encounters/zones.ts'
const bane = (label, magnitude, x) => ({ kind: 'Bane', label, magnitude, x })

// Rejected AP variants are negative controls only.
export const stressOnly = { toll: 'Toll', valve: 'Vent', haul: 'Haul' }
export function stressEnvironment(id, pattern, removeAP = false) {
  const result = environment(id, pattern)
  if (['jet', 'signal'].includes(id)) result[sources[id].name].effects.pop()
  if (!removeAP && stressOnly[id])
    result[sources[id].name].effects[0] = bane('Compel X', 5, stressOnly[id])
  return result
}

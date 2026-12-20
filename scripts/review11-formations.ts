// Headless Build Review 11 only. Require an observed formation before
// making it eligible. No extrapolation to untested higher-tier groups.
import type { Build } from '../src/rules/build.ts'
import { powerValue } from '../src/encounters/scaling.ts'
import { stream } from '../src/rules/construction.ts'

const groups = [
  [125, 'ff'],
  [140, 'fff'],
  [140, 'ef'],
  [150, 'ffff'],
  [150, 'ee'],
] as const
export function groupOptions(build: Build) {
  const power = powerValue(build)
  return groups.filter(([min]) => power >= min).map(([, code]) => code)
}
export function drawGroup(build: Build, seed: number) {
  const forms = groupOptions(build)
  if (!forms.length) return
  return [...stream(seed).pick(forms)].map((t) =>
    t === 'e' ? ('Basic Elite' as const) : ('Basic Foe' as const)
  )
}

// Earlier regression fixtures address specific sites, shop rolls and combat
// options in the v17 valley. Keep them on the same generator as those saves.
import { journey, valleyGenerator } from '../src/journey/journey.ts'
export function valleyJourney(...args: Parameters<typeof journey>) {
  const [seed, choice, identity, legacy, generator = valleyGenerator] = args
  return journey(seed, choice, identity, legacy, generator)
}

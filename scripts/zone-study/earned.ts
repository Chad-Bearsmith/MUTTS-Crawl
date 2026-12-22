// Frozen 0.8.22 history. The four generators recorded identical commands.
// The old retreat sales must replay, but can no longer fund a new purchase.
import {
  restore,
  currentGenerator,
  hazardGenerator,
  variedZoneGenerator,
  fixedZoneGenerator,
} from '../../src/journey/journey.ts'
import captured from './earned-0822.json' with { type: 'json' }

export function earnedRemoval(
  generator:
    | typeof currentGenerator
    | typeof hazardGenerator
    | typeof variedZoneGenerator
    | typeof fixedZoneGenerator = currentGenerator
) {
  return restore(JSON.stringify({ ...captured, generator }))
}

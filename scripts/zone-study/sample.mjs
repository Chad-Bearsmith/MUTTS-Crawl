// Keep the test sample independent of gameplay, especially seed % 4 used
// by the scripted deployment policy. Never select by raw low seed bits.
import { createHash } from 'node:crypto'
export function sample(seed) {
  return (
    createHash('sha256')
      .update('31c/fight/' + seed)
      .digest()[0] < 32
  )
}

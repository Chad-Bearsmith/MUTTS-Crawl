// Use the Review 43 saves to compare direct state with a full legacy replay.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { advance, encode, readReplay, playAction, restore } from '../../src/journey/journey.ts'
import { currentState, encodeState, decodeState } from '../../src/journey/direct.ts'
const [dir, offset = '0', stride = '1'] = process.argv.slice(2)
const files = readdirSync(dir)
  .filter((f) => /^\d+-(direct|treasure)(-(combat|training|upgrade))?\.(save|long)$/.test(f))
  .sort()
assert(files.length)
for (let n = +offset; n < files.length; n += +stride) {
  const file = files[n],
    raw = readFileSync(join(dir, file), 'utf8')
  try {
    const t = performance.now(),
      j = restore(raw),
      full = performance.now() - t
    assert.equal(encode(j), raw)
    const { ticks } = readReplay(raw)
    const saved = encodeState(j)
    const start = performance.now(),
      resumed = decodeState(saved),
      quick = performance.now() - start
    assert.deepEqual(resumed, currentState(j), file)
    assert.ok(encodeState(resumed) === saved)
    const next = j.training
      ? { type: 'training', train: [] }
      : j.party.pending
        ? { type: 'upgrade' }
        : j.battle
          ? { type: 'pick', index: 0 }
          : { type: 'townRest' }
    const intended = advance(j, next)
    const after = playAction(resumed, next)
    assert.deepEqual(after, currentState(intended), file)
    assert.deepEqual(decodeState(encodeState(after)), after, file)
    console.log(
      file,
      j.history.length,
      ticks,
      full.toFixed(1),
      quick.toFixed(1),
      Buffer.byteLength(saved)
    )
  } catch (e) {
    console.error(file, e.stack.slice(0, 900))
    process.exitCode = 1
  }
}

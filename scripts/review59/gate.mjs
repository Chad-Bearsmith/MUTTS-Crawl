// Isolate the first unlimited supported cleanse that turned a short win into
// a long fight. Price every alternative on the same Skill at the same BP.
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { matchup, play } from '../review58/pacing.mjs'
import { stream, compile } from '../../src/rules/construction.ts'
import { revise } from './variant.mjs'

const b = JSON.parse(gunzipSync(readFileSync(new URL('./earned.json.gz', import.meta.url))))[
  'bank-61-saved'
]
for (const [mode, expected] of [
  ['live', 4],
  ['unlimited', 111],
  ['two free', 12],
  ['charged', 5],
]) {
  const m = matchup(b, stream((4169 ^ 0x59a572) >>> 0).draw(2 ** 32), 'final', undefined, b)
  assert.equal(m.spec.seed, 795588663)
  if (mode !== 'live') revise(m, 'full')
  if (mode === 'unlimited' || mode === 'two free') {
    const guard = m.spec.enemies[0].build.skills.find((p) => p.labels.includes('Defend'))
    assert(guard.labels.includes('6 Charges'))
    const tags = guard.bindings
      .filter((t) => t.id !== 'restriction.charges')
      .map((t) => (mode === 'two free' && t.id === 'unique.innate' ? { id: 'unique.n-free', n: 2 } : t))
    Object.assign(guard, compile(guard.name, guard.points, tags))
  }
  const result = play(m)
  console.log(mode, result.outcome, result.round, result.steps)
  assert.equal(result.round, expected)
}

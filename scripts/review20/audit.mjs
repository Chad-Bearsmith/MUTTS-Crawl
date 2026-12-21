// Verify every frozen party against its first crossing and reproduce the deck.
// Pass the earlier Review 19 directory to also verify the common states.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { checkpoint, pairs, schedule } from '../review19/play.mjs'
import { town } from './study.mjs'
const [root, earlier] = process.argv.slice(2)
const read = (seed, suffix) =>
  JSON.parse(gunzipSync(readFileSync(join(root, 'town', seed + '-take.' + suffix + '.gz'))))
const targets = [125, 137.5, 150, 175, 187.5, 200, 225, 237.5, 250, 275, 287.5, 300]
const earned = [],
  projection = []
let previous = 0,
  commands = 0
for (const seed of pairs) {
  const { rows } = read(seed, 'data')
  const { history, choice } = read(seed, 'save')
  commands += history.length
  assert.equal(history.length, rows.at(-1).commands)
  assert.equal(rows.at(-1).attempt, 160)
  assert(rows.every((x, i) => x.attempt === i && x.seed === seed))
  for (const t of targets) {
    const first = rows.find((r) => r.power >= t)
    const j = town(root, seed, t)
    assert.equal(!!first, !!j)
    if (!j) continue
    for (const [k, v] of Object.entries(first)) assert.deepEqual(j.info[k], v)
    assert.equal(j.choice, choice)
    if (earlier && [150, 200].includes(t)) {
      assert.deepEqual(j.party, checkpoint(earlier, seed, 'take', t).party)
      previous++
    }
    earned.push({ seed, target: t, power: j.info.power, attempt: j.info.attempt })
  }
  projection.push(town(root, seed, 287.5, 'probe').info)
}
const deck = schedule(201)
const control = schedule(202)
assert.equal(new Set([...deck, ...control].map((r) => r.draw)).size, 128)
const result = { earned, projection, commands, deck, control }
writeFileSync(join(root, 'audit.json'), JSON.stringify(result))
console.log(
  earned.length,
  'first crossings,',
  previous,
  'prior states and',
  commands,
  'Journey commands'
)

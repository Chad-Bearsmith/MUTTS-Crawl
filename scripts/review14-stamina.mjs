// Isolate the common source of opening AP in the three fastest Boss plans.
// Only Hold Fast changes. Initiative must match. The AP grant may change.
import assert from 'node:assert/strict'
import { join, basename } from 'node:path'
import { mkdirSync, existsSync } from 'node:fs'
import { trial, load, parties } from './review13.mjs'
import { kit } from './review14-builds.mjs'
import { high, context, purchase, assertPriced, clean, read, save } from './review14.mjs'
import { enemyPlan } from '../src/rules/enemy.ts'
import { stream } from '../src/rules/construction.ts'
import { schedule } from './review12.mjs'

const [root, out, start = '0', stride = '1'] = process.argv.slice(2)
const files = parties(root).filter((f) => f.endsWith('-200.gz') && load(f).party.build.skills.some(high))
const dir = join(out, 'stamina')
mkdirSync(dir, { recursive: true })
const plans = ['Kiln', 'Molting', 'Marksman']
const other = schedule(1, 0xc0ffee14)
function condition(spec, copy) {
  const v = kit(clean(spec), 'late', copy)
  const b = v.enemies[0].build
  const i = b.skills.findIndex((p) => p.name === 'Hold Fast')
  assert(i >= 0)
  const p = b.skills[i]
  b.skills[i] = purchase(p, [...p.bindings, { id: 'restriction.if-wounded' }], context(b))
  return assertPriced(spec, v)
}
for (const [i, file] of files.entries()) {
  if (i % +stride !== +start) continue
  const dest = join(dir, basename(file))
  if (existsSync(dest)) continue
  const base = read(join(root, 'live', basename(file)))
  const draws = [...base.map((r) => r.draw), ...other].filter((d) =>
    plans.includes(enemyPlan(stream(d).draw(2 ** 32)))
  )
  assert.equal(draws.length, 12)
  const rows = draws.map((draw) => {
    const copy = load(file)
    const arm = other.includes(draw) ? 'freshStamina' : 'stamina'
    const r = trial(copy, draw, 'Heroic Boss', arm, (s) => condition(s, copy))
    assert(!r.stopped)
    return r
  })
  save(dest, rows)
  console.log(basename(file), rows.length)
}

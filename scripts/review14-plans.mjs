// Compare five specific routes through a Defend to the exact same opponent.
// Withhold ten fresh opponent seeds, one of each plan, for a second check.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { existsSync, mkdirSync } from 'node:fs'
import { trial, load, parties } from './review13.mjs'
import { kit } from './review14-builds.mjs'
import { high, context, purchase, assertPriced, paired, clean, read, save } from './review14.mjs'
import { schedule } from './review12.mjs'

const [root, out, start = '0', stride = '1'] = process.argv.slice(2)
const all = parties(root).filter((f) => f.endsWith('-200.gz') && load(f).party.build.skills.some(high))
const holdout = schedule(1, 0xc0ffee14)
assert(!holdout.some((n) => schedule(3).includes(n)))
function personalize(spec, j) {
  const v = kit(spec, 'late', j)
  const b = v.player
  const ctx = context(b)
  const chosen = {
    12: 'Spar Thrust',
    16: 'Loose End',
    29: 'Hear Ye',
    51: 'High Note',
    9: 'Hook and Tear',
  }[j.seed]
  const index = b.skills.findIndex((p) => p.name === chosen)
  const prior = b.skills[index]
  let tags
  if (['Loose End', 'High Note'].includes(chosen)) {
    // The fixed-budget Passive supplies Hidden. Reinvest the overlapping
    // reaction in the signature (only the Psychic note on Divided Note).
    const trigger = prior.bindings.find((t) => t.id === 'trigger.on-x')
    assert.equal(trigger.x, chosen === 'High Note' ? 'Psychic' : 'Slashing')
    tags = [
      { id: 'function.reaction' },
      trigger,
      { id: 'effect.support' },
      { id: 'unique.n-free', n: 1 },
      { id: 'restriction.self-active' },
      { id: 'restriction.if-not-targeted' },
      { id: 'range.self-only' },
      { id: 'restriction.cooldown-1' },
    ]
  } else {
    // A precise thrust, an unwounded opening only, or a counter that still
    // requires actual targeting. No opponent information enters this choice.
    tags = prior.bindings.filter(
      (t) => !(chosen === 'Hear Ye' && t.id === 'unique.unreducable') && t.id !== 'unique.unopposable'
    )
    tags.push({ id: 'unique.undefendable' })
  }
  const changed = purchase(prior, tags, ctx)
  if (chosen === 'Hook and Tear') assert(changed.labels.includes('If Targeted'))
  b.skills[index] = changed
  return assertPriced(spec, v)
}
for (const [i, f] of all.entries()) {
  if (i % +stride !== +start) continue
  const j = load(f)
  const dest = join(out, 'plans', j.stats.priority + '-' + j.seed + '.gz')
  mkdirSync(join(out, 'plans'), { recursive: true })
  if (existsSync(dest)) continue
  const rows = []
  const base = read(join(root, 'live', f.split('/').at(-1)))
  const play = (draw, arm, change) => {
    const copy = structuredClone(j)
    return trial(copy, draw, 'Heroic Boss', arm, (s) => change(clean(s), copy))
  }
  for (const draw of holdout) {
    const control = play(draw, 'freshLate', (s, c) => kit(s, 'late', c))
    const candidate = play(draw, 'freshPlans', personalize)
    paired(candidate, control)
    rows.push(control, candidate)
  }
  for (const r of base) {
    const candidate = play(r.draw, 'plans', personalize)
    paired(candidate, r)
    rows.push(candidate)
  }
  save(dest, rows)
  console.log(j.seed, j.stats.priority, rows.length)
}

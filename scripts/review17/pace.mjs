// Review-only AI preference. Keep the usual movement, recovery, reactions
// and AP rules. A leading final guardian avoids a second Action Attack
// before the player's first turn. Unchanged legs use their matched result.
import { registerHooks } from 'node:module'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
let enabled = false
let blocks = 0
globalThis.prioritizeSetup = (c, actor, options) => {
  const round = c.state.time.round
  const attack = (p) => p.fn === 'Action' && p.labels.includes('Attack')
  if (
    enabled &&
    c.order[0].id === actor.id &&
    round === 1 &&
    actor.catalog.some((x) => x.uses.round === round && attack(x.purchase))
  ) {
    const left = options.filter((o) => !o.skill || !attack(o.skill))
    if (left.length !== options.length) blocks++
    return left
  }
  return options
}
let active = false
registerHooks({
  load(url, context, nextLoad) {
    const item = nextLoad(url, context)
    if (!url.endsWith('/src/encounters/decisions.ts')) return item
    const src = item.source.toString()
    const key = 'planTurn(c, actor, actions(c, actor.id).options)'
    assert.equal(src.split(key).length, 2)
    active = true
    return {
      ...item,
      source: src.replace(
        key,
        'planTurn(c, actor, globalThis.prioritizeSetup(c,actor,actions(c,actor.id).options))'
      ),
    }
  },
})
const { load } = await import('../review13.mjs')
const { seeds } = await import('../review15-earn.mjs')
const { entries } = await import('../review16.mjs')
const { branch } = await import('./routes.mjs')
const { stream } = await import('../../src/rules/construction.ts')
assert(active)

// Confirm the combined policy on later visits, before looking at outcomes.
function followup(j) {
  const results = []
  for (const e of entries(j, 32)) {
    const { seed, k, index, count, draw, a } = e.meta
    if (k < 16) continue
    const tier = stream((draw ^ 0x41acd8b2) >>> 0).draw(3) === 0 ? 'Heroic Boss' : 'Heroic Elite'
    const leg = branch(e, count === 2, (j, i, resolve, out) => {
      enabled = true
      blocks = 0
      const trial = resolve(j, i, tier).r
      enabled = false
      assert.equal(trial.plan, a)
      return { ...out, final: trial }
    })
    results.push({ seed, index, k, count, draw, a, tier, ...leg })
  }
  assert.equal(results.length, 32)
  return results
}

const [dir, root, cohort, start = '0', stride = '1'] = process.argv.slice(2)
for (const [i, seed] of seeds.entries()) {
  if (i % +stride !== +start) continue
  const { j, row } = load(join(dir, seed + '-take.replay.gz'))
  if (row.band !== 200) continue
  if (cohort === 'followup') {
    if (![8, 36, 16, 26].includes(seed)) continue
    const cases = followup(j)
    writeFileSync(join(root, 'followup-' + seed + '.json'), JSON.stringify(cases))
    console.log(seed, cases.filter((r) => r.final?.won).length)
    continue
  }
  const file = join(root, 'paced', cohort + '-' + seed + '.json')
  if (existsSync(file)) continue
  const base = JSON.parse(readFileSync(join(root, cohort, seed + '.json')))
  const results = []
  for (const e of entries(j, 16)) {
    const r = base[results.length]
    assert.equal(e.meta.draw, r.draw)
    const src = r.lower ?? r.current
    const match = structuredClone(src)
    const keys = ['current', 'elite'].filter((key) => src[key]?.first === 'enemy0')
    if (keys.length)
      branch(e, !!r.lower, (j, i, resolve, out) => {
        assert.deepEqual(out.stairs, src.stairs)
        for (const key of keys) {
          enabled = true
          blocks = 0
          const trial = resolve(j, i, src[key].tier).r
          enabled = false
          for (const name of ['plan', 'first', 'injury', 'tier', 'draw'])
            assert.equal(trial[name], src[key][name])
          if (!blocks) assert.deepEqual(trial, src[key])
          match[key] = { ...trial, blocks }
        }
      })
    results.push({ draw: r.draw, match })
  }
  assert.equal(results.length, 32)
  writeFileSync(file, JSON.stringify(results))
  console.log(seed, results.length, results.filter((x) => x.match.current?.blocks).length)
}

import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { modes } from './choices.mjs'
import assert from 'node:assert/strict'
export function load(dir, extension) {
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(extension))
    .sort((a, b) => parseInt(a) - parseInt(b))
  return files.flatMap((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
}
export function summarize(rows, k) {
  return modes.map((mode) => {
    const entries = rows.filter((r) => r.mode === mode)
    const controls = rows.filter((r) => r.mode === 'keep')
    const set = entries.flatMap((r) => r[k] ?? [])
    const n = set.length,
      sum = (key) => set.reduce((a, r) => a + Number(r[key] || 0), 0)
    const diff = entries.map((r, i) => {
      assert.equal(controls[i].seed, r.seed)
      assert.equal(controls[i].battleSeed, r.battleSeed)
      return Number(!!r[k]?.won) - Number(!!controls[i][k]?.won)
    })
    const uses = sum('uses'),
      ap = sum('ap'),
      damage = sum('damage')
    return {
      mode,
      n,
      wins: sum('won'),
      plus: diff.filter((x) => x > 0).length,
      minus: diff.filter((x) => x < 0).length,
      uses,
      ap,
      multi: sum('multi'),
      fights: set.filter((t) => t.multi).length,
      three: set.filter((t) => t.max > 2).length,
      damage,
      perAP: ap ? +(damage / ap).toFixed(1) : 0,
      ally: sum('ally'),
      blocked: set.filter((t) => t.blocked).length,
      stall: sum('stalled'),
      promote: entries.filter((t) => t.promotion).length,
    }
  })
}
if (import.meta.main) {
  const [dir, late = dir, output] = process.argv.slice(2)
  const routes = load(dir, '.comparison.json'),
    crowds = load(late, '.crowds.json')
  console.log(
    'plans',
    new Set(routes.map((r) => r.plan)).size,
    'routes',
    routes.length / 7,
    'crowds',
    crowds.length / 7
  )
  const results = {}
  for (const key of ['group', 'solo', 'guardian', 'four', 'elites', 'boss']) {
    const data = ['group', 'solo', 'guardian'].includes(key) ? routes : crowds
    results[key] = summarize(data, key)
    console.log(key, Object.keys(results[key][0]).join(' '))
    for (const row of results[key]) console.log(Object.values(row).join(' '))
  }
  if (output) {
    assert.equal(routes.length, 40 * 7)
    assert.equal(crowds.length, 40 * 7)
    writeFileSync(output, JSON.stringify({ routes, crowds, results }))
  }
}

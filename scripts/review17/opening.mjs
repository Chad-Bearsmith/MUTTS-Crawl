// Diagnostic only. Give the Enemy AI a narrower set of optional choices.
// Never disable a purchased Skill, alter an AP cost, or bypass a player prompt.
import { registerHooks } from 'node:module'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
let variant = 'normal'
globalThis.includeReaction = (o) =>
  variant === 'normal' ||
  variant === 'opening' ||
  (variant === 'defend' ? !o.skill.labels.includes('Defend') : o.skill.labels.includes('Defend'))
let active = false
registerHooks({
  load(url, context, nextLoad) {
    const item = nextLoad(url, context)
    if (!url.endsWith('/src/encounters/decisions.ts')) return item
    const src = item.source.toString()
    const key = 'best(c, responses)'
    assert.equal(src.split(key).length, 2)
    active = true
    return { ...item, source: src.replace(key, 'best(c, responses.filter(globalThis.includeReaction))') }
  },
})
const { load } = await import('../review13.mjs')
const { seeds } = await import('../review15-earn.mjs')
const { choice } = await import('../review12.mjs')
const { combat, finished, stepCombat } = await import('../../src/rules/combat.ts')
const { expedition } = await import('../../src/encounters/generate.ts')
const { decision } = await import('../../src/encounters/decisions.ts')
const { entries, boss } = await import('../review16.mjs')
assert(active)
function trial(j, seed, mode) {
  variant = mode
  const spec = expedition({ seed, tier: boss, kind: 'Boss', choice: j.choice }, j.party.build)
  let c = combat(spec, j.party.field)
  const r = { mode, won: 0, acted: 0, defend: 0, follow: 0, attacks: 0, stopped: 0 }
  const used = {}
  let steps = 0
  while (!finished(c)) {
    assert(++steps < 3000)
    const d = decision(c)
    let cmd = d.auto ?? choice(c, d, used).cmd
    if (d.title === 'Your Turn' && cmd.type !== 'end') r.acted = 1
    if (cmd.type === 'use' && cmd.id === 'enemy0') {
      const p = c.state.field
        .find((u) => u.id === cmd.id)
        .catalog.find((x) => x.purchase.name === cmd.name).purchase
      if (p.fn === 'Reaction') {
        if (p.labels.includes('Defend')) r.defend++
        else r.follow++
      } else if (
        c.stage === 'turn' &&
        c.state.time.round === 3 &&
        p.fn === 'Action' &&
        p.labels.includes('Attack')
      ) {
        if (mode === 'opening' && r.attacks > 0) {
          r.stopped++
          cmd = { type: 'end' }
        } else r.attacks++
      }
    }
    c = stepCombat(c, cmd)
  }
  r.won = +(c.stage === 'won')
  return r
}
const [dir, out, start = '0', stride = '1'] = process.argv.slice(2)
const rows = []
for (const [i, seed] of seeds.entries()) {
  if (i % +stride !== +start) continue
  const { j, row } = load(join(dir, seed + '-take.replay.gz'))
  if (row.band !== 200) continue
  const counts = {}
  for (const { meta: m } of entries(j, 16)) {
    if (m.tier !== boss || m.count !== 1 || (counts[m.index] ?? 0) >= 2) continue
    counts[m.index] = (counts[m.index] ?? 0) + 1
    const tests = ['normal', 'defend', 'follow', 'opening'].map((mode) => trial(j, m.draw, mode))
    assert(!tests[1].defend && !tests[2].follow && tests[3].attacks <= 1)
    rows.push({ seed, index: m.index, k: m.k, draw: m.draw, plan: m.a, tests })
  }
  console.log(seed, rows.length)
}
writeFileSync(out, JSON.stringify(rows))

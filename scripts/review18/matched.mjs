// Review 18. Rested, matched, solo opponents from the approved 64-plan pool.
// All policies and data in this directory are offline only.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { duel, schedule } from '../review12.mjs'
import { load } from '../review13.mjs'
import { seeds, guard } from '../review15-earn.mjs'
import { powerValue, powerBand } from '../../src/encounters/scaling.ts'
import { specialist } from '../../src/encounters/generate.ts'
import { relieve } from '../../src/rules/party.ts'
import { enemyPlan } from '../../src/rules/enemy.ts'
import { stream } from '../../src/rules/construction.ts'
const [dir, out, start = '0', stride = '1', arm = 'take'] = process.argv.slice(2)
// Basic Boss has a separate Puppeteer draw. Put ordinary draws first
// so the common panel stays a solo comparison at all three tiers.
const raw = schedule(1, 0x180001)
const ordinary = (d) => stream((stream(d).draw(2 ** 32) ^ 0x7122b33c) >>> 0).draw(4) !== 1
const draws = [...raw.filter(ordinary), ...raw.filter((d) => !ordinary(d))]
assert(raw.filter(ordinary).length >= 12)
assert.equal(draws.length, 64)
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length
const tierNames = { 150: 'Basic Boss', 175: 'Heroic Elite', 200: 'Heroic Boss' }
function profile(j, band) {
  const b = j.party.build
  const skills = b.skills.filter(
    (p) => p.fn !== 'Flaw' && p.purpose !== 'Flaw' && !p.bindings.some((t) => t.id === 'reward.uses')
  )
  const [health, stamina] = b.universal.map((p) => p.points)
  const invested = [...skills.map((p) => p.points), health + stamina].sort((a, b) => b - a)
  const top5 = mean(invested.slice(0, 5))
  assert.equal(top5, powerValue(b))
  assert.equal(band, powerBand(b))
  assert.equal(j.party.field[0].damage, 0)
  const defense = skills.find(guard)
  const offense = skills.find((p) => p.fn === 'Action' && p.labels.includes('Attack'))
  return {
    seed: j.seed,
    arm,
    band,
    plan: j.stats.plan,
    attempt: j.stats.attempt,
    clears: j.stats.clears,
    top5,
    top3: mean(invested.slice(0, 3)),
    all: mean(invested),
    health,
    stamina,
    physical: j.party.field[0].threshold,
    skills: skills.length,
    flaws: b.skills.filter((p) => p.fn === 'Flaw').length,
    guard: defense?.total ?? null,
    innate: defense?.labels.includes('Innate') ?? false,
    guardBP: defense?.points ?? null,
    attack: offense.total,
    attackBP: offense.points,
    universalCounted: health + stamina >= invested[4],
    guardCounted: !!defense && defense.points >= invested[4],
    cutoff: invested[4],
    partner: b.independent.length,
  }
}
for (const [i, seed] of seeds.entries()) {
  if (i % +stride !== +start) continue
  for (const band of [200, 175, 150]) {
    const file = join(dir, seed + '-' + arm + '-' + band + '.bin.gz')
    if (!existsSync(file)) continue
    const dest = join(out, arm + '-' + seed + '-' + band + '.json')
    const cached = existsSync(dest) ? JSON.parse(readFileSync(dest, 'utf8')) : null
    if (cached && !(arm === 'universal' && band === 200 && cached.rows.length === 36)) continue
    const j = load(file),
      stats = profile(j, band)
    let clean = j.party
    if (band === 200 && arm === 'take')
      for (const p of j.party.build.skills.filter((p) => p.fn === 'Flaw')) clean = relieve(clean, p.name)
    assert.equal(powerValue(clean.build), stats.top5)
    const rows = cached?.rows ?? []
    if (cached) assert.deepEqual(cached.stats, stats)
    for (const ceiling of [200, 175, 150]) {
      if (ceiling > band) continue
      const tier = tierNames[ceiling]
      const count = ceiling === 200 ? 64 : 12
      for (const [index, draw] of draws.slice(0, count).entries()) {
        assert.equal(specialist(draw, tier, j.party.build), undefined)
        const replay = rows.find((r) => r.ceiling === ceiling && r.index === index)
        if (replay) {
          assert.equal(replay.draw, draw)
          continue
        }
        const baseline = duel(j, draw, tier)
        assert.equal(baseline.plan, enemyPlan(stream(draw).draw(2 ** 32)))
        rows.push({ index, draw, ceiling, tier, condition: 'earned', ...baseline })
        if (arm === 'take' && ceiling === 200 && index < 12) {
          const r = duel(j, draw, tier, clean)
          assert.equal(r.plan, baseline.plan)
          rows.push({ index, draw, ceiling, tier, condition: 'relieved', ...r })
        }
      }
    }
    rows.sort((a, b) => b.ceiling - a.ceiling || a.index - b.index)
    writeFileSync(dest, JSON.stringify({ stats, rows }))
    console.log(
      seed,
      band,
      rows.length,
      rows.filter((t) => t.ceiling === 200 && t.condition === 'earned' && t.won).length
    )
  }
}

// Write the standalone review to the requested local directory. No network.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { load, summarize } from './report.mjs'
import { rosters } from './rosters.mjs'
const [dir, late, out] = process.argv.slice(2)
const routes = load(dir, '.comparison.json'),
  crowds = load(late, '.crowds.json'),
  gear = load(dir, '.tool.json'),
  offers = load(dir, '.offers.json')
assert.equal(routes.length, 280)
assert.equal(crowds.length, 280)
assert.equal(gear.length, 80)
assert.equal(offers.length, 20)
const table = {},
  history = []
function record(row, fight, arm, seed, battleSeed) {
  history.push({
    seed,
    battleSeed,
    arm,
    fight,
    won: row.won,
    stalled: !!row.stalled,
    rounds: row.rounds,
    uses: row.uses,
    ap: row.ap,
    multi: row.multi,
    max: row.max,
    damage: row.damage,
    friendly: row.ally,
    blocked: row.blocked,
  })
}
for (const k of ['group', 'guardian', 'solo', 'four', 'elites', 'boss']) {
  const data = ['group', 'solo', 'guardian'].includes(k) ? routes : crowds
  table[k] = summarize(data, k)
  for (const r of data) if (r[k]) record(r[k], k, r.mode, r.seed, r.battleSeed)
}
for (const r of gear) {
  record(r.group, 'group', 'tool-' + r.kind, r.seed)
  if (r.guardian) record(r.guardian, 'guardian', 'tool-' + r.kind, r.seed)
  const encounters = crowds.filter((v) => v.seed === r.seed && v.mode === 'keep')
  assert.equal(encounters.length, r.late?.length ?? 0)
  for (const [i, b] of (r.late ?? []).entries())
    record(b, 'four', 'tool-' + r.kind, r.seed, encounters[i].battleSeed)
}
assert(!history.some((h) => h.friendly))
const tools = ['sweep', 'blast'].map((kind) => {
  const sets = gear.filter((r) => r.kind === kind)
  const info = { kind }
  for (const key of ['group', 'guardian', 'late']) {
    const trials = sets.flatMap((t) => t[key] ?? [])
    info[key] = {
      won: trials.filter((t) => t.won).length,
      uses: trials.filter((t) => t.uses).length,
      stalls: trials.filter((t) => t.stalled).length,
    }
  }
  return info
})
const availability = {}
for (const [kind, field] of [
  ['funded', 'tags'],
  ['upgrade', 'upgrades'],
  ['skill', 'skills'],
]) {
  const events = offers.flatMap((t) => t.events).filter((e) => e.kind === kind)
  availability[kind] = {
    all: offers.reduce((sum, t) => sum + t[field], 0),
    count: events.length,
    seeds: offers.filter((t) => t.events.some((e) => e.kind === kind)).length,
    partners: events.filter((e) => e.recipient).length,
    roles: [...new Set(events.map((e) => e.label))],
  }
}
const roster = rosters()
const enemies = load(dir, '.enemy.json')
assert.equal(enemies.length, 512)
const ai = ['keep', 'pair', 'sweep', 'blast'].map((mode) => {
  const matches = enemies.filter((e) => e.mode === mode)
  assert.equal(matches.length, 128)
  assert(!matches.some((e) => e.stalled))
  return {
    mode,
    alone: matches.filter((e) => !e.partner && e.playerWon).length,
    team: matches.filter((e) => e.partner && e.playerWon).length,
    multiple: matches.filter((e) => e.partner && e.multi).length,
  }
})

const catalog = routes.map(({ seed, plan, skill, total, mode, bp, group, guardian, solo, roster }) => ({
  seed,
  plan,
  skill,
  total,
  mode,
  bp,
  group: [group.won, group.ap, group.damage, group.multi, group.stalled],
  guardian: guardian?.won,
  solo: solo.won,
  roster: roster.length + ' ' + roster[0] + 's',
}))
const data = { table, catalog, tools, availability, roster, ai, n: history.length }
const page = readFileSync(new URL('review.html', import.meta.url), 'utf8').replace(
  '/*REVIEW_DATA*/ null',
  JSON.stringify(data).replaceAll('<', '\\u003c')
)
assert(page.includes('"funded-pair"'))
mkdirSync(out, { recursive: true })
const name = join(out, 'MUTTS-Build-Review-24')
writeFileSync(name + '.html', page)
writeFileSync(
  name + '.csv',
  [Object.keys(history[0]).join(','), ...history.map((row) => Object.values(row).join(','))].join('\n') +
    '\n'
)
const list = [Object.keys(enemies[0]).join(','), ...enemies.map((row) => Object.values(row).join(','))]
writeFileSync(name + '-Enemies.csv', list.join('\n') + '\n')
console.log({ battles: history.length, stalls: history.filter((h) => h.stalled).length, availability })
console.log(JSON.stringify(tools))

// Verify the complete matrix before publishing any aggregate. Node 24.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { players, rows, contract } from './fixtures.mjs'

const [dir, out = dir] = process.argv.slice(2)
const read = (name) => readFileSync(join(dir, name), 'utf8').trim().split('\n').map(JSON.parse)
const write = (type, body) => writeFileSync(join(out, 'MUTTS-Build-Review-27.' + type), body)
const sum = (data, key) => data.reduce((n, r) => n + Number(r[key]), 0)
const maximum = (data, key) => Math.max(...data.map((r) => r[key]))
const groups = rows.flatMap((r, i) => (r.group ? [i] : []))
const solo = rows.flatMap((r, i) => (r.group ? [] : [i]))
const alias = new Map([
  [3, 0],
  [12, 9],
])
const profiles = ['base', 'innate', 'health', 'stamina', 'prepared']
const sample = { base: ['base0', 'base1', 'base2'].flatMap(read), expanded: read('expanded') }
for (const v of profiles.slice(1)) sample[v] = read(v)
const all = Object.values(sample).flat()
const complete = [...sample.base, ...sample.expanded]
const lookup = new Map()
for (const [v, items] of Object.entries(sample)) {
  const indices = v === 'base' ? rows.map((_, i) => i) : v === 'expanded' ? [18, 19, 20] : solo
  assert.equal(items.length, indices.length * 64)
  for (const r of items) {
    assert.equal(r.variant, v)
    assert(indices.includes(r.index))
    const { plan, spec } = contract(r.i, rows[r.index])
    assert.equal(r.seed, spec.seed)
    assert.equal(r.lead, plan)
    assert.equal(r.player, players[r.i].plan)
    assert(
      ['won', 'survived'].includes(r.result) ||
        (v !== 'base' && v !== 'expanded' && r.result === 'turn' && r.turn)
    )
    if (!r.turn) assert.equal(r.result, 'survived')
    const key = [v, r.index, r.i].join('/')
    assert(!lookup.has(key))
    lookup.set(key, r)
  }
  for (const index of indices) {
    const set = items.filter((r) => r.index === index)
    for (const name of ['player', 'lead']) assert.equal(new Set(set.map((r) => r[name])).size, 64)
    if (alias.has(index))
      for (const r of set) {
        const s = lookup.get([v, alias.get(index), r.i].join('/'))
        assert.deepEqual({ ...r, index: s.index }, s)
      }
  }
}
const audited = read('recheck')
assert.equal(audited.length, 12)
for (const r of audited) {
  const expected = lookup.get([r.variant, r.index, r.i].join('/'))
  for (const k of Object.keys(sample.base[0])) assert.equal(r[k], expected[k], k)
  if (r.round > 5) assert(r.fled)
}
const menu = read('removal.log')[0]
const extra = read('extra.log')[0]
assert.equal(extra.declarations, 12)
const trials = [menu, read('retest.log')[0], extra]
for (const t of trials) {
  assert.deepEqual(menu.counts, t.counts)
  assert.equal(menu.staged, t.staged)
  assert.equal(menu.current, t.current)
}
const span = (values) => [Math.min(...values), Math.max(...values)]
menu.full = span(trials.map((t) => t.currentMs))
menu.initial = span(trials.map((t) => t.stagedMs))
assert.equal(menu.current, maximum(complete, 'options') - 3)
assert.equal(sum(menu.counts, 'n'), menu.current)
const describe = (r) => {
  if (!r.group) return r.tier
  const distinct = [...new Set(r.group)]
  if (distinct.length === 1) return r.group.length + ' × ' + distinct[0]
  return distinct.join(' + ')
}
function openings(records) {
  const early = records.filter((r) => !r.turn)
  return {
    n: records.length,
    early: early.length,
    later: records.length - sum(records, 'first'),
    guard: sum(early, 'guard'),
    reaction: sum(early, 'reaction'),
    firstLost: sum(early, 'first'),
  }
}
const singles = solo.filter((i) => !alias.has(i))
const matrix = Object.fromEntries(
  profiles.map((v) => [
    v,
    [null, ...singles].map((k) =>
      openings(sample[v].filter((r) => (k === null ? singles.includes(r.index) : r.index === k)))
    ),
  ])
)
const formations = []
for (const v of ['base', 'expanded'])
  for (const [index, row] of rows.entries()) {
    const runs = sample[v].filter((r) => r.index === index)
    if (!runs.length) continue
    formations.push({
      name: describe(row),
      group: Boolean(row.group),
      index,
      bp: row.bp,
      variant: v,
      alias: alias.has(index),
      ...openings(runs),
      steps: maximum(runs, 'steps'),
      auto: maximum(runs, 'auto'),
      options: maximum(runs, 'options'),
      depth: maximum(runs, 'depth'),
    })
  }
const ranges = {}
for (const k of ['steps', 'choices', 'round', 'depth', 'auto', 'options']) {
  const values = complete.map((r) => r[k]).sort((a, b) => a - b)
  ranges[k] = [0.5, 0.95, 0.99, 1].map((q) => values[Math.ceil(q * values.length) - 1])
}
const result = {
  count: complete.length,
  steps: sum(complete, 'steps'),
  choices: sum(complete, 'choices'),
  matrix,
  formations,
  ranges,
  menu,
  group: openings(sample.base.filter((r) => groups.includes(r.index))),
  expanded: openings(sample.expanded),
  replayed: audited.length,
  escaped: sum(audited, 'fled'),
}
assert.equal(result.count, 1536)
assert.equal(result.escaped, 6)
assert(result.matrix.base.every((r) => r.firstLost === 0))
console.log(JSON.stringify({ ...result, formations: undefined }, null, 0))
const template = readFileSync(new URL('report.html', import.meta.url), 'utf8')
assert(template.includes('/* RESULTS */'))
write(
  'html',
  template.replace('/* RESULTS */', () => JSON.stringify(result).replaceAll('<', '\\u003c'))
)
const csv = [
  [
    'profile',
    'scope',
    'player_index',
    'starter_seed',
    'starter_choice',
    'player',
    'formation_index',
    'duplicates_formation',
    'minimum',
    'player_power',
    'formation',
    'lead',
    'encounter_seed',
    'first_in_order',
    'reached_turn',
    'non_end_pick_on_turn',
    'reaction_before_turn',
    'defend_offered_before_turn',
    'result',
    'round_label',
    'executed_commands',
    'input_prompts',
    'max_event_depth',
    'max_automatic_run',
    'max_options',
    'expanded_total_nonuniversal_purchases',
    'expanded_total_nonuniversal_tags',
    'paired_rewards',
  ],
]
for (const r of all) {
  const row = rows[r.index],
    pc = players[r.i]
  const opening = !['expanded', 'base'].includes(r.variant)
  csv.push([
    r.variant,
    opening ? 'opening' : 'full',
    r.i,
    pc.seed,
    pc.choice,
    r.player,
    r.index,
    alias.get(r.index) ?? '',
    row.bp,
    r.power ?? Math.ceil(row.bp),
    describe(row),
    r.lead,
    r.seed,
    r.first,
    r.turn,
    opening ? '' : r.acted,
    r.reaction,
    r.guard,
    r.result === 'survived' ? 'defeat' : r.result,
    r.round,
    r.steps,
    r.choices,
    r.depth,
    r.auto,
    r.options,
    r.size ?? '',
    r.tags ?? '',
    r.pairs ?? '',
  ])
}
write(
  'csv',
  csv.map((row) => row.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(',')).join('\r\n') +
    '\r\n'
)

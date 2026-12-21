// Count battles with a choice, once per category even if a Skill has many
// payments, recipients or uses. The command policy is not a human sample.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
const dir = process.argv[2]
const rows = readdirSync(dir)
  .filter((s) => s.endsWith('.json'))
  .map((s) => JSON.parse(readFileSync(join(dir, s))))
const fights = rows.flatMap((r) => r.battles)
const grouped = fights.filter((b) => b.tiers.length > 1)
const stats = (bs) => [
  bs.length,
  bs.filter((b) => b.won).length,
  bs.filter((b) => b.won === undefined).length,
]
console.log({
  runs: rows.length,
  plans: new Set(rows.map((s) => s.row.plan)).size,
  attempts: rows.reduce((n, s) => n + s.row.attempt, 0),
  clears: rows.reduce((n, s) => n + s.row.clears, 0),
  battles: stats(fights),
  groups: stats(grouped),
  groupWorld: stats(grouped.filter((b) => b.type === 'world')),
  groupDungeon: stats(grouped.filter((b) => b.type === 'optional')),
})
const has = (b, k, re) => Object.keys(b[k] ?? {}).some((s) => re.test(s))
for (const [label, re] of Object.entries({
  strike: /\/Action\/.*\/Attack(\/|$)/,
  guard: /\/Defend(\/|$)/,
  counter: /\/Reaction\/.*\/Attack(\/|$)/,
  support: /\/Support(\/|$)/,
  bolster: /\/Bolster(\/|$)/,
  recover: /\/Recover(\/|$)/,
  move: /^move$/,
  independent: /^independent\//,
  resource: /\/Use \d+ /,
  remove: /\/Remove/,
  multi: /\/([2-9] Targets|Explosive |Multitarget )/,
  delayed: /\/Delay/,
  summon: /^summon$/,
})) {
  const counts = (bs) => ['offered', 'uses', 'enemy'].map((k) => bs.filter((b) => has(b, k, re)).length)
  console.log(
    label,
    counts(fights),
    counts(grouped),
    ['offered', 'uses', 'enemy'].map(
      (k) => rows.filter((r) => r.battles.some((b) => has(b, k, re))).length
    )
  )
}
for (const k of ['uses', 'enemy']) {
  const keys = fights.flatMap((b) => Object.entries(b[k] ?? {})).filter(([s]) => s.includes('/'))
  const top = keys.filter(([s]) => s.includes('/Action/'))
  const total = (entries) => entries.reduce((n, [, count]) => n + count, 0)
  console.log(
    k,
    'Actions, Attacks, other',
    total(top),
    total(top.filter(([s]) => s.split('/').includes('Attack'))),
    [...new Set(top.filter(([s]) => !s.split('/').includes('Attack')).map(([s]) => s.split('/')[3]))]
  )
}

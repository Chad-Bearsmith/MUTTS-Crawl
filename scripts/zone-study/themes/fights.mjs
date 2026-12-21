import { readFileSync, writeFileSync, appendFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { generateBuild } from '../../../src/rules/starters.ts'
import { expedition, specialist } from '../../../src/encounters/generate.ts'
import { trial } from '../trial.mjs'
import { environment, stressEnvironment } from './catalog.mjs'
const root = '.artifacts/themes/'
const stress = process.argv.includes('--stress')
const middle = process.argv.includes('--middle')
const prefix = process.argv.includes('--31e')
  ? 'combat-31e'
  : stress
    ? 'first-combat'
    : middle
      ? 'middle-combat'
      : 'combat'
const worker = Number(process.argv[2] ?? 0)
const rows = readFileSync(root + 'active.jsonl', 'utf8')
  .trim()
  .split('\n')
  .map((x) => JSON.parse(x))
const selected = Object.values(Object.groupBy(rows, (s) => s.id)).flatMap((group) => {
  // Independent sample, then supplement infrequent packages for coverage.
  const rank = (seed) =>
    createHash('sha256')
      .update('31d/combat/' + seed)
      .digest()
      .readUInt32BE()
  return group
    .map((row) => ({ ...row, rank: rank(row.seed) }))
    .sort((a, b) => a.rank - b.rank)
    .map((row, i) => ({ ...row, extra: row.rank >= 2 ** 28, i }))
    .filter((row) => !row.extra || row.i < 36)
})
if (process.argv[2] === 'check') {
  const pairs = [0, 1, 2, 3].flatMap((i) =>
    readFileSync(root + prefix + '-' + i + '.jsonl', 'utf8')
      .trim()
      .split('\n')
      .map((x) => JSON.parse(x))
  )
  assert.deepEqual(pairs.map((t) => t.seed).sort(), selected.map((t) => t.seed).sort())
  const summary = (a) => ({
    n: a.length,
    present: a.filter((x) => x.present).length,
    numeric: a.filter((x) => x.numeric).length,
    paid: a.filter((x) => x.paid).length,
    pulse: a.filter((x) => x.pulse).length,
    start: a.filter((x) => x.deploy).length,
    move: a.filter((x) => x.move).length,
    flip: a.filter((x) => x.flip).length,
    wins: a.filter((x) => x.won).length,
    clearWins: a.filter((x) => x.plainWon).length,
    avg: a.reduce((sum, x) => sum + x.rounds, 0) / a.length,
    clearAvg: a.reduce((sum, x) => sum + x.plainRounds, 0) / a.length,
    longest: Math.max(...a.map((x) => x.rounds)),
    plainLongest: Math.max(...a.map((x) => x.plainRounds)),
  })
  const natural = pairs.filter((x) => !x.extra)
  const stats = {
    all: summary(pairs),
    sample: summary(natural),
    guardians: summary(natural.filter((x) => x.where === 'required')),
    bySource: Object.fromEntries(
      Object.entries(Object.groupBy(pairs, (x) => x.id)).map(([id, a]) => [id, summary(a)])
    ),
  }
  writeFileSync(root + prefix + '.json', JSON.stringify(stats, null, 2) + '\n')
  const keys = Object.keys(pairs[0])
  writeFileSync(
    root + prefix + '.csv',
    keys + '\n' + pairs.map((x) => keys.map((k) => x[k]).join(',') + '\n').join('')
  )
  console.log(stats.sample, stats.all)
} else {
  const path = root + prefix + '-' + worker + '.jsonl'
  writeFileSync(path, '')
  const players = new Map()
  console.log('Simulating', worker, selected.length)
  for (const [i, s] of selected.entries()) {
    if (i % 4 !== worker) continue
    const { origin, choice, seed, tier, kind, id, pattern, mist, where, extra } = s
    if (!players.has(origin)) players.set(origin, generateBuild(origin, choice))
    const b = players.get(origin)
    const rival = specialist(seed, tier, b, mist)
    assert.equal(!!rival, s.special)
    const spec = expedition({ kind, choice, seed, tier }, b, rival)
    let pulse = false,
      paid = false
    function observe(pre, cmd, next, result) {
      for (const u of next.field)
        if (
          u.complied &&
          u.conditions.some((c) => c.environment && c.label === 'Compel X') &&
          (next.time.turn !== pre.time.turn || !pre.field.find((v) => v.id === u.id)?.complied)
        )
          paid = true
      const f = pre.stack.at(-1)
      if (cmd.type === 'pass' && result?.results && f?.event.source === '') {
        const t = pre.field.find((u) => u.id === f.event.targets[0])
        if (
          t?.conditions.some(
            (c) =>
              c.environment &&
              ((c.label === 'Recurring X' && c.x === f.event.tags[0]) ||
                (c.label === 'Regenerate' && f.event.tags[0] === 'Recover'))
          )
        )
          pulse = true
      }
    }
    try {
      const z = trial(
        {
          ...spec,
          environments:
            stress || middle ? stressEnvironment(id, pattern, middle) : environment(id, pattern),
        },
        true,
        observe
      )
      const plain = trial(spec, false)
      const out = {
        origin,
        choice,
        seed,
        id,
        pattern,
        where,
        extra,
        present: z.signals.includes('present'),
        numeric: z.signals.includes('numeric'),
        pulse,
        paid,
        deploy: z.home.enemy0 !== plain.home.enemy0,
        move: JSON.stringify(z.moves) !== JSON.stringify(plain.moves),
        won: z.win,
        plainWon: plain.win,
        flip: z.win !== plain.win,
        rounds: z.rounds,
        plainRounds: plain.rounds,
      }
      appendFileSync(path, JSON.stringify(out) + '\n')
    } catch (e) {
      console.error(s)
      throw e
    }
  }
}

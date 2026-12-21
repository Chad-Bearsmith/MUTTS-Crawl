// Frequency is reported separately from exposure, arithmetic, choice and
// outcome. Every site counts once. Per-visit scenarios weight entrances equally.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { sources } from './catalog.mjs'
const dir = '.artifacts/frequency/'
const load = (name) =>
  readFileSync(dir + name + '.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((x) => JSON.parse(x))
const sites = load('census'),
  paired = load('paired')
const all = paired.filter((x) => !x.gated || x.id !== 'water')
const bySeed = new Map(sites.map((x) => [x.seed, x]))
assert.equal(bySeed.size, sites.length)
for (const x of all) assert.equal(bySeed.get(x.seed).early, x.id)
const count = (rows, f) => rows.filter(f).length
const summary = (a) => ({
  sites: a.length,
  active: count(a, (x) => x.id !== 'clear'),
  early: count(a, (x) => x.early !== 'clear'),
  dry: count(a, (x) => x.dry !== 'clear'),
  interactive: count(a, (x) => x.interactive),
  locked: count(a, (x) => x.gated),
  crab: count(a, (x) => x.crab),
  crabClear: count(a, (x) => x.crab && x.early === 'clear'),
  alt: count(a, (x) => x.alternate !== x.id),
  altActive: count(a, (x) => x.alternate !== 'clear'),
})
function impact(a) {
  const present = (flag) => count(a, (x) => x.signals.includes(flag))
  const anyPotential = (x) => bySeed.get(x.seed).potential
  return {
    n: a.length,
    occupied: present('present'),
    numeric: present('numeric'),
    roll: present('roll'),
    effect: present('effect'),
    allied: present('allynumeric'),
    enemy: present('foenumeric'),
    changedStart: count(a, (x) => x.deploy),
    changedMoves: count(a, (x) => x.move),
    noMatch: count(a, (x) => anyPotential(x) === false),
    misled: count(a, (x) => x.deploy && anyPotential(x) === false),
    won: count(a, (x) => x.won),
    plainWon: count(a, (x) => x.controlWon),
    flip: count(a, (x) => x.won !== x.controlWon),
    length: count(a, (x) => x.rounds !== x.control),
    max: Math.max(...a.map((x) => x.rounds)),
    plainMax: Math.max(...a.map((x) => x.control)),
    gainedRounds: a.reduce((t, x) => t + x.rounds - x.control, 0),
  }
}
const group = (a, fn, f) =>
  Object.fromEntries(Object.entries(Object.groupBy(a, fn)).map(([k, v]) => [k, f(v)]))
const dungeon = sites.filter((x) => x.where !== 'world')
const frequency = {
  all: summary(sites),
  dungeon: summary(dungeon),
  ...group(sites, (x) => x.where, summary),
  ...group(sites, (x) => x.place, summary),
}
const source = group(
  sites,
  (x) => x.early,
  (a) => ({ n: a.length, match: count(a, (x) => x.potential) })
)
const deployed = group(
  all,
  (x) => x.zoneStart.player,
  (a) => a.length
)
const effects = {
  all: impact(all),
  ...group(all, (x) => x.where, impact),
  ...group(all, (x) => x.id, impact),
}
const placements = group(all, (x) => x.id + x.pattern, impact)
const expected = {}
for (const mode of ['early', 'dry']) {
  // One optional site per floor (if any), chosen uniformly among reachable
  // sites plus all guardians. Exact expected rates, no simulated route or RNG.
  let n = 0,
    active = 0,
    inter = 0,
    seen = 0,
    offered = 0,
    dungeons = 0
  for (const d of Map.groupBy(dungeon, (x) => x.origin + '/' + x.site).values()) {
    dungeons++
    let none = 1,
      plain = 1
    const rooms = d.filter((x) => mode === 'dry' || !x.gated)
    const fights = [
      ...Map.groupBy(
        rooms.filter((x) => !x.guardian),
        (x) => x.floor
      ).values(),
      d.filter((x) => x.guardian),
    ]
    for (const f of fights) {
      const probability = count(f, (x) => x[mode] !== 'clear') / f.length
      const interaction = count(f, (x) => x.interactive) / f.length
      n++
      active += probability
      inter += interaction
      none *= 1 - probability
      plain *= 1 - interaction
    }
    seen += 1 - none
    offered += 1 - plain
  }
  expected[mode] = {
    fights: n / dungeons,
    rate: active / n,
    interactive: inter / n,
    atLeastOne: seen / dungeons,
    anyInteractive: offered / dungeons,
  }
}
const projections = {}
for (const mode of ['early', 'dry']) {
  const weighted = (field) =>
    Object.keys(sources).reduce((total, id) => {
      const matches = all.filter((x) => x.id === id && bySeed.get(x.seed)[mode] === id)
      const n = count(sites, (x) => x[mode] === id)
      return total + (n * impact(matches)[field]) / matches.length
    }, 0) / sites.length
  projections[mode] = {
    occupied: weighted('occupied'),
    numbers: weighted('numeric'),
    allied: weighted('allied'),
    winChanged: weighted('flip'),
  }
}
const rawCount = paired.length
const report = { frequency, source, effects, placements, rawCount, deployed, expected, projections }
writeFileSync(dir + 'audit.json', JSON.stringify(report, null, 2) + '\n')
console.table(frequency)
console.table(effects)
console.log({ deployed, rawCount, expected, projections })

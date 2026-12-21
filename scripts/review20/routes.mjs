// Combat-only routes. Use the live dungeon draws, party settlement and
// Downtime commands. No movement, equipment from chests or optional prizes.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { discover, mist } from '../../src/dungeon/explore.ts'
import { derive } from '../../src/dungeon/layout.ts'
import { downtime, options, recovery, limited, scenes } from '../../src/dungeon/downtime.ts'
import { powerBand } from '../../src/encounters/scaling.ts'
import { specialist, expedition } from '../../src/encounters/generate.ts'
import { combat, stepCombat, finished, replayCombat } from '../../src/rules/combat.ts'
import { settleFight } from '../../src/rules/party.ts'
import { choice } from '../review12.mjs'
import { decision } from '../../src/encounters/decisions.ts'
import { stream } from '../../src/rules/construction.ts'
import { enemyPlan, generateEnemy } from '../../src/rules/enemy.ts'
import { pairs } from '../review19/play.mjs'
import { town, members } from './study.mjs'

export function layout(seed, cycle, kiln, band) {
  const base = kiln ? derive(seed, 'kiln') : seed
  const moon = !kiln && derive(base, 'moon/' + cycle) % 4 === 0
  return discover(base, cycle, moon, band)
}
function select(j, rank, kiln, count, skip) {
  const b = j.party.build,
    elite = members(rank, 'e')[0]
  for (let cycle = j.info.attempt; cycle < j.info.attempt + 20000; cycle++) {
    const d = layout(j.seed, cycle, kiln, powerBand(b))
    const guards = d.maps.flatMap((m) => m.spawns.filter((s) => s.guardian))
    if (guards.length !== count) continue
    const sites = d.maps[0].spawns.filter(
      (s) => !s.guardian && s.tier === elite && !specialist(s.seed, s.tier, b, mist(d, s))
    )
    if (!sites.length || skip-- > 0) continue
    const guardSpecs = guards.map((e) => solo(j, e, specialist(e.seed, e.tier, b, mist(d, e))))
    return { d, guards, guardSpecs, site: sites[0] }
  }
  throw Error('No matching floor')
}
function solo(j, e, rival) {
  return expedition({ seed: e.seed, kind: e.kind, tier: e.tier, choice: j.choice }, j.party.build, rival)
}
// All optional variations retain the first construction seed and the same combat seed.
function group(j, rank, e, form) {
  const r = stream(e.seed),
    plans = new Set()
  const enemies = members(rank, form).map((tier, i) => {
    let s
    do s = r.draw(2 ** 32)
    while (plans.has(enemyPlan(s)))
    plans.add(enemyPlan(s))
    return { id: 'enemy' + i, build: generateEnemy(s, tier) }
  })
  return { player: j.party.build, seed: e.seed, enemies }
}
const injured = (p) => p.field.some((x) => x.damage > 0)
export function rest(j) {
  if (!injured(j.party) || j.dungeon.scenes >= scenes) return
  downtime(j, { type: 'beginCamp' })
  for (const { id } of j.party.field) {
    const s = j.party
    const skill = s.field
      .find((u) => u.id === id)
      .catalog.map((x) => x.purchase)
      .find((p) => recovery(p) && !limited(p) && options(s, id, p.name).length)
    if (skill)
      downtime(j, {
        type: 'activity',
        actor: id,
        skill: skill.name,
        targets: options(s, id, skill.name)[0],
      })
    else downtime(j, { type: 'activity', actor: id })
    if (j.camp.offer) {
      downtime(j, { type: 'campDefeat', choice: 'consequence' })
      return false
    }
  }
  downtime(j, { type: 'endCamp' })
  return true
}
function resolve(party, spec, audit) {
  const used = {},
    inputs = []
  spec = { ...spec, player: party.build }
  let c = combat(spec, party.field),
    action = 0
  while (!finished(c)) {
    assert(inputs.length < 4000 && c.state.time.round <= 55, 'Unresolved ' + spec.seed)
    const d = decision(c),
      a = d.auto ?? choice(c, d, used).cmd
    if (d.title === 'Your Turn' && a.type !== 'end') action = 1
    c = stepCombat(c, a)
    inputs.push(a)
  }
  if (audit) assert.deepEqual(replayCombat(spec, inputs, party.field), c)
  const won = +(c.stage === 'won')
  const next = won ? settleFight(party, c).party : undefined
  return {
    party: next,
    info: {
      draw: spec.seed,
      won,
      action,
      steps: inputs.length,
      replay: audit ? inputs.length : 0,
      before: party.field[0].damage,
      after: next?.field[0].damage ?? null,
      hp: party.field[0].threshold,
    },
  }
}
function routes(j, rank, kiln, count, skip, audit) {
  const { d, guards, guardSpecs, site } = select(j, rank, kiln, count, skip)
  const rows = [],
    cache = new Map()
  // The ability to drain the floor before a fight is shared by every branch.
  // One camp after each wound vs no camp after the optional fight only.
  for (const [branch, code, noCamp] of [
    ['skip'],
    ['solo', 'e'],
    ['three', 'fff'],
    ['mixed', 'ef'],
    ['hold', 'ef', true],
    ['pair', 'ff'],
  ]) {
    const state = { party: j.party, place: 'belfry', dungeon: { ...d } }
    const row = {
      seed: j.seed,
      power: j.info.power,
      rank,
      kiln,
      cycle: d.cycle,
      count,
      site: site.seed,
      branch,
      guardSeeds: guards.map((g) => g.seed).join('|'),
      tiers: guards.map((g) => g.tier).join('|'),
      fights: [],
      cleared: 0,
    }
    const sequence = code ? [code, ...guardSpecs.keys()] : [...guardSpecs.keys()]
    for (const [i, id] of sequence.entries()) {
      const isGuard = typeof id === 'number'
      const spec = isGuard ? guardSpecs[id] : id === 'e' ? solo(j, site) : group(j, rank, site, id)
      const key = JSON.stringify([id, state.party])
      let result = cache.get(key)
      const cached = !!result
      if (!result) {
        result = resolve(state.party, spec, audit)
        cache.set(key, result)
      }
      const f = { ...result.info, cached, isGuard, scenes: state.dungeon.scenes }
      row.fights.push(f)
      if (!f.won) break
      state.party = result.party
      if (i === sequence.length - 1) {
        row.cleared = 1
        break
      }
      if (!isGuard && noCamp) continue
      if (rest(state) === false) {
        row.campLoss = 1
        break
      }
      if (state.dungeon.scenes === scenes)
        assert.throws(() => downtime({ ...state }, { type: 'beginCamp' }), /No Downtime/)
    }
    row.scenes = state.dungeon.scenes
    assert(row.scenes <= 3)
    rows.push(row)
  }
  return rows
}
if (import.meta.main) {
  const [root, offset = 0, stride = 1] = process.argv.slice(2)
  const dir = join(root, 'routes')
  mkdirSync(dir, { recursive: true })
  for (let k = +offset; k < 64; k += +stride) {
    const seed = pairs[k % 8],
      rank = (k >> 3) % 2,
      kiln = !!(k & 16),
      high = !!(k & 32)
    const file = join(dir, k + '.json')
    if (existsSync(file)) continue
    const j = town(root, seed, 137.5 + 50 * rank)
    if (!j) continue
    const rows = routes(j, rank, kiln, high ? rank + 2 : 1, 0, k === 0 || k === 40)
    writeFileSync(file, JSON.stringify(rows))
    console.log(k, seed, rank, rows.map((x) => x.cleared).join(''), Date.now())
  }
}

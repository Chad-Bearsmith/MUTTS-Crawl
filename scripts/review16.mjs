// Offline only. Explore the real assignments before looking at any outcomes.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { existsSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { derive } from '../src/dungeon/layout.ts'
import { advance } from '../src/journey/journey.ts'
import { stream } from '../src/rules/construction.ts'
import { enemyPlans, enemyPlan, generateEnemy } from '../src/rules/enemy.ts'
import { expedition } from '../src/encounters/generate.ts'
import { combat, stepCombat, finished } from '../src/rules/combat.ts'
import { decision } from '../src/encounters/decisions.ts'
import { load } from './review13.mjs'
import { seeds } from './review15-earn.mjs'
import { choice } from './review12.mjs'
import { approach, use } from './play-route.ts'

export const boss = 'Heroic Boss'
const reserved = ['Kiln', 'Molting']
export const pool = enemyPlans.filter((p) => !reserved.includes(p))
const construction = (e) => stream(e.seed).draw(2 ** 32)
export const original = (e) => enemyPlan(construction(e))
export const eligible = (e) =>
  e.guardian && e.tier === boss && !e.rival && reserved.includes(original(e))

// The first legal plan from a separate seeded sequence is B. Continue along the
// same sequence for one of each legal alternative in the sensitivity analysis.
// Only Enemy construction changes. No new encounter seed or roll for Initiative.
export function alternatives(e) {
  const byPlan = new Map()
  if (!eligible(e)) return byPlan
  const r = stream(derive(e.seed, 'review16/mandatory'))
  for (let i = 0; byPlan.size < pool.length; i++) {
    assert(i < 1000)
    const seed = r.draw(2 ** 32),
      p = enemyPlan(seed)
    if (pool.includes(p) && !byPlan.has(p)) byPlan.set(p, seed)
  }
  return byPlan
}

export function* entries(j, n) {
  for (const index of [2, 3]) {
    let town = j
    const path = approach(advance(j, { type: 'explore', native: true }), index).history.slice(
      j.history.length
    )
    for (let k = 0; k < n; k++) {
      const entry = advance(path.reduce(advance, town), { type: 'interact', index })
      const d = entry.dungeon
      assert.equal(!!d.kiln, index === 3)
      assert.equal(d.cycle, j.visits + k)
      const guards = d.maps.flatMap((m) => m.spawns.filter((e) => e.guardian))
      const final = guards.at(-1)
      assert(guards.length >= 1 && guards.length <= 3 && d.maps.at(-1).spawns.includes(final))
      assert(guards.slice(0, -1).every((e) => e.tier !== boss))
      const alt = alternatives(final)
      const options = d.maps.flatMap((m) => m.spawns).filter((e) => !e.guardian && e.tier === boss)
      assert(options.every((e) => !eligible(e)))
      const meta = {
        seed: j.seed,
        index,
        k,
        visit: d.cycle,
        moon: +d.moon,
        goal: d.goal,
        depth: d.depth,
        count: guards.length,
        stairs: guards
          .slice(0, -1)
          .map((e) => e.tier)
          .join('/'),
        tier: final.tier,
        draw: final.seed,
        a: original(final),
        b: alt.keys().next().value ?? original(final),
        optional: options.length,
        retained: options.filter((e) => reserved.includes(original(e))).length,
      }
      assert.equal(final.rival, undefined)
      yield { entry, meta, guards, final, alt }
      town = use(entry, 0)
      assert.equal(town.party, j.party)
      assert.equal(town.world.completions, j.world.completions)
    }
  }
}

// An opportunity is a legal choice besides End Turn. Also record what the
// policy actually did. A deployment, Reaction or forced pass counts as neither.
export function fight(party, buildChoice, e, seed = construction(e)) {
  assert.equal(e.tier, boss)
  assert.equal(e.rival, undefined)
  const plan = enemyPlan(seed)
  const replacement = seed !== construction(e)
  if (replacement) assert(eligible(e) && pool.includes(plan))
  const spec = expedition(
    { seed: e.seed, choice: buildChoice, kind: e.kind, tier: e.tier },
    party.build,
    replacement ? generateEnemy(seed, boss) : undefined
  )
  const start = combat(spec, party.field)
  assert.equal(start.surprise.length, 0)
  const first = start.order[0].id
  const owner = (c) => c.state.field[0]
  const r = {
    plan,
    buildSeed: seed,
    first,
    threshold: owner(start).threshold,
    damage: 0,
    pressure: 0,
    dead: 0,
    legal: 0,
    acted: 0,
    ever: 0,
    won: 0,
    rounds: 0,
  }
  const used = {},
    picks = []
  let c = start,
    steps = 0
  while (!finished(c)) {
    assert(++steps <= 3000, 'Long fight ' + JSON.stringify([e.seed, seed]))
    const t = c.state.time
    const d = decision(c)
    const o = d.auto ? null : choice(c, d, used)
    if (o) picks.push(d.options.indexOf(o))
    const cmd = d.auto ?? o.cmd
    if (d.title === 'Your Turn') {
      assert(o)
      const available = d.options.some((x) => x.cmd.type !== 'end')
      if (available) r.ever = 1
      if (t.round === 3) {
        if (available) r.legal = 1
        if (cmd.type !== 'end') r.acted = 1
      }
    }
    const next = stepCombat(c, cmd)
    if (first === 'enemy0' && c.stage === 'turn' && t.round === 3 && t.active === first) {
      const delta = Math.max(0, owner(next).damage - owner(c).damage)
      r.damage += delta
      const ev = c.state.stack.at(-1)?.event
      if (
        cmd.type === 'pass' &&
        ev?.tags.includes('Attack') &&
        !ev.resolved &&
        ev.source === first &&
        ev.targets.includes('player')
      )
        r.pressure += delta
      if (owner(next).defeated) r.dead = 1
    }
    c = next
  }
  r.won = +(c.stage === 'won')
  r.rounds = c.state.time.round - 2
  assert(r.acted <= r.legal && r.legal <= r.ever && r.pressure <= r.damage)
  return { r, picks }
}

export function direct(j, n) {
  const rows = []
  for (const { meta, final, alt } of entries(j, n)) {
    const results = []
    if (final.tier === boss) {
      for (const seed of [construction(final), ...alt.values()]) {
        const { r } = fight(j.party, j.choice, final, seed)
        results.push(r)
      }
      assert.equal(results[0].plan, meta.a)
      assert.equal((results[1] ?? results[0]).plan, meta.b)
    }
    rows.push({ ...meta, results })
  }
  return rows
}

export function batch(compute, name) {
  const [out, count = '48', start = '0', stride = '1', route = 'take'] = process.argv.slice(2)
  for (const [i, seed] of seeds.entries()) {
    if (i % +stride !== +start) continue
    const file = join(out, seed + '-' + route)
    const dest = file + '-' + name + '-' + count + '.json.gz'
    if (existsSync(dest)) continue
    const { j, row } = load(file + '.replay.gz')
    if (row.band !== 200) continue
    const t = Date.now()
    const rows = compute(j, +count)
    writeFileSync(dest, gzipSync(JSON.stringify(rows)))
    console.log(seed, rows.length, rows.filter((x) => x.a !== x.b).length, (Date.now() - t) / 1000)
  }
}
if (import.meta.main) batch(direct, 'direct')

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { family, assign, allowed, worldPlan, atBattle } from './plan.mjs'
import {
  sources,
  themes,
  outdoors,
  columns,
  hazardous,
  environment,
  stressEnvironment,
  stressOnly,
} from './catalog.mjs'
import { unit } from '../../../src/rules/runtime.ts'
import {
  encounter,
  resolveNext,
  openTurn,
  settleCompel,
  beginMovement,
  pass,
  declare,
} from '../../../src/rules/encounter.ts'
import { conditions } from '../../../src/rules/library.ts'
import { generateSkill } from '../../../src/rules/construction.ts'
import { removalPool } from '../../../src/rules/resolution.ts'
import { nameOf } from '../../../src/rules/conditions.ts'
import { discover } from '../../../src/dungeon/explore.ts'
import { derive } from '../../../src/dungeon/layout.ts'
const sweep = generateSkill(7, {
  name: 'Probe',
  points: 160,
  required: ['function.action', 'range.any', 'effect.remove'],
})
const figure = (id, zone, ap = 4) =>
  unit(
    { id, zone, damage: 20, threshold: 200, allied: id === 'a', conditions: [], defeated: false },
    ap,
    [sweep]
  )
const create = (a, b, env) => encounter([a, b], { active: a.id, round: 1, turn: 1 }, 5, env)
const cols = [1, 2, 3, 4, 5]
const summary = {
  sources: 0,
  layouts: 0,
  occupancyMasks: 0,
  exits: 0,
  pulses: 0,
  compels: 0,
  oneAP: 0,
  removes: 0,
  blocked: 0,
  visits: 0,
  reentries: 0,
  changed: 0,
  same: 0,
}
const all = [
  ...Object.values(outdoors).flat(),
  ...Object.values(themes).flatMap((t) => Object.values(t).flat()),
]
assert.deepEqual([...all].sort(), Object.keys(sources).sort())
assert.equal(new Set(Object.values(sources).map((x) => x.name)).size, all.length)
for (const [id, s] of Object.entries(sources)) {
  summary.sources++
  for (const e of s.effects) {
    assert(conditions.some((t) => t.label === e.label && t.kind === e.kind))
    assert(!/Fatigue|Environmental|Immobile|Controlled by|Disable/.test(e.label))
    assert.equal(e.label.includes(' X'), !!e.x)
    assert([5, 10].includes(e.magnitude))
  }
  for (const pattern of s.layouts) {
    summary.layouts++
    assert.match(pattern, /^[1-5]+$/)
    const zs = columns(pattern)
    assert.equal(new Set(zs).size, zs.length)
    const p = { id, pattern }
    assert.deepEqual(atBattle(p, false), p)
    assert.equal(atBattle(p, true).id, s.wet ? 'clear' : id)
    for (let bound = 1; bound <= 5; bound++)
      for (const required of [false, true]) {
        if (!allowed(s, required, bound, false).includes(pattern) || !hazardous(s)) continue
        for (let mask = 0; mask < 32; mask++) {
          const free = cols.filter((z) => !(mask & (1 << (z - 1))))
          if (5 - free.length > bound) continue
          assert(free.filter((z) => !zs.includes(z)).length >= (required ? 2 : 1))
          summary.occupancyMasks++
        }
      }
    if (s.wet) assert.deepEqual(allowed(s, false, 1, true), [])
    for (const z of zs) {
      const a = figure('a', z, 2)
      const c = create(a, figure('b', 1), environment(id, pattern))
      assert.equal(a.conditions.filter((v) => v.environment).length, s.effects.length)
      assert.equal(c.jobs.length, 0)
      assert.equal(c.stack.length, 0)
      assert.deepEqual(removalPool(a.conditions, sweep.bindings), [])
      c.ended = true
      openTurn(c, 'a', 2)
      const pulse = s.effects.find((v) => ['Regenerate', 'Recurring X'].includes(v.label))
      const compel = s.effects.some((v) => v.label === 'Compel X')
      assert.equal(c.jobs.length, pulse ? 1 : 0)
      if (pulse) {
        resolveNext(c, c.jobs[0])
        assert.equal(c.stack.length, 1)
        pass(c)
        pass(c)
        assert.equal(a.damage, pulse.label === 'Regenerate' ? 15 : 25)
        summary.pulses++
      }
      assert(!compel)
      if (stressOnly[id]) {
        for (const points of [1, 2]) {
          const actor = figure('a', z, points)
          const d = create(actor, figure('b', 1), stressEnvironment(id, pattern))
          settleCompel(d)
          settleCompel(d)
          assert.equal(actor.ap, points - 1)
          if (points === 1) {
            assert.throws(() => beginMovement(d, 'a', 3))
            summary.oneAP++
          } else {
            beginMovement(d, 'a', 3)
            pass(d)
            pass(d)
            assert.equal(actor.zone, 3)
            summary.compels++
          }
        }
      }
      const exit = cols.find((n) => Math.abs(z - n) === 1 && !zs.includes(n))
      if (hazardous(s)) {
        assert(exit)
        beginMovement(c, 'a', exit)
        pass(c)
        pass(c)
        assert.equal(a.zone, exit)
        assert(!a.conditions.some((v) => v.environment))
        assert.equal(a.ap, 1)
        const lone = figure('a', z, 1)
        const low = create(lone, figure('b', 1), environment(id, pattern))
        settleCompel(low)
        beginMovement(low, 'a', exit)
        pass(low)
        pass(low)
        assert.equal(lone.zone, exit)
        assert.equal(lone.ap, 0)
        summary.exits++
      }
    }
    for (const e of s.effects) {
      const a = figure('a', zs[0]),
        b = figure('b', zs.at(-1))
      const state = create(a, b, environment(id, pattern))
      settleCompel(state)
      const act = () =>
        declare(state, 'a', 'Probe', {
          targets: [s.name],
          remove: { [s.name]: [{ name: nameOf(e), kind: e.kind }] },
          critical: 'double',
        })
      if (!s.interactable) {
        assert.throws(act)
        summary.blocked++
        continue
      }
      const { degrees } = act()
      assert(degrees > 0)
      pass(state)
      pass(state)
      const expected = Math.max(0, e.magnitude - Math.ceil(degrees / 5))
      for (const list of [state.environments[s.name].effects, a.conditions, b.conditions]) {
        assert.equal(list.find((v) => nameOf(v) === nameOf(e))?.magnitude ?? 0, expected)
      }
      summary.removes++
      assert.deepEqual(environment(id, pattern)[s.name].effects, s.effects)
    }
  }
}
const variants = new Set()
for (const origin of Array.from({ length: 128 }, (_, i) => i))
  for (const [site, place] of Object.keys(themes).entries()) {
    let previous
    for (let visit = 0; visit < 8; visit++) {
      const d = discover(
        derive(origin, 'entrance/' + (site + 16)),
        visit,
        false,
        [100, 125, 175][visit % 3]
      )
      const f = family(origin, site + 16, visit, place, d.depth)
      assert(f.pool.length >= 1 && f.pool.length <= 3 && new Set(f.pool).size === f.pool.length)
      assert(themes[place][f.theme].slice(0, 2).includes(f.pool[0]))
      assert(f.pool.every((k) => themes[place][f.theme].includes(k)))
      variants.add(f.pool.join('/'))
      const slots = d.maps.flatMap((m, floor) =>
        m.spawns.map(({ seed, guardian }, index) => ({
          origin,
          site: site + 16,
          place,
          depth: d.depth,
          seed,
          floor,
          index,
          where: guardian ? 'required' : 'optional',
          opposingColumns: 1 + (seed % 5),
          gated: false,
        }))
      )
      const assigned = assign(f, slots)
      assert.deepEqual(
        assigned,
        assign(family(origin, site + 16, visit, place, d.depth), slots.toReversed())
      )
      for (const [i, s] of slots.entries()) {
        const plan = assigned[i]
        if (plan.id === 'clear') continue
        assert(f.pool.includes(plan.id))
        assert(
          allowed(sources[plan.id], s.where === 'required', s.opposingColumns, false).includes(
            plan.pattern
          )
        )
        if (s.where === 'required') assert(themes[place][f.theme].slice(0, 2).includes(plan.id))
      }
      if (previous) {
        summary.reentries++
        if (f.theme === previous) summary.same++
        else summary.changed++
      }
      previous = f.theme
      summary.visits++
    }
  }
assert(summary.same && summary.changed)
summary.distinctPools = variants.size
assert.throws(() => family(3, 1, 0, 'unknown', 1))
assert.throws(() => worldPlan({ where: 'world', place: 'unknown', seed: 0, opposingColumns: 1 }))
assert.throws(() => allowed(sources.bark, true, 6, false))
const stats = JSON.parse(readFileSync('.artifacts/themes/survey.json'))
for (const group of [stats.first, stats.second])
  for (const [key, target] of Object.entries({ world: 15, optional: 25, required: 10 }))
    assert(Math.abs(group[key].pct - target) < 1.5)
assert(stats.visits.all.zero > 0 && stats.visits.all.varied > 0 && stats.visits.all.repeated > 0)
assert(stats.comparison.balanced.exact < stats.comparison.uniform.exact)
assert.equal(Object.keys(stats.sources).length, all.length)
console.log(JSON.stringify(summary, null, 2))

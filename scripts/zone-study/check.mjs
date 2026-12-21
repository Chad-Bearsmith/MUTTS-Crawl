// MUTTS Environmental Effects, Banes & Boons, SRD 40–41 Selections.
// Checks for Review 31b only. No changes to the Journey or its save schema.
import assert from 'node:assert/strict'
import { sources, pools, environment, candidates, atBattle, oneStepExit, plan } from './catalog.mjs'
import { conditions } from '../../src/rules/library.ts'
import { apply, active, nameOf, rollEffects, adjustment } from '../../src/rules/conditions.ts'
import { occupy, interact } from '../../src/rules/effects.ts'
import { unit } from '../../src/rules/runtime.ts'
import { removalPool } from '../../src/rules/resolution.ts'
import { generateSkill } from '../../src/rules/construction.ts'
import { encounter, declare, pass } from '../../src/rules/encounter.ts'
const columns = [1, 2, 3, 4, 5]
const labels = (cs) => cs.map((c) => [c.kind, nameOf(c), c.magnitude])
const layouts = new Set(),
  seen = new Set(),
  sampled = new Set()
const make = (name, ...required) =>
  generateSkill(7, { name, points: 160, required: ['function.action', 'range.any', ...required] })
const sweep = make('Sweep', 'effect.remove')
const attack = make('Fire', 'effect.attack', 'damage.fire')
const fighter = (id, zone, skills) =>
  unit(
    { id, zone, damage: 0, threshold: 500, allied: id === 'A', conditions: [], defeated: false },
    6,
    skills
  )
let casts = 0
for (const [id, s] of Object.entries(sources)) {
  assert.equal(typeof s.interactable, 'boolean')
  assert.equal(s.effects.length, s.details.length)
  assert(s.effects.length > 0 && s.effects.length <= 2)
  assert.equal(s.patterns.length, new Set(s.patterns).size)
  for (const e of s.effects) {
    assert(conditions.some((c) => c.kind === e.kind && c.label === e.label))
    assert(Number.isSafeInteger(e.magnitude) && e.magnitude > 0)
    assert(!/Environmental|Fatigue/.test(nameOf(e)))
    assert.equal(e.label.includes(' X'), Boolean(e.x))
    assert.deepEqual(apply([], { ...e, environment: true }), [])
  }
  for (const p of s.patterns) {
    assert.match(p, /^[1-5]+$/)
    assert.equal(new Set(p).size, p.length)
    const env = environment(id, p)[s.name]
    assert.equal(env.interactable, s.interactable)
    if (s.effects.some((e) => e.kind === 'Bane')) assert(oneStepExit(p))
    layouts.add(id + '/' + p)
    let status = []
    for (const z of [...columns, ...columns.toReversed()]) {
      status = occupy(status, z, [env])
      assert.deepEqual(labels(status), env.zones.includes(z) ? labels(s.effects) : [])
      assert.deepEqual(removalPool(status, sweep.bindings), [])
      if (!env.zones.includes(z)) continue
      for (const e of s.effects) {
        const sign = e.kind === 'Boon' ? 1 : -1
        if (['Hinder X', 'Boost X'].includes(e.label))
          assert.equal(rollEffects(status, [e.x], true).delta, e.magnitude * sign)
        else if (e.label === 'Amplify X')
          assert.equal(adjustment(status, 'Damage', e.x, false), e.magnitude)
        else assert.equal(adjustment(status, e.label.slice(7), 'Test', false), -e.magnitude)
      }
    }
    // SRD Environmental Tags. A pure Remove may reach the shared source
    // through any covered column. Its occupant copy is always protected.
    for (const [at, sel] of env.effects.entries()) {
      const label = nameOf(sel),
        kind = sel.kind
      const typed = make('Clean', 'effect.remove-' + kind.toLowerCase())
      const nested = {
        'Hinder X': 'bane.hinder-x-universal-or-category',
        'Boost X':
          'boon.boost-x-' +
          (['Piercing', 'Fire'].includes(sel.x) ? 'damage-bane-boon' : 'universal-or-category'),
        'Amplify X': 'bane.amplify-x',
      }
      const named = make('Dispel', {
        id: 'effect.remove-specific',
        x: sel.x ? { id: nested[sel.label], x: sel.x } : label,
      })
      const local = generateSkill(7, {
        name: 'Hush',
        points: 160,
        required: ['function.action', 'range.same-zone', 'effect.remove'],
      })
      for (const [use, auto, skip] of [
        [named, true, false],
        [local, false, false],
        [sweep, false, false],
        [typed, false, false],
        [sweep, false, true],
      ]) {
        const a = fighter('A', env.zones.at(-1), [use, attack])
        const b = fighter('B', env.zones[0], [])
        const e = encounter([a, b], { active: 'A', round: 1, turn: 1 }, 5, environment(id, p))
        assert.throws(() => declare(e, 'A', 'Fire', { targets: [s.name] }))
        const attempt = () =>
          declare(e, 'A', use.name, {
            targets: [s.name],
            remove: { [s.name]: auto || skip ? [] : [{ name: label, kind }] },
            critical: 'double',
          })
        if (!s.interactable) {
          assert.throws(attempt)
          continue
        }
        const result = attempt()
        assert(result.degrees > 0)
        pass(e)
        pass(e)
        const expected = structuredClone(s.effects)
        if (!skip) expected[at].magnitude -= Math.ceil(result.degrees / 5)
        const remain = labels(expected.filter((c) => c.magnitude > 0))
        assert.deepEqual(labels(e.environments[s.name].effects), remain)
        for (const t of [a, b]) assert.deepEqual(labels(t.conditions), remain)
        casts++
      }
    }
    if (s.interactable) {
      const first = env.effects[0],
        m = first.magnitude
      assert.throws(() => interact(env, 6, first, 10))
      interact(env, env.zones.at(-1), first, 6)
      assert.equal(first.magnitude, m - 2)
      assert.equal(s.effects[0].magnitude, m)
      while (env.effects.length) interact(env, env.zones[0], env.effects[0], 100)
      assert.deepEqual(occupy([], env.zones.at(-1), [env]), [])
    }
  }
}
let checks = 0,
  trials = 0
for (const place of Object.keys(pools)) {
  for (const mandatory of [false, true])
    for (let opposingColumns = 1; opposingColumns <= 5; opposingColumns++) {
      const context = { mandatory, opposingColumns }
      const options = candidates(place, context)
      assert(options.some((o) => o.id === 'clear'))
      for (const { id, patterns } of options) {
        if (mandatory) assert(['clear', 'water'].includes(id))
        for (const pattern of patterns) {
          if (id === 'clear') continue
          seen.add(id + '/' + pattern)
          if (!sources[id].effects.some((e) => e.kind === 'Bane')) continue
          for (let mask = 0; mask < 32; mask++) {
            const open = columns.filter((z) => !(mask & (1 << (z - 1))))
            if (5 - open.length > opposingColumns) continue
            assert(open.filter((z) => !pattern.includes(String(z))).length >= (mandatory ? 2 : 1))
            checks++
          }
        }
      }
      for (let seed = 0; seed < 1000; seed++) {
        const fixed = plan(place, seed, context)
        assert.deepEqual(fixed, plan(place, seed, context))
        assert(options.some((o) => o.id === fixed.id && o.patterns.includes(fixed.pattern)))
        assert.deepEqual(atBattle(fixed, false), fixed)
        assert.deepEqual(
          atBattle(fixed, true),
          sources[fixed.id]?.drained ? { id: 'clear', pattern: '' } : fixed
        )
        if (fixed.id !== 'clear') sampled.add(fixed.id + '/' + fixed.pattern)
        trials++
      }
    }
  const counts = {}
  for (let seed = 0; seed < 1000; seed++) {
    const { id } = plan(place, seed)
    counts[id] = (counts[id] ?? 0) + 1
  }
  console.log(place, counts)
}
assert.deepEqual(seen, layouts)
assert.deepEqual(sampled, layouts)
const chimes = environment('chimes', '24')['Ward Chimes']
const resistance = (n) => ({ kind: 'Boon', label: 'Reduce Environmental Bane', magnitude: n })
const exposure = (rules) => rollEffects(occupy(rules, 2, [chimes]), ['Attack'], true).delta
assert.equal(exposure([resistance(3)]), -2)
assert.equal(exposure([resistance(5)]), 0)
assert.equal(exposure([]), -5)
const normal = { kind: 'Bane', label: 'Hinder X', x: 'Attack', magnitude: 8 }
const same = occupy([normal], 2, [chimes])
assert.equal(active(same).find((c) => c.kind === 'Bane').magnitude, 9)
assert.deepEqual(occupy(same, 3, [chimes]), [normal])
assert.throws(() => environment('chimes', '123'))
assert.throws(() => plan('unknown', 2))
assert.throws(() => plan('Sunken Kiln', -1))
assert.throws(() => candidates('Sunken Kiln', { opposingColumns: 6 }))
console.log({ layouts: layouts.size, casts, checks, trials })

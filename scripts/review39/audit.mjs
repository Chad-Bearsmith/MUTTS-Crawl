// SRD Death & Consequences and Effect Tags. Check repeated losses and
// exact changes in Final Degrees independently of the bot's choice of target.
import assert from 'node:assert/strict'
import { generateBuild } from '../../src/rules/starters.ts'
import { party, takeConsequence, relieve } from '../../src/rules/party.ts'
import { personalConsequence } from '../../src/rules/consequences.ts'
import { refresh } from '../../src/rules/runtime.ts'
import { active, rollEffects } from '../../src/rules/conditions.ts'
import { resolveEffect } from '../../src/rules/effects.ts'
import { build } from '../review38/broader.mjs'
import { read } from '../review38/evidence.mjs'
import { sets, results } from './stats.mjs'
const data = sets('p2'),
  e = sets('e2'),
  target = sets('target')
assert.deepEqual([data.length, e.length, target.length], [1428, 1536, 384])
const groups = new Map(),
  stats = results(data, e)
let index = 0,
  repeated = 0,
  companions = 0,
  min = 0,
  changed = 0,
  protectedHits = 0
function verify(family, p, s) {
  const unit = structuredClone(s.field[0])
  unit.damage = Math.floor(unit.threshold / 2)
  refresh(unit)
  const test = unit.conditions.find((q) => q.origin === p.name)
  assert(test && active(unit.conditions).some((q) => q.origin === p.name), p.name)
  const before = unit.conditions.filter((c) => c.origin !== p.name)
  const apply = (kind, label, x) => ({ kind, condition: { kind, label, x, magnitude: 1 } })
  const remove = (kind, name) => ({ kind: 'Remove', selected: { kind, name } })
  const t = p.labels.at(-1),
    n = p.magnitude
  const cases = {
    Scar: { kind: 'Damage', label: t.slice(8) },
    Echo: apply('Bane', 'Recurring X', t.slice('Amplify Recurring '.length)),
    Glare: apply('Bane', 'Blind'),
    Snare: apply('Bane', 'Immobile'),
    Wounded: apply('Bane', 'Blind'),
    Recovery: { kind: 'Recover' },
    Bolster: apply('Boon', 'Hidden'),
    Veil: apply('Boon', 'Hidden'),
    Focus: apply('Boon', 'Boost X', t.slice('Reduce Boost '.length)),
    Entangled: remove('Bane', 'Immobile'),
    Cleanse: remove('Bane', 'Blind'),
    Dispel: remove('Boon', 'Hidden'),
  }
  const effect = cases[family]
  if (!effect) {
    assert(['Named', 'Initiative'].includes(family))
    const init = family === 'Initiative'
    const roll = (cs) =>
      rollEffects(cs, init ? ['Universal', 'Stamina'] : [t.slice(7)], false, init).delta
    assert.equal(roll(unit.conditions) - roll(before), -n)
    if (!init) {
      const chosen = s.build.skills.find((q) => q.name === t.slice(7))
      assert(
        chosen &&
          !chosen.unsecured &&
          !chosen.labels.includes('Transferable') &&
          !chosen.labels.includes('Unerring')
      )
      const roles = chosen.labels.filter((l) =>
        ['Attack', 'Recover', 'Defend', 'Bolster', 'Support', 'Move', 'Oppose'].includes(l)
      )
      assert(
        roles.length &&
          roles.every((l) =>
            s.build.skills.some((o) => o !== chosen && o.labels.includes(l) && (o.total ?? 0) >= 50)
          )
      )
      protectedHits++
    }
    return
  }
  const resolve = (conditions, eff, tags = []) => {
    const u = structuredClone({ ...unit, conditions })
    if (eff.kind === 'Remove' && eff.selected.name !== t)
      u.conditions.push({ kind: eff.selected.kind, label: eff.selected.name, magnitude: 20 })
    return resolveEffect(u, eff, {
      initial: 20,
      critical: false,
      own: true,
      opposition: [],
      support: [],
      tags,
    }).final
  }
  const delta = resolve(unit.conditions, effect) - resolve(before, effect)
  assert.equal(delta, t.startsWith('Reduce') ? -n : n, t)
  if (delta < 0)
    assert.equal(
      resolve(unit.conditions, effect, ['Unreducable']),
      resolve(before, effect, ['Unreducable'])
    )
  const other = family === 'Scar' ? { kind: 'Recover' } : { kind: 'Damage', label: 'Fire' }
  assert.equal(resolve(unit.conditions, other), resolve(before, other))
  if (['Cleanse', 'Entangled'].includes(family))
    assert.equal(resolve(unit.conditions, remove('Bane', t)), 20)
  if (family === 'Entangled')
    assert.equal(
      resolve(unit.conditions, remove('Bane', 'Blind')),
      resolve(before, remove('Bane', 'Blind'))
    )
}
for (let i = 0; i < 3; i++)
  for (const pool of ['loss', 'broad', 'extra']) {
    for (const r of read('review38/' + pool + '-' + i).filter((r) => !r.win)) {
      const original = pool === 'loss' ? generateBuild(r.ps, r.index) : build(r.i, i)
      const entry = data[index++]
      assert.equal(entry.seed, r.seed)
      let s = party(original, r.seed)
      if (original.independent.length) companions++
      const names = []
      for (let j = 0; j < 3; j++) {
        const {
          purchase: p,
          family,
          band,
        } = personalConsequence(s.build, (r.seed + 3417 * j) >>> 0, r.events, s.field[0])
        if (!j) assert.equal(entry.spec, JSON.stringify([p.name, p.bindings, p.magnitude]))
        if (s.build.skills.some((q) => q.fn === 'Flaw' && q.magnitude >= 12)) assert(band < 2)
        if (s.build.skills.some((q) => q.fn === 'Flaw' && q.labels.at(-1) === p.labels.at(-1))) {
          repeated++
          assert.equal(band, 0)
        }
        assert(!names.includes(p.name))
        names.push(p.name)
        const old = structuredClone(s.build)
        takeConsequence(s, p)
        assert.deepEqual(s.build.independent, original.independent)
        assert(!s.field.slice(1).some((u) => u.conditions.some((c) => c.origin === p.name)))
        assert.deepEqual(relieve(s, p.name).build, old)
        if (j === 0) {
          if (p.magnitude === 5) min++
          groups.set(family, (groups.get(family) ?? 0) + 1)
          verify(family, p, s)
          changed++
        }
      }
      for (const name of names) s = relieve(s, name)
      assert.deepEqual(s.build, original)
    }
  }
assert.equal(index, 1428)
assert.equal(groups.size, 14)
assert.equal(stats.plans, 64)
assert.equal(stats.roles, 64)
console.log(
  JSON.stringify(
    {
      ...stats,
      checks: { changed, repeated, companions, min, protectedHits },
      targeted: results(data, target).styles,
    },
    null,
    2
  )
)

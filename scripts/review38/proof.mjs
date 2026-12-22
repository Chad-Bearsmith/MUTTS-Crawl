// Examine the actual resolver on the same inputs, including counterexamples.
// Conditional effects must leave the caster's other actions alone.
import assert from 'node:assert/strict'
import { party, takeConsequence, relieve, stepParty } from '../../src/rules/party.ts'
import { generateBuild } from '../../src/rules/starters.ts'
import { refresh, finishScene } from '../../src/rules/runtime.ts'
import { rollEffects, active, nameOf, reduce } from '../../src/rules/conditions.ts'
import { resolveEffect } from '../../src/rules/effects.ts'
import { preview, options, proposal } from './personal.mjs'
import { buy, hinder } from '../review37/design.mjs'
import { read } from './evidence.mjs'
import { build } from './broader.mjs'
import { concrete } from '../../src/rules/bindings.ts'
const all = [0, 1, 2].flatMap((k) => read('review38/loss-' + k))
const wide = ['broad', 'extra']
  .flatMap((set) => [0, 1, 2].flatMap((k) => read('review38/' + set + '-' + k)))
  .filter((r) => !r.win)
const checked = {},
  distinct = new Set(),
  named = new Set(),
  coverage = new Set(),
  example = {},
  representative = {}
let n = 0,
  ind = 0
for (const r of [...all, ...wide]) {
  const b = r.ps !== undefined ? generateBuild(r.ps, r.index) : build(r.i, r.l)
  const pc = party(b, r.seed)
  if (b.independent.length) {
    ind++
    assert.throws(() => relieve(pc, b.independent[0].flaws[0].name), /personal Flaw/)
  }
  const list = options(b, r.seed, r.events)
  assert.deepEqual(
    options(b, r.seed, {}).map((t) => t.family),
    ['Initiative']
  )
  for (const { family, p } of list) {
    const ctx = structuredClone(pc)
    takeConsequence(ctx, p)
    const q = preview(ctx, p.name)
    assert.equal(Math.abs(q.net[1] - q.net[0]), 1)
    assert.equal(p.points, 55)
    assert.equal(p.remainder, 0)
    assert(!ctx.field.slice(1).some((u) => u.conditions.some((c) => c.origin === p.name)))
    const id = JSON.stringify(p.bindings)
    distinct.add(id)
    n++
    checked[family] = (checked[family] ?? 0) + 1
    const t = concrete(p.bindings.at(-1))
    if (family === 'Named') {
      named.add(t.x)
      assert(r.events.used.includes(t.x) || r.events.failed === t.x)
      const target = b.skills.find((q) => q.name === t.x)
      assert(
        !target.unsecured &&
          !target.labels.some(
            (l) => ['Transferable', 'Unerring', 'Shared Only'].includes(l) || /^Remove( |$)/.test(l)
          )
      )
      assert(!target.bindings.some((t) => ['reward.uses', 'reward-restriction.no-reset'].includes(t.id)))
      assert(target.total + q.net[0] >= 50)
      for (const k of ['Attack', 'Defend', 'Recover', 'Bolster', 'Move', 'Support', 'Oppose']) {
        if (target.labels.includes(k))
          assert(
            b.skills.some(
              (q) => q !== target && q.labels.includes(k) && (k !== 'Attack' || q.fn === 'Action')
            )
          )
      }
    }
    if (family === 'Scar') assert(!r.events.hits.includes(t.x))
    if (family === 'Recovery') assert(!b.skills.some((q) => q.labels.includes('Regenerate')))
    if (family === 'Snare') assert(r.events.banes.includes('Immobile'))
    if (family === 'Veil') assert(r.events.boons.includes('Hidden'))
    if (family === 'Dispel') assert(r.events.lost.length)
    const u = ctx.field[0]
    if (['Wounded', 'Bolster'].includes(family)) {
      const high = family === 'Wounded'
      const cut = high ? Math.ceil((u.threshold * 2) / 10) : Math.floor((u.threshold * 8) / 10)
      const away = high ? cut - 1 : cut + 1
      for (const d of [away, cut, away, cut]) {
        u.damage = d
        refresh(u)
        assert.equal(
          active(u.conditions).some((c) => c.origin === p.name),
          d === cut
        )
      }
    }
    if (family === 'Recovery') {
      const regen = { label: 'Regenerate', kind: 'Boon', magnitude: 5 }
      u.conditions.push(regen)
      for (const value of [5, 0, 5, 0]) {
        regen.magnitude = value
        refresh(u)
        assert.equal(
          active(u.conditions).some((c) => c.origin === p.name),
          value === 0
        )
      }
      u.conditions.pop()
    }
    const c = u.conditions.find((c) => c.origin === p.name)
    assert(c && !c.inactive)
    if (coverage.has(family)) continue
    representative[family] = { r, p, b }
    coverage.add(family)
    assert.equal(c.magnitude, p.magnitude)
    const before = pc.field[0]
    const run = (actor, e, tags = []) => {
      // Supply the same target snapshot with and without the tested Flaw.
      const unit = structuredClone(actor)
      unit.damage = Math.floor(unit.threshold / 2)
      refresh(unit)
      if (e.kind === 'Remove' && e.selected.name !== 'Reduce Remove Bane')
        unit.conditions.push({ kind: e.selected.kind, label: e.selected.name, magnitude: 20 })
      return resolveEffect(unit, e, {
        initial: 20,
        critical: false,
        own: true,
        opposition: [],
        support: [],
        tags,
      }).final
    }
    const apply = (kind, label) => ({ kind, condition: { kind, label, magnitude: 1 } })
    const remove = (kind, name) => ({ kind: 'Remove', selected: { kind, name } })
    const cases = {
      Scar: [{ kind: 'Damage', label: t.x }, { kind: 'Damage', label: r.events.type }, 10],
      Snare: [apply('Bane', 'Immobile'), apply('Bane', 'Blind'), 10],
      Wounded: [apply('Bane', 'Blind'), apply('Boon', 'Hidden'), 7],
      Veil: [apply('Boon', 'Hidden'), apply('Boon', 'Boost'), -10],
      Recovery: [{ kind: 'Recover' }, apply('Boon', 'Boost'), -8],
      Bolster: [apply('Boon', 'Boost'), { kind: 'Recover' }, -7],
      Cleanse: [remove('Bane', 'Blind'), remove('Bane', 'Reduce Remove Bane'), -9],
      Dispel: [remove('Boon', 'Boost'), remove('Bane', 'Blind'), 9],
    }
    if (cases[family]) {
      const [e, control, diff] = cases[family]
      const after = run(u, e),
        base = run(before, e)
      assert.equal(after - base, diff)
      assert.equal(run(u, control), run(before, control))
      if (diff < 0) assert.equal(run(u, e, ['Unreducable']), run(before, e, ['Unreducable']))
      example[family] = [base, after]
    } else {
      const init = family === 'Initiative'
      const roll = (actor, yes) =>
        rollEffects(
          actor.conditions,
          init ? ['Universal', 'Stamina'] : [yes ? t.x : 'Unrelated'],
          false,
          init && yes
        ).delta
      assert.equal(roll(u, true) - roll(before, true), -10)
      assert.equal(roll(u, false), roll(before, false))
      example[family] = [roll(before, true), roll(u, true)]
    }
    reduce(u.conditions, 'Bane', nameOf(c), c.magnitude)
    assert.equal(c.magnitude, 0)
    finishScene(u)
    assert.equal(c.magnitude, p.magnitude)
  }
}
assert.equal(coverage.size, 10)
// Secondary targeting, temporary equipment, unavailable purchases, missing
// evidence, overlap and legacy treatment.
const { p, b, r } = representative.Named
const skill = b.skills.find((q) => q.name === p.bindings.at(-1).x)
for (const edit of [
  { unsecured: true },
  ...['Transferable', 'Shared Only', 'Unerring', 'Inherited Only'].map((l) => ({
    labels: skill.labels.concat(l),
  })),
  ...['reward-restriction.no-reset', 'reward.uses', 'reward-unique.attached-to-x'].map((id) => ({
    bindings: skill.bindings.concat({ id, n: 1 }),
  })),
]) {
  const alt = { ...b, skills: b.skills.map((q) => (q === skill ? { ...q, ...edit } : q)) }
  assert(!options(alt, r.seed, r.events).some((t) => t.p.labels.at(-1) === p.labels.at(-1)))
}
const unerring = stepParty(party(generateBuild(1, 0), 1), {
  type: 'awardTag',
  skill: { name: 'Ink Blot' },
  tag: { id: 'unique.unerring' },
})
assert(
  !options(unerring.build, 5, { used: ['Ink Blot'] }).some(
    (t) => t.p.labels.at(-1) === 'Hinder Ink Blot'
  )
)
const dup = party(b, r.seed)
for (const name of ['Rattled', 'Rattled 2'])
  takeConsequence(dup, buy(b.skills, name, 55, [hinder(skill.name)]))
const first = preview(dup, 'Rattled')
assert.deepEqual(first.combined, [11, 11])
assert.deepEqual(preview(relieve(dup, 'Rattled', true), 'Rattled 2').combined, [11, 10])
for (const k of ['Snare', 'Veil']) {
  const p = representative[k].p
  const unrelated = party(generateBuild(1, 0), 1)
  takeConsequence(unrelated, p)
  assert.equal(relieve(unrelated, p.name, true).build.skills.at(-1).magnitude, p.magnitude - 1)
}
const scar = proposal(b, 8, { recurs: true, type: 'Cold', otherDamage: ['Fire', 'Bludgeoning'] })
assert.equal(scar.family, 'Initiative')
console.log(
  JSON.stringify(
    { n, ind, checked, bindings: distinct.size, named: named.size, example, first },
    null,
    2
  )
)

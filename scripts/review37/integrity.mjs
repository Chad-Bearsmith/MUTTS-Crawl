// SRD Flaw Rules, Wound thresholds, Remove, R18 and R28. Structural tests use
// real units. A synthetic stress event is not a simulated turn or an extra use.
import assert from 'node:assert/strict'
import { roles, design } from './design.mjs'
import { enemyPlan } from '../../src/rules/enemy.ts'
import { members } from '../../src/rules/combat.ts'
import { refresh, finishScene } from '../../src/rules/runtime.ts'
import { checkDistinctChoices, hasDamagePlan } from '../../src/rules/buildPolicy.ts'
import { rollEffects, adjustment } from '../../src/rules/conditions.ts'
import { universalTotal } from '../../src/rules/rounds.ts'
import { funding } from '../../src/rules/packages.ts'
const summaries = {}
for (const role of roles)
  summaries[role] = {
    seeds: 0,
    all: 0,
    selected: {},
    counts: {},
    max: 0,
    low3: Infinity,
    low10: Infinity,
    stress: 0,
    sets: new Set(),
  }
const version = Number(process.argv[2] ?? 5)
const target = Number(process.argv[3] ?? 256)
const inc = (o, key) => (o[key] = (o[key] ?? 0) + 1)
function probe(seed, report) {
  const { role, build: b, original, linked, options } = design(seed, version)
  const s = report
  s.seeds++
  const fs = b.skills.filter((p) => p.fn === 'Flaw')
  inc(s.counts, fs.length)
  inc(s.selected, linked.at(-1).name)
  s.sets.add(JSON.stringify(fs.map((p) => [p.labels, p.magnitude])))
  const core = b.skills.filter((p) => p.fn !== 'Flaw')
  assert.deepEqual(
    core,
    original.skills.filter((p) => p.fn !== 'Flaw')
  )
  assert.deepEqual(b.universal, original.universal)
  checkDistinctChoices(b)
  assert(hasDamagePlan(b, 'enemy'))
  const primary = core.find((p) => p.fn === 'Action' && p.labels.includes('Attack'))
  const [u] = members('enemy0', b, false)
  const total = (who, p, cs = who.conditions) =>
    p.total + rollEffects(cs, [p.name, ...p.labels], !p.labels.includes('Self Only')).delta
  const tempo = fs.find((p) => p.labels.includes('Hinder Initiative'))?.magnitude ?? 0
  const plain = { ...u, conditions: u.conditions.filter((t) => t.label !== 'Hinder Initiative') }
  assert.equal(universalTotal(plain, 'Stamina').total, universalTotal(u, 'Stamina').total)
  assert.equal(
    universalTotal(plain, 'Stamina', true).total - universalTotal(u, 'Stamina', true).total,
    tempo
  )
  if (s.seeds <= 12) {
    assert.deepEqual(design(seed, version).build, b)
    const other = design(seed, version, (skills) =>
      skills.forEach((p, i) => (p.name = 'Variant ' + i))
    ).build
    for (const p of other.skills.filter((t) => t.fn === 'Flaw'))
      for (const t of p.bindings) {
        if (t.id === 'flaw-bane.hinder-x' || t.id.startsWith('flaw.n-when-x'))
          assert.match(t.x, /^Variant [0-3]$/)
      }
  }
  for (const list of options) {
    s.all++
    const candidate = { ...b, skills: core.concat(list) }
    const budget = funding('Basic Foe', candidate).left
    assert.equal(budget.earned, 0)
    assert.equal(budget.general, 0)
    if (version === 5) assert(list.every((f) => f.magnitude <= 8))
    assert.equal(
      list.reduce((n, p) => n + p.points, 0),
      100
    )
    for (const p of list) {
      if (p.labels.includes('Hinder Initiative')) continue
      const [actor] = members('enemy0', candidate, false)
      const status = () => actor.conditions.find((c) => c.origin === p.name)
      const before = () => actor.conditions.filter((c) => c.origin !== p.name)
      const target = core.find(
        (sk) => sk.name === p.bindings.find((t) => t.id === 'flaw-bane.hinder-x')?.x
      )
      const trigger = p.bindings.find((t) => t.id.startsWith('flaw.n-when-x'))
      for (const q of core) if (q.total) assert.equal(total(actor, q), total(actor, q, before()))
      if (target) assert(target !== primary)
      const effect = () =>
        target
          ? total(actor, target, before()) - total(actor, target)
          : status().label === 'Amplify X'
            ? adjustment(actor.conditions, 'Damage', status().x, false) -
              adjustment(before(), 'Damage', status().x, false)
            : status().label === 'Reduce Recover'
              ? -adjustment(actor.conditions, 'Recover', 'Recover', true)
              : adjustment(actor.conditions, 'Bane', 'Blind', false) -
                adjustment(before(), 'Bane', 'Blind', false)
      if (trigger) {
        assert(p.magnitude <= 5)
        if (p.magnitude) {
          assert(status().inactive)
          refresh(actor, [
            { type: 'use', labels: [trigger.x] },
            { type: 'resolve', labels: [trigger.x], success: true },
          ])
          assert.equal(status().magnitude, p.magnitude)
          actor.damage = Math.ceil(actor.threshold * 0.25)
          refresh(actor)
          assert(!status().inactive)
        }
        const source = core.find((q) => q.name === trigger.x)
        assert(source && source !== target)
        const success = trigger.id.endsWith('success')
        const event = {
          type: success ? 'resolve' : 'use',
          labels: [source.name, ...source.labels],
          success: true,
        }
        refresh(actor, [
          { ...event, labels: ['An unrelated move'] },
          { ...event, type: success ? 'use' : 'resolve' },
        ])
        if (success) refresh(actor, [{ ...event, success: false }])
        assert.equal(status().magnitude, p.magnitude)
        if (version === 5)
          assert(source.bindings.some((t) => t.id === 'restriction.charges' && t.n <= 6))
        const steps = Math.min(10, source.bindings.find((t) => t.id === 'restriction.charges')?.n ?? 10)
        for (let i = 1; i <= steps; i++) {
          refresh(actor, [event])
          assert.equal(status().magnitude, p.magnitude + i * trigger.n)
          assert.equal(effect(), p.magnitude + i * trigger.n)
          assert.equal(total(actor, primary), total(actor, primary, before()))
          if (i === 3 && target) s.low3 = Math.min(s.low3, total(actor, target))
        }
        if (target) {
          s.low10 = Math.min(s.low10, total(actor, target))
          if (total(actor, target) < 20) s.stress++
        }
        if (version >= 4) {
          if (target)
            assert(
              total(actor, target) >= 25,
              role + ' ' + seed + ' ' + p.name + ' ' + total(actor, target)
            )
          else assert(status().magnitude <= 25)
        }
        s.max = Math.max(s.max, status().magnitude)
        finishScene(actor)
        assert.equal(status().magnitude, p.magnitude)
      } else {
        if (
          !p.labels.includes('If Wounded') &&
          !p.bindings.some((t) => t.id === 'flaw.over-n-10-wounded')
        ) {
          assert(!target)
          assert.equal(effect(), p.magnitude)
          if (version === 5) assert(p.magnitude <= 8)
          continue
        }
        const n = p.bindings.find((t) => t.id === 'flaw.over-n-10-wounded')?.n
        const cut = n ? Math.ceil((actor.threshold * n) / 10) : 1
        actor.damage = cut - 1
        refresh(actor)
        assert(status().inactive)
        actor.damage++
        refresh(actor)
        assert(!status().inactive)
        assert.equal(effect(), p.magnitude)
        if (status().label === 'Amplify Bane')
          assert(adjustment(actor.conditions, 'Bane', 'Blind', false) > 0)
        if (target) assert(total(actor, target) >= 30, role + ' ' + seed)
        assert.equal(total(actor, primary), total(actor, primary, before()))
        actor.damage--
        refresh(actor)
        assert(status().inactive)
      }
    }
  }
}
for (let i = 1; Object.values(summaries).some((s) => s.seeds < target); i++) {
  const seed = (Math.imul(i, 0x9e3779b9) ^ 0x1237fca5) >>> 0
  const s = summaries[enemyPlan(seed)]
  if (s && s.seeds < target) probe(seed, s)
}
for (const s of Object.values(summaries)) s.sets = s.sets.size
console.log(JSON.stringify(summaries, null, 2))

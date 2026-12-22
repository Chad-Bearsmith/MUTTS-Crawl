// SRD Death & Consequences, stacked Banes and Review 35 treatment.
// Exercise against seed-accurate fresh builds and the evidence of actual losses.
import assert from 'node:assert/strict'
import { party, relieve, stepParty, takeConsequence } from '../../src/rules/party.ts'
import { generateBuild, assembleStarter } from '../../src/rules/starters.ts'
import { consequence, members } from '../../src/rules/combat.ts'
import { rollEffects, adjustment, active } from '../../src/rules/conditions.ts'
import { refresh, finishScene } from '../../src/rules/runtime.ts'
import { proposal, preview } from './personal.mjs'
import { buy, hinder, slow, receive, amplify, over } from './design.mjs'
import { pool } from '../review36/pairs.mjs'
import { rows } from './results.mjs'
const out = {
  fresh: 0,
  doubles: 0,
  overlap: 0,
  equal: 0,
  oldOverlap: 0,
  drops: 0,
  tests: {},
  counts: {},
  examples: {},
}
const count = (map, key) => (map[key] = (map[key] ?? 0) + 1)
const target = (p) => p.bindings.find((t) => t.id === 'flaw-bane.hinder-x')?.x
function check(partySeed, t) {
  const { p } = t
  assert(!p.bindings.some((b) => b.id.startsWith('flaw.n-')))
  assert.equal(p.points, 55)
  assert.equal(p.fn, 'Flaw')
  assert.notEqual(t.delta, 0)
  const prev = structuredClone(partySeed)
  takeConsequence(partySeed, p)
  const reduced = preview(partySeed, p.name)
  assert.equal(reduced.source[1], p.magnitude - 1)
  assert.equal(reduced.cost, 50)
  assert.equal(reduced.remaining[0] - reduced.remaining[1], 50)
  assert.deepEqual(relieve(partySeed, p.name).build, prev.build)
  assert.deepEqual(partySeed.build.independent, prev.build.independent)
  assert.deepEqual(partySeed.build.universal, prev.build.universal)
  assert.deepEqual(partySeed.wealth, prev.wealth)
  if (target(p)) {
    const own = prev.build.skills.find((q) => q.name === target(p))
    assert(own && !own.labels.includes('Unerring'))
    assert(!own.unsecured && !own.labels.includes('Transferable'))
    assert(
      !own.labels.includes('Attack') ||
        prev.build.skills.some((q) => q !== own && q.fn === 'Action' && q.labels.includes('Attack'))
    )
  }
  return reduced
}
const { pc } = pool()
for (const [plan, list] of pc)
  for (const { seed, card } of list) {
    const b = assembleStarter(card, seed)
    const s = party(b, seed),
      old = party(b, seed)
    assert(!b.skills.some((p) => p.fn === 'Flaw'))
    out.fresh++
    // A repeated direct hit tests the harder case where exactly the same
    // evidence is available, even as new injuries are accepted.
    const evidence = { type: 'Electric', recurs: true, first: false }
    let last
    for (let n = 0; n < 2; n++) {
      const key = (seed + 9147 * n) >>> 0
      const o = consequence(old.field[0], key)
      const t = proposal(s.build, key, evidence)
      assert.deepEqual(t, proposal(s.build, key, evidence))
      if (n) {
        out.doubles++
        if (last.old === o.labels.at(-1)) out.oldOverlap++
        if (last.next === t.p.labels.at(-1)) out.overlap++
      }
      takeConsequence(old, o)
      const { net } = check(s, t)
      if (net[0] === net[1]) out.equal++
      last = { old: o.labels.at(-1), next: t.p.labels.at(-1) }
    }
    const child = b.independent.at(0)
    if (child) assert.throws(() => relieve(s, child.flaws[0].name), /personal Flaw/)
  }
// Review 36 reproducible duplicate. Reducing the other source costs a
// further 50 and finally improves the effective roll penalty.
{
  const [{ card, seed }] = pc.get('Kite Courier')
  const s = party(assembleStarter(card, seed), seed)
  for (const name of ['Rattled', 'Rattled 2'])
    takeConsequence(s, buy(s.build.skills, name, 55, [hinder('Tail Fin')]))
  const first = preview(s, 'Rattled')
  const next = relieve(s, 'Rattled', true)
  const second = preview(next, 'Rattled 2')
  assert.deepEqual(first.combined, [11, 11])
  assert.deepEqual(second.combined, [11, 10])
  assert.equal(first.net[0], first.net[1])
  assert.equal(second.net[1] - second.net[0], 1)
  assert.deepEqual(first.remaining, [1100, 1050])
  out.tests.stacked = [first, second, preview(s, 'Rattled', 'remove'), preview(s, 'Rattled', 'reward')]
}
{
  const s = stepParty(party(generateBuild(1, 0), 1), {
    type: 'awardTag',
    skill: { name: 'Ink Blot' },
    tag: { id: 'unique.unerring' },
  })
  const old = consequence(s.field[0], 5)
  assert.equal(target(old), 'Ink Blot')
  for (let seed = 0; seed < 128; seed++) assert.notEqual(target(proposal(s.build, seed).p), 'Ink Blot')
  const next = proposal(s.build, 5)
  const ink = s.build.skills.find((q) => q.name === 'Ink Blot')
  const before = rollEffects(s.field[0].conditions, [ink.name, ...ink.labels], true).delta
  takeConsequence(s, old)
  const after = rollEffects(s.field[0].conditions, [ink.name, ...ink.labels], true).delta
  assert.equal(before, after)
  assert.deepEqual(preview(s, old.name).net, [before, after])
  out.tests.ink = { before, after, old: old.labels, next: next.p.labels }
}
{
  const b = generateBuild(1, 0)
  const s = party(b, 1)
  // Retired candidate only. Verify why a repeated hit would snowball.
  const p = buy(b.skills, 'Aftershock', 55, [receive('Electric', 5), amplify('Electric')])
  takeConsequence(s, p)
  const [u] = members('player', s.build, true)
  const d = () => adjustment(u.conditions, 'Damage', 'Electric', false)
  assert.equal(d(), 5)
  refresh(u, [
    { type: 'receive', kind: 'Damage', success: false, labels: ['Electric'] },
    { type: 'receive', kind: 'Damage', success: true, labels: ['Acid'] },
  ])
  assert.equal(d(), 5)
  refresh(u, [{ type: 'receive', kind: 'Damage', success: true, labels: ['Electric'] }])
  assert.equal(d(), 10)
  finishScene(u)
  assert.equal(d(), 5)
  let v = s
  for (let i = 0; i < 5; i++) v = relieve(v, p.name, true)
  assert.throws(() => relieve(v, p.name, true))
  assert.equal(v.build.skills.at(-1).points, 30)
  assert.deepEqual(relieve(v, p.name).build, b)
  out.tests.scar = { start: 5, after: 10, reset: d(), finalCure: 300 }
  const wound = party(b, 1)
  takeConsequence(wound, buy(b.skills, 'Frayed Nerves', 55, [over(2), 'bane.amplify-bane']))
  const victim = wound.field[0],
    cut = Math.ceil(victim.threshold * 0.2)
  for (const val of [cut - 1, cut, cut - 1]) {
    victim.damage = val
    refresh(victim)
    assert.equal(
      active(victim.conditions).find((c) => c.origin === 'Frayed Nerves')?.magnitude ?? 0,
      val === cut ? 7 : 0
    )
  }
  out.tests.threshold = preview(wound, 'Frayed Nerves')
  // All unavailable or temporary purchases must use the fallback.
  const only = generateBuild(5, 0).skills.find((p) => p.name === 'Black Ledger')
  const guard = { ...only, name: 'Spare Guard' }
  const isolated = { ...b, skills: [only, guard], independent: [] }
  assert.equal(proposal(isolated, 0, { failed: only.name }).family, 'Named')
  assert.equal(proposal({ ...isolated, skills: [only] }, 0, { failed: only.name }).family, 'Initiative')
  for (const extra of [
    { unsecured: true },
    { labels: [...only.labels, 'Transferable'] },
    { bindings: [...only.bindings, { id: 'reward.uses', n: 3 }] },
    { labels: [...only.labels, 'Shared Only'] },
    { bindings: [...only.bindings, { id: 'reward-restriction.no-reset' }] },
  ]) {
    const test = { ...b, skills: [{ ...only, ...extra }, guard], independent: [] }
    assert(proposal(test, 0, { failed: only.name }).p.bindings.some((t) => t.id === slow))
  }
  for (let i = 0; i < 128; i++) {
    assert(!proposal(b, i, { type: 'Cold', recurs: false }).family.includes('Scar'))
    assert(!proposal(b, i, {}).family.includes('Scar'))
  }
}
if (!process.argv.includes('--fixtures')) {
  for (const fold of [0, 1, 2]) {
    const trials = rows(5, fold)
    assert.equal(trials.length, 640)
    for (const r of trials.filter((t) => !t.brief.study[0])) {
      const b = generateBuild(r.ps, r.index),
        s = party(b, r.seed)
      const t = proposal(b, r.seed, r.events)
      const treatment = check(s, t)
      const { p, family } = t
      assert.notEqual(treatment.net[0], treatment.net[1])
      count(out.counts, family)
      out.drops++
      if (family.includes('Scar')) assert(r.events.recurs && r.events.type)
      if (family === 'Wounded') assert(r.events.bane)
      if (p.name === 'Broken Guard') assert.equal(r.events.failed, target(p))
      const label = family === 'Named' ? p.name : family
      out.examples[label] ??= {
        plan: r.plan,
        role: r.role,
        seed: r.seed,
        reason: t.reason,
        name: p.name,
        labels: p.labels,
        magnitude: p.magnitude,
        treatment,
      }
    }
  }
}
console.log(JSON.stringify(out, null, 2))

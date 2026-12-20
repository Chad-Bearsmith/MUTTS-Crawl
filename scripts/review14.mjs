// Review 14. Rebuild the defense follow-up from Review 13's rested checkpoints.
// Only copies of the purchases are changed. Never write to the source directory.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { basename, join } from 'node:path'
import { members, combat } from '../src/rules/combat.ts'
import { trial, load, parties } from './review13.mjs'
import { guard, adapt } from './review13-guards.mjs'
import { compile } from '../src/rules/construction.ts'
import { extend } from '../src/rules/build.ts'
import { checkDistinctChoices } from '../src/rules/buildPolicy.ts'
import { schedule } from './review12.mjs'

export const high = (p) =>
  p.labels.includes('Defend') && !p.labels.includes('No Improvement') && p.points >= 175
export const protections = [
  'unique.unreducable',
  'unique.unreactable',
  'unique.unerring',
  'unique.unopposable',
]
export const redundant = (p) =>
  !p.labels.some((l) => ['Dynamic', 'Target Self'].includes(l)) &&
  ['Reactive', 'Self Only', 'If Targeted'].every((t) => p.labels.includes(t))
export const context = (b) =>
  [...b.universal, ...b.skills, ...b.independent.flatMap((i) => i.skills)].reduce(extend, {})
export function purchase(p, tags, ctx) {
  return compile(p.name, p.points, tags, { purpose: p.purpose, uncredited: p.uncredited, context: ctx })
}
// combat() preserves a returning party's static conditions. Refresh only the
// changed origin, including inherited effects. Keep all losses and history.
export function refreshOrigin(j, b, name) {
  const fresh = members('player', b, true)
  for (const u of j.party.field) {
    const revised = fresh.find((o) => o.id === u.id).conditions.filter((c) => c.origin === name)
    assert(revised.every((c) => !c.noReset))
    u.conditions = [...u.conditions.filter((c) => c.origin !== name), ...revised]
  }
}
export function assertPriced(spec, v) {
  for (const [a, b] of [
    [spec.player, v.player],
    [spec.enemies[0].build, v.enemies[0].build],
  ]) {
    // Two earned Elite checkpoints already carry several six-charge
    // Dispersers. Keep every item in combat. Check each alongside the
    // entire remaining kit so no experimental duplicate can be introduced.
    const disperser = (p) =>
      b === v.player &&
      p.name.endsWith(' Disperser') &&
      p.labels.includes('6 Charges') &&
      p.labels.includes('No Improvement')
    const copies = b.skills.filter(disperser)
    if (copies.length > 1) {
      assert.deepEqual(copies, a.skills.filter(disperser))
      const remaining = b.skills.filter((p) => !disperser(p))
      for (const item of copies) checkDistinctChoices({ ...b, skills: [...remaining, item] })
    } else checkDistinctChoices(b)
    assert.deepEqual(
      b.skills.map((p) => p.points),
      a.skills.map((p) => p.points)
    )
    for (const p of [...b.skills, ...b.independent.flatMap((i) => i.skills)])
      assert(!redundant(p), p.name)
  }
  return v
}
// Applies to standalone reactions too (e.g. Stand Ground), not genuine
// counterattacks against the source. Extended targeting has a wider window.
export function clean(spec) {
  for (const b of [spec.player, spec.enemies[0].build]) {
    for (const [i, p] of b.skills.entries()) {
      if (!redundant(p)) continue
      const revised = purchase(
        p,
        p.bindings.filter((t) => t.id !== 'restriction.if-targeted'),
        context(b)
      )
      assert.equal(revised.total, p.total - 10)
      b.skills[i] = revised
    }
  }
  return spec
}
export function corrected(spec, arm, j) {
  if (arm === 'base') return assertPriced(spec, spec)
  if (['innate', 'shield', 'reserve'].includes(arm)) return assertPriced(spec, adapt(arm, spec))
  assert(['swap', 'lean', 'veil', 'both', 'bothVeil'].includes(arm))
  const v = arm === 'both' || arm === 'bothVeil' ? adapt('innate', spec) : structuredClone(spec)
  const b = v.player
  const ctx = context(b)
  const i = b.skills.findIndex(high)
  const p = spec.player.skills[i]
  const g = guard(p, ctx)
  b.skills[i] =
    arm === 'swap'
      ? g
      : purchase(
          p,
          g.bindings.filter((t) => !protections.includes(t.id)),
          ctx
        )
  if (arm === 'veil' || arm === 'bothVeil') {
    const m = b.skills.findIndex(
      (t) =>
        t.fn === 'Passive' &&
        !t.labels.includes('Transferable') &&
        !t.labels.some(
          (l) => l.includes('Stamina') || l.includes('Initiative') || l.includes('Universal')
        ) &&
        t.magnitude >= 10
    )
    assert(m >= 0)
    const q = b.skills[m]
    const pass = purchase(q, [...q.bindings, { id: 'boon.hidden' }], ctx)
    assert.equal(q.magnitude - pass.magnitude, 8)
    b.skills[m] = pass
    refreshOrigin(j, b, q.name)
    const check = combat(v, j.party.field).state.field[0]
    assert(
      check.conditions.some(
        (c) =>
          c.origin === q.name && c.label === 'Hidden' && !c.inactive && c.magnitude === pass.magnitude
      )
    )
  }
  return assertPriced(spec, v)
}
export const read = (f) => JSON.parse(gunzipSync(readFileSync(f)))
export const save = (f, list) => writeFileSync(f, gzipSync(JSON.stringify(list)))
export const key = (r) => [r.seed, r.priority, r.draw].join('/')
export function paired(r, b) {
  for (const k of ['seed', 'draw', 'priority', 'first', 'plan', 'firstAP', 'lead', 'threshold'])
    assert.equal(r[k], b[k], k)
  if (r.arm !== 'reserve') assert(!r.stopped)
}
export function runStudy({
  root,
  out,
  arms,
  files,
  start,
  stride,
  change,
  each = 3,
  tier = 'Heroic Boss',
  reference = 'live',
}) {
  const list = schedule(each)
  for (const arm of arms) {
    const d = join(out, arm)
    mkdirSync(d, { recursive: true })
    for (const [index, f] of files(arm).entries()) {
      if (index % stride !== start) continue
      const path = join(d, basename(f))
      if (existsSync(path)) continue
      const base = reference
        ? read(
            join(
              root,
              reference,
              reference === 'earlier' ? basename(f).replace('health-', '') : basename(f)
            )
          )
        : []
      const j = load(f)
      const results = list.map((draw) => {
        const snapshot = structuredClone(j)
        const r = trial(snapshot, draw, tier, arm, (s) => change(clean(s), arm, snapshot))
        if (reference)
          paired(
            r,
            base.find((x) => x.draw === draw)
          )
        return r
      })
      save(path, results)
      console.log(
        arm,
        basename(f),
        results.length,
        results.filter((r) => r.answer).length,
        results.filter((r) => r.won).length
      )
    }
  }
}
if (import.meta.main) {
  const [
    root,
    out,
    start = '0',
    stride = '1',
    names = 'base,swap,lean,veil,both,bothVeil,innate,shield,reserve',
  ] = process.argv.slice(2)
  assert(root !== out)
  const all = parties(root).filter((f) => f.endsWith('-200.gz'))
  const focused = all.filter((f) => load(f).party.build.skills.some(high))
  assert.equal(focused.length, 15)
  assert.equal(all.length, 33)
  runStudy({
    root,
    out,
    arms: names.split(','),
    files: (arm) => (['base', 'innate', 'shield', 'reserve'].includes(arm) ? all : focused),
    start: +start,
    stride: +stride,
    change: corrected,
  })
}

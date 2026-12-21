// Compare the same draws across generators. Count structure, not authored
// names, Flaw/HP rolls, numeric knobs, order, or a change of attunement.
import assert from 'node:assert/strict'
import { draft, assembleStarter, plans } from '../../src/rules/starters.ts'
import { enemyPlan, generateEnemy, enemyPlans } from '../../src/rules/enemy.ts'
import { priorGenerator } from '../../src/rules/archetypes/variation.ts'
import { enemyPackages, budget } from '../../src/rules/creation.ts'
import { funding } from '../../src/rules/packages.ts'
import { checkDistinctChoices, hasDamagePlan } from '../../src/rules/buildPolicy.ts'
import { matchups, rival, starter, solo, partners } from '../../src/encounters/situations.ts'
import { retry } from '../review165/retry.mjs'

const groups = (b) => [b.skills.filter((p) => p.fn !== 'Flaw'), ...b.independent.map((c) => c.skills)]
function signatures(b) {
  const kits = groups(b)
  const bindings = kits.flat(2).flatMap((p) => p.bindings)
  const elements = [
    ...new Set(bindings.filter((t) => t.id.startsWith('damage.')).map((t) => t.id.slice(7))),
  ]
  const stock = new Set(bindings.flatMap((t) => t.z ?? t.x?.z ?? []))
  function key(t) {
    const type = elements.indexOf(t.id.slice(7))
    const id = t.id.startsWith('damage.') ? 'damage.' + type : t.id
    function norm(value) {
      if (!value || t.id === 'bane.compel-x') return ''
      if (typeof value === 'object') return key(value)
      if (stock.has(value)) return '@stock'
      if (value.startsWith('Amplify ')) return 'Amplify ' + norm(value.slice(8))
      const i = elements.indexOf(value.toLowerCase())
      return i === -1 ? value : '@element' + i
    }
    return [id, norm(t.x), norm(t.z)].join(':')
  }
  const shape = (active) =>
    kits
      .map((g) =>
        g
          .filter((p) => !active || p.fn !== 'Passive')
          .map((p) => p.bindings.map(key).sort().join('|'))
          .sort()
          .join('/')
      )
      .join(';')
  return [shape(false), shape(true)]
}

function validate(plan, before, after, tier) {
  assert.deepEqual(after.universal, before.universal)
  assert.deepEqual(
    after.skills.filter((p) => p.fn === 'Flaw'),
    before.skills.filter((p) => p.fn === 'Flaw')
  )
  assert.deepEqual(
    after.independent.map((c) => [c.ownerSkill, c.flaws]),
    before.independent.map((c) => [c.ownerSkill, c.flaws])
  )
  const prior = groups(before).flat(),
    next = groups(after).flat()
  assert.equal(next.length, prior.length)
  for (const [i, p] of next.entries()) {
    const orig = prior[i]
    assert.equal(p.name, orig.name)
    assert.equal(p.fn, orig.fn)
    assert.equal(p.points, orig.points)
    if (p.fn === 'Action' && p.labels.includes('Attack')) assert.deepEqual(p, orig)
    if (p.fn === 'Passive') {
      assert.equal(p.magnitude, orig.magnitude)
      const coverage = (s) => s.labels.map((l) => l.replace(/^(Boost|Fortune) /, '')).sort()
      assert.deepEqual(coverage(p), coverage(orig))
    }
    for (const l of orig.labels) {
      if (
        [
          'Attack',
          'Defend',
          'Innate',
          'Shared',
          '1 Free',
          'Source Only',
          'If Targeted',
          'If Wounded',
          'If Not Targeted',
          'Recover',
          'Move',
          'Support',
          'Hidden',
          'Bolster',
          'Regenerate',
        ].includes(l)
      )
        assert(p.labels.includes(l), plan + ' lost ' + l)
    }
    assert(!p.labels.some((l) => /Expertise|Fatigue/.test(l)))
    assert(!['Reactive', 'Self Only', 'If Targeted'].every((l) => p.labels.includes(l)))
    if (p.labels.includes('On Stamina') && p.labels.includes('Cooldown 1'))
      assert(orig.labels.includes('Cooldown 1'))
  }
  if (tier) {
    checkDistinctChoices(after)
    assert(hasDamagePlan(after, 'enemy'), plan)
    assert.deepEqual(funding(tier, after).left, {
      general: 0,
      earned: 0,
      defend: 0,
      expertise: budget(tier).expertise,
    })
  } else {
    const ten = retry(after)
    assert(ten >= 60, plan + ' failed its opener floor')
    return ten
  }
}

function study() {
  const all = [new Set(), new Set(), new Set(), new Set()],
    byPlan = new Map()
  let minimum = 100,
    samples = 0,
    changes = 0
  function add(plan, before, after, tier) {
    const row = byPlan.get(plan) ?? { samples: 0, sets: all.map(() => new Set()) }
    byPlan.set(plan, row)
    const ten = validate(plan, before, after, tier)
    if (ten !== undefined) minimum = Math.min(minimum, ten)
    row.samples++
    samples++
    const keys = [...signatures(before), ...signatures(after)]
    if (keys[1] !== keys[3]) changes++
    keys.forEach((key, i) => {
      all[i].add(key)
      row.sets[i].add(key)
    })
  }
  function result(expected) {
    assert.deepEqual([...byPlan.keys()].sort(), [...expected].sort())
    const sizes = (sets) => sets.map((s) => s.size)
    return {
      samples,
      changes,
      ...(minimum < 100 ? { minimum } : {}),
      totals: sizes(all),
      details: Object.fromEntries(
        [...byPlan].sort().map(([plan, row]) => [plan, [row.samples, ...sizes(row.sets)]])
      ),
    }
  }
  return { add, result }
}

const draw = (i) => Math.imul(i, 0x9e3779b9) >>> 0
export function players(n = 16384) {
  const stats = study()
  for (let i = 1; i <= n; i++) {
    const seed = draw(i)
    for (const c of draft(seed))
      stats.add(c.plan, assembleStarter(c, seed, true), assembleStarter(c, seed))
  }
  return stats.result(plans)
}
export function enemies(tier, n = 49152) {
  const stats = study()
  for (let i = 1; i <= n; i++) {
    const seed = draw(i)
    stats.add(
      enemyPlan(seed),
      generateEnemy(seed, tier, undefined, priorGenerator),
      generateEnemy(seed, tier),
      tier
    )
  }
  return stats.result(enemyPlans)
}
export function contexts() {
  const cases = []
  for (const tier of ['Basic Foe', 'Basic Elite', 'Basic Boss']) {
    const seen = new Set()
    for (const name of [...solo, ...partners]) {
      const player = starter(name, 10)
      for (const role of matchups(player, tier, 3).roles) {
        if (seen.has(role)) continue
        seen.add(role)
        cases.push({ tier, role, player })
      }
    }
  }
  assert.equal(cases.length, 10)
  return cases
}
export function specialists(n = 128) {
  const stats = study(),
    plans = []
  for (const { tier, role, player } of contexts()) {
    const key = role + ' / ' + tier
    plans.push(key)
    for (let i = 1; i <= n; i++)
      stats.add(
        key,
        rival(role, draw(i), tier, player, 3, true),
        rival(role, draw(i), tier, player, 3),
        tier
      )
  }
  return stats.result(plans)
}

if (import.meta.main) {
  const [pool, n] = process.argv.slice(2),
    size = n ? Number(n) : undefined
  const result =
    pool === 'players'
      ? players(size)
      : pool === 'specialists'
        ? specialists(size)
        : enemies(enemyPackages[+pool], size)
  console.log(JSON.stringify(result))
  for (const [plan, [, old, oldActive, current, active]] of Object.entries(result.details)) {
    assert(current > old && active > oldActive, pool + ' / ' + plan + ' failed to expand')
  }
}

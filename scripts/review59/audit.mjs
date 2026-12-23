import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { members } from '../../src/rules/combat.ts'
import { unit, prepare } from '../../src/rules/runtime.ts'
import { payUse } from '../../src/rules/declaration.ts'
import { generateProgressiveEnemy as make } from '../../src/rules/archetypes/progression.ts'
import { lineages } from '../../src/rules/archetypes/lineages.ts'
import { enemyPlan, enemyPlans } from '../../src/rules/enemy.ts'
import { stream } from '../../src/rules/construction.ts'
import { enemyPackages, budget } from '../../src/rules/creation.ts'
import { candidate } from './variant.mjs'
const attacker = unit(
  { id: 'player', allied: true, zone: 2, damage: 0, threshold: 300, defeated: false, conditions: [] },
  5,
  []
)
const evt = () => ({
  skill: 'attack',
  used: [],
  innateEdges: [],
  event: {
    kind: 'Action',
    source: 'player',
    targets: ['enemy0'],
    effects: [{ kind: 'Damage', label: 'Fire' }],
    tags: ['Action', 'Attack', 'Fire', 'Any'],
    initial: 40,
  },
})
const errors = new Set()
const allowed = new Set([
  'Insufficient AP or free uses',
  'Available in Round 2',
  'Available in Round 3',
  'Invalid targets or use conditions',
  'Insufficient Boon Magnitude',
])
export function probe(build) {
  const [e] = members('enemy0', build, false)
  e.zone = 3
  const kit = e.catalog.map((x) => x.purchase).filter((s) => s.fn !== 'Flaw' && s.fn !== 'Universal')
  const guards = kit.filter((x) => x.labels.includes('Defend'))
  const flag = (tag, list = kit) => list.some((p) => p.labels.includes(tag))
  const ready = () =>
    guards.flatMap((g) => {
      try {
        const t = prepare(
          [attacker, e],
          e,
          g.name,
          {
            active: 'player',
            turn: 1,
            round: 1,
            free: true,
            targets: g.labels.includes('Automatic') ? [] : [e.id],
          },
          evt()
        )
        return [t]
      } catch (err) {
        if (!allowed.has(err.message)) throw err
        errors.add(err.message)
        return []
      }
    })
  const first = ready()
  assert(first.length <= 1)
  const opening = !!first.length
  if (opening) assert.equal(payUse(first[0].cost, first[0].uses, e), 0)
  const repeat = opening && !!ready().length
  return {
    any: guards.length > 0,
    innate: flag('Innate', guards),
    automatic: flag('Automatic', guards),
    multiple: guards.length > 1,
    opening,
    repeat,
    healing: flag('Recover') || flag('Regenerate'),
    hidden: flag('Hidden'),
    boost: flag('Boost Health'),
    aid: flag('Fortune Defend') || flag('Boost Defend'),
  }
}
function check(before, b, tier) {
  const { limit, skills, flaws } = budget(tier)
  const kit = b.skills.filter((s) => s.fn !== 'Flaw')
  assert.equal(kit.length, (skills + flaws) / limit)
  assert(kit.every((p) => p.points === limit && !p.remainder))
  assert.equal(new Set(b.skills.map((p) => p.name)).size, b.skills.length)
  assert.deepEqual(b.universal, before.universal)
  assert.deepEqual(
    b.skills.filter((s) => s.fn === 'Flaw'),
    before.skills.filter((s) => s.fn === 'Flaw')
  )
  assert.deepEqual(
    kit.filter((s) => s.labels.includes('Attack')),
    before.skills.filter((s) => s.labels.includes('Attack'))
  )
  assert.deepEqual(kit[0], before.skills[0])
  if (limit < 150) assert.deepEqual(b, before)
  const labels = new Set(kit.flatMap((s) => s.labels))
  for (const skill of kit)
    for (const t of skill.bindings) {
      if (
        (t.id.startsWith('boon.') && t.id.endsWith('-universal-or-category')) ||
        t.id === 'restriction.use-n-x'
      )
        assert(
          ['Stamina', 'Health'].includes(String(t.x)) || labels.has(String(t.x)),
          skill.name + ' ' + t.x
        )
    }
}
if (import.meta.main) {
  const size = Number(process.argv[2] ?? 4),
    r = stream(0x55832)
  const pool = new Map(enemyPlans.map((p) => [p, []]))
  while ([...pool.values()].some((v) => v.length < size)) {
    const s = r.draw(2 ** 32),
      seeds = pool.get(enemyPlan(s))
    if (seeds.length < size) seeds.push(s)
  }
  const out = []
  for (const tier of enemyPackages) {
    const bp = budget(tier).limit
    for (const [plan, seeds] of pool)
      for (const seed of seeds) {
        try {
          const current = make(seed, tier),
            next = candidate(seed, tier, 'full')
          check(current, next, tier)
          const before = probe(current),
            after = probe(next)
          const kit = next.skills.filter((s) => s.fn !== 'Flaw')
          const edits = kit.flatMap((s, i) =>
            JSON.stringify(s) === JSON.stringify(current.skills[i])
              ? []
              : [{ was: current.skills[i], now: s }]
          )
          out.push({
            tier,
            bp,
            plan,
            seed,
            shelter: lineages[plan][1],
            before,
            after,
            changed: edits.length > 0,
            edits,
            guards: kit
              .filter((x) => x.labels.includes('Defend'))
              .map((p) => [p.name, p.total, ...p.labels]),
          })
        } catch (e) {
          console.error(tier, plan, seed)
          throw e
        }
      }
    const rows = out.filter((x) => x.tier === tier)
    const count = (side, key) => rows.filter((x) => x[side][key]).length
    console.log(
      tier,
      ...['any', 'innate', 'automatic', 'multiple', 'opening', 'repeat', 'aid'].map(
        (key) => count('before', key) + '/' + count('after', key)
      ),
      rows.filter((x) => x.changed).length
    )
  }
  console.log('Reasons rejected', errors)
  mkdirSync('.artifacts/review59', { recursive: true })
  writeFileSync('.artifacts/review59/builds-' + size + '.json', JSON.stringify(out))
}

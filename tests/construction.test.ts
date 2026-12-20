import { checkDefaultStarter } from '../src/rules/packages.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tags, lookup } from '../src/rules/library.ts'
import { allowedInCrawl, validateBinding, concrete, labelOf } from '../src/rules/bindings.ts'
import { compile, generateSkill } from '../src/rules/construction.ts'
import { generateBuild, generateLoadout } from '../src/rules/build.ts'
import { generate } from '../src/generation.ts'
import { conditionFromTag } from '../src/rules/effects.ts'
import { apply, type Condition } from '../src/rules/conditions.ts'

const context = {
  independents: ['Wisp', 'Cog'],
  summons: ['Wisp', 'Cog'],
  skills: ['Strike', 'Guard'],
  transferable: ['Moonstone'],

  customBanes: ['Scalded'],
  customBoons: ['Cloudstep'],
}
test('SRD 33 Skill Tags, Flaw Tags, Rewards · seeded construction, serialization and pricing by ID', () => {
  assert.deepEqual(
    tags.filter((t) => !allowedInCrawl(t.id)).map((t) => t.id),
    [
      'function.expertise',
      'bane.compel',
      'boon.reduce-fatigue',
      'expertise.broad',
      'expertise.limited',
      'expertise.specific',
      'flaw-bane.amplify-fatigue',
      'reward-restriction.no-stunt',
    ]
  )
  for (const [i, t] of tags.entries()) {
    if (!allowedInCrawl(t.id)) {
      assert.throws(() => generateSkill(i, { required: [t.id], context }), /Reference only/)
      continue
    }
    for (const seed of [i, 0, 1, 12345, 0xffffffff]) {
      const p = generateSkill(seed, { required: [t.id], context })
      assert.ok(
        p.bindings.some((b) => b.id === t.id),
        t.id
      )
      assert.deepEqual(
        compile(p.name, p.points, JSON.parse(JSON.stringify(p.bindings)), {
          context,
          purpose: p.purpose,
        }),
        p
      )
      assert.equal(p.points, p.cost + (p.total ?? p.magnitude! * 5 + p.remainder!))
      for (const b of p.bindings) {
        if (!['Bane', 'Boon'].includes(lookup(b.id).category)) continue
        const c = conditionFromTag(concrete(b), 'caster')
        const all: Condition[] = []
        apply(all, { ...c.condition, magnitude: 3 }, c.cumulative)
      }
    }
  }
})
test('SRD Tag Variables · X/Z and symbolic N preserve references, reject missing or wrong domains', () => {
  const b = { id: 'trigger.on-x', x: { id: 'restriction.use-n-x', x: 'Boost' } }
  validateBinding(b)
  assert.equal(labelOf(b), 'On Use N Boost')
  assert.throws(() => validateBinding(b.x), /Invalid N/)
  for (const bad of [
    { id: 'bane.recurring-x', x: 'Boost' },
    { id: 'boon.boost-x-function', x: 'Expertise' },
    { id: 'boon.boost-x-universal-or-category', x: 'Broad' },
    { id: 'trigger.on-x', x: { id: 'range.any' } },
    { id: 'restriction.x-activation', x: { id: 'restriction.exhausting-n' } },
    { id: 'boon.z-boon', z: 'Blind' },
    { id: 'independent.x-summon', x: 'Cooldown 1' },
    { id: 'flaw-bane.hinder-x', x: 'Missing' },
  ])
    assert.throws(() => validateBinding(bad))
  const [a, z] = generateLoadout(7, [
    { name: 'Glow', required: ['function.action', 'range.self', { id: 'boon.z-boon', z: 'Spark' }] },
    {
      name: 'Shine',
      required: ['function.action', 'damage.fire', { id: 'restriction.use-n-x', n: 2, x: 'Spark' }],
    },
  ])
  assert.throws(() =>
    generateLoadout(7, [
      { required: ['function.action', 'damage.fire', { id: 'restriction.use-n-x', n: 2, x: 'Boost' }] },
    ])
  )
  assert.throws(
    () =>
      generateSkill(7, {
        required: [
          'function.action',
          { id: 'boon.delayed-n-x', n: 2, x: { id: 'boon.boost-initiative' } },
        ],
      }),
    /nested context/
  )
  assert.ok(a.labels.includes('Spark Boon') && z.labels.includes('Use 2 Spark'))
})
test('Crawl PC generation · six separate purchases, no personal Flaws and a funded Independent', () => {
  let count = 0
  for (let i = 0; i < 1000; i++) {
    const b = generateBuild(i)
    assert.equal(b.skills.length, 6)
    assert.ok(b.skills.every((s) => s.points === 100 && s.purpose === 'Skill'))
    assert.equal(
      b.universal.reduce((v, u) => v + u.points, 0),
      100
    )
    checkDefaultStarter(b)
    assert.ok(b.skills[0].labels.includes('Attack'))
    assert.ok(b.skills.some((p) => p.labels.includes('Recover') || p.labels.includes('Defend')))
    for (const a of b.independent) {
      count++
      assert.equal(
        a.flaws.reduce((n, p) => n + p.points, 0),
        100
      )
      assert.equal(a.skills[0].points, 100)
    }
  }
  assert.ok(count > 0 && count < 100)
  assert.deepEqual(generateBuild(123), generateBuild(123))
})
test('Bellwater · generated Flaw variety and split budgets', () => {
  const all = new Set<string>()
  for (const seed of [3, 30, 60, 82, 125, 129, 133, 44576]) {
    const b = generate(seed, 0)
    assert.deepEqual(generate(seed, 0), b)
    for (const a of Object.values(b.allies)) {
      assert.equal(
        a.flaws!.reduce((v, f) => v + f.points, 0),
        100
      )
      for (const f of a.flaws!) all.add(f.bane.id)
    }
  }
  assert.equal(all.size, 6)
})

test('Boon costs · nested Activation and Summon require real sources, including wrapped Z Boons', () => {
  const source = {
    name: 'Glimmer',
    required: [
      'function.action',
      'range.self',
      { id: 'boon.delayed-n-x', n: 1, x: { id: 'boon.z-boon', z: 'Glow' } },
    ],
  }
  for (const [fn, mod, id] of [
    ['function.passive', 'unique.activated', 'restriction.x-activation'],
    ['function.independent', 'independent.summon', 'independent.x-summon'],
  ]) {
    const required = [fn, mod, ...(fn === 'function.passive' ? ['boon.hidden'] : [])]
    const cost = (x: string) => ({
      id,
      x: { id: 'restriction.use-n-x', x: { id: 'boon.z-boon', z: x }, n: 1 },
    })
    const request = (x: string) => ({ name: 'Echo', points: 200, required: [...required, cost(x)] })
    assert.throws(
      () => generateLoadout(1, [request('Glow')], { customBoons: ['Glow'] }),
      /Missing Boon source/
    )
    assert.throws(() => generateLoadout(1, [source, request('Mist')]), /Missing Boon source/)
    assert.equal(generateLoadout(1, [source, request('Glow')]).length, 2)
  }
})

test('Compel X is narrative even when delayed. Text cannot create another condition or change AP.', () => {
  const expected = conditionFromTag({ id: 'bane.compel' }, 'owner').condition
  assert.equal(expected.x, 'Spend 1 AP')
  for (const x of ['Count Stars', 'Open the door', 'Kneel', 'Spend 1 AP']) {
    const tag = { id: 'bane.compel-x', x }
    validateBinding(tag)
    assert.equal(labelOf(tag), 'Compel ' + x)
    assert.equal(concrete({ id: 'effect.remove-specific', x: tag }).x, 'Compel Spend 1 AP')
    const delayed = { id: 'bane.delayed-n-x', n: 1, x: tag }
    assert.deepEqual(conditionFromTag(delayed, 'owner'), {
      condition: expected,
      delay: 1,
      cumulative: false,
    })
  }
  for (const x of ['', '  ', 'Bow\n[Move]', 'Spend 2 AP', 'Bow '.repeat(10)])
    assert.throws(() => validateBinding({ id: 'bane.compel-x', x }))
  assert.throws(
    () => generateSkill(7, { required: [{ id: 'bane.cumulative-x', x: { id: 'bane.compel' } }] }),
    /Reference only/
  )
})

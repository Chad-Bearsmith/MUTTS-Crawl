import test from 'node:test'
import assert from 'node:assert/strict'
import { fight, fromCombat, session, stepSession as step } from '../src/rules/session.ts'
import { generateBuild } from '../src/rules/build.ts'
import { setup } from '../src/rules/combat.ts'
import { simulate } from '../src/rules/simulation.ts'
import { active } from '../src/rules/conditions.ts'
import { generateSkill } from '../src/rules/construction.ts'

test('Skill Advancement · only mark a Skill once, pay before rolling, then upgrade at most once', () => {
  let s = fromCombat(simulate(setup(0)).combat, 1)
  const attack = { name: 'Starfall' },
    passive = { name: 'Halo' }
  assert.deepEqual(s.marks, [attack])
  assert.throws(() => step(s, { type: 'endSession', train: [passive, attack] }), /Already marked/)
  assert.equal(s.wealth, 100)
  s = step(s, { type: 'endSession', train: [passive] })
  assert.equal(s.wealth, 90)
  assert.throws(() => step(s, { type: 'improve', skill: { name: 'Health' } }))
  s = step(s, { type: 'improve', skill: attack })
  assert.equal(s.pending?.die, 63)
  assert.equal(s.pending?.gain, 4)
  assert.throws(() => step(s, { type: 'upgrade', remove: 0 }))
  assert.throws(() => step(s, { type: 'improve', skill: attack }))
  const index = s.build.skills[0].bindings.findIndex((b) => b.id.startsWith('damage.'))
  const add = {
    id: s.build.skills[0].bindings[index].id === 'damage.fire' ? 'damage.cold' : 'damage.fire',
  }
  s = step(s, { type: 'upgrade', remove: index, add })
  assert.equal(s.build.skills[0].points, 104)
  assert.equal(s.build.skills[0].total, 54)
  assert.ok(s.build.skills[0].bindings.some((b) => b.id === add.id))
  assert.throws(() => step(s, { type: 'improve', skill: attack }))
  s = step(s, { type: 'improve', skill: passive })
  s = step(s, { type: 'upgrade' })
  assert.equal(s.phase, 'play')
  assert.equal(s.marks.length, 0)
  const halo = s.build.skills.find((p) => p.name === 'Halo')!
  assert.equal(halo.magnitude! * 5 + halo.remainder! + halo.cost, halo.points)
  assert.equal(s.field[0].conditions.find((t) => t.origin === 'Halo')?.static, halo.magnitude)
})
test('Independent Improvement uses the purchased Skill, marks the body on Health and never grants more Flaw BP', () => {
  const c = simulate(setup(14)).combat
  c.state.field[1].marks.push('Health')
  let s = fromCombat(c, 2)
  assert.deepEqual(s.marks, [{ name: 'Tin Chorus', independent: 'Bell Wisp' }, { name: 'Bell Wisp' }])
  const flaws = structuredClone(s.build.independent[0].flaws)
  s = step(s, { type: 'endSession', train: [] })
  for (const skill of s.marks) {
    s = step(s, { type: 'improve', skill })
    s = step(s, { type: 'upgrade' })
  }
  assert.deepEqual(s.build.independent[0].flaws, flaws)
  assert.ok(s.build.independent[0].skills[0].points > 100)
  assert.ok(s.field[1].body!.points > 100)
  assert.equal(s.field[1].threshold, s.field[1].body!.total! * 3)
})
test('Crawl Defeat · surviving preserves the offered Flaw and Damage until separate recovery', () => {
  const c = simulate(setup(1, 'Basic Elite')).combat
  const s = fromCombat(c, 17)
  assert.equal(s.build.skills.filter((p) => p.fn === 'Flaw').length, 1)
  assert.equal(s.field[0].catalog.filter((i) => i.purchase.fn === 'Flaw').length, 1)
  assert.ok(s.field[0].defeated)
  const recovered = step(s, { type: 'townRest' })
  assert.equal(recovered.field[0].defeated, false)
  assert.equal(recovered.field[0].damage, 0)
})

test('Scene transitions · replay into another encounter retains Damage, marks and Wealth', () => {
  const s = session(generateBuild(0), 43, 78)
  const spec = setup(0)
  const { commands, combat } = simulate(spec)
  assert.equal(fight(s, spec, commands.slice(0, 8)).session, undefined)
  const next = fight(s, spec, commands).session!
  assert.ok(next.field[0].damage > 0)
  assert.equal(next.field[0].damage, combat.state.field[0].damage)
  assert.equal(next.wealth, 78)
  assert.deepEqual(next.marks, [{ name: 'Starfall' }])
  const future = fight(next, setup(777), [])
  assert.equal(future.combat.state.field[0].damage, next.field[0].damage)
  assert.equal(future.combat.state.field[0].ap, 0)
  assert.equal(future.combat.stage, 'deploy')
  assert.equal(next.build.seed, 0)
})

test('Independent Rewards · no separate Wealth cost or later top-up for Flaw-funded purchases', () => {
  const start = session(generateBuild(0), 9)
  const body = generateSkill(5, {
    name: 'Fennel',
    purpose: 'Reward',
    points: 100,
    required: ['function.independent', 'independent.summon'],
  })
  const spark = generateSkill(4, {
    name: 'Spark',
    points: 100,
    independent: true,
    required: ['function.action', 'effect.attack', 'damage.fire', 'range.any'],
  })
  const flaw = generateSkill(1, {
    name: 'Dim',
    points: 100,
    independent: true,
    purpose: 'Flaw',
    required: ['bane.blind'],
  })
  const grant = {
    type: 'awardSkill' as const,
    skill: body,
    independent: { skills: [spark], flaws: [flaw] },
  }
  assert.throws(
    () => step(start, { ...grant, independent: { skills: [spark], flaws: [] } }),
    /Flaw Points/
  )
  assert.throws(
    () =>
      step(start, {
        ...grant,
        independent: { skills: [spark, { ...spark, name: 'Other' }], flaws: [{ ...flaw, points: 200 }] },
      }),
    /Flaw Points/
  )
  assert.throws(
    () => step(start, { ...grant, independent: { skills: [body], flaws: [flaw] } }),
    /Independent/
  )
  const s = step(start, grant)
  assert.equal(s.wealth, start.wealth)
  assert.equal(s.field.length, 2)
  assert.deepEqual(s.build.independent, [{ ownerSkill: body.name, ...grant.independent }])
  assert.ok(s.field[1].conditions.some((c) => c.origin === flaw.name))
  assert.ok(!s.field[0].catalog.some((i) => i.purchase.name === 'Spark'))
  assert.ok(fight(s, setup(4), []).combat.state.field.some((u) => u.body?.name === body.name))
})

test('Designer town rest · no Intervals, missed-rest Fatigue, Downtime commands or recovery rolls', () => {
  let s = session(generateBuild(14), 43, 72)
  for (let i = 0; i < 30; i++) s = step(s, { type: 'activeScene' })
  assert.ok(!('intervals' in s) && !('activities' in s) && !('lessons' in s))
  for (const type of [
    'idle',
    'rest',
    'study',
    'learn',
    'beginExtended',
    'extendedTraining',
    'pursue',
    'objective',
    'endeavor',
    'reducedLearning',
  ]) {
    assert.throws(() => step(s, { type } as never), /Unavailable/)
  }
  for (const u of s.field) {
    assert.ok(!active(u.conditions).some((c) => c.label === 'Fatigue'))
    u.damage = u.threshold
    u.defeated = true
    u.conditions.push({ kind: 'Bane', label: 'Fatigue', magnitude: 4, static: 4 })
  }
  const next = step(s, { type: 'townRest' })
  for (const u of next.field) {
    assert.equal(u.damage, 0)
    assert.ok(!u.defeated)
    assert.ok(!active(u.conditions).some((c) => c.label === 'Fatigue'))
  }
  assert.equal(next.rng, s.rng)
  assert.equal(next.wealth, 72)
  assert.deepEqual(next.build, s.build)
  assert.deepEqual(next.marks, s.marks)
  assert.ok(fight(next, setup(0), []).combat)
})

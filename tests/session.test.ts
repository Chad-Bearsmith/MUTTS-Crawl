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
test('Extended Training spends activities and Wealth each time. Learning charges only on completion', () => {
  let s = session(generateBuild(0), 1, 120)
  s = step(s, { type: 'beginExtended', intervals: 4 })
  const skill = { name: 'Starfall' }
  for (let i = 0; i < 2; i++) {
    s = step(s, { type: 'extendedTraining', skill })
    assert.throws(() => step(s, { type: 'extendedTraining', skill }))
    s = step(s, { type: 'upgrade' })
  }
  assert.equal(s.intervals, 1)
  assert.equal(s.activities, 1)
  assert.equal(s.wealth, 100)
  const p = generateSkill(0, {
    points: 100,
    name: 'Hearth',
    required: ['function.action', 'effect.recover', 'range.self'],
  })
  assert.throws(() => step(s, { type: 'learn', skill: { ...p, points: 125 } }), /highest/)
  s = step(s, { type: 'learn', skill: p })
  for (let n = 0; n < 19; n++) s = step(s, { type: 'study', name: p.name })
  assert.equal(s.wealth, 100)
  assert.equal(s.build.skills.length, 6)
  assert.throws(() => step({ ...s, wealth: 99 }, { type: 'study', name: p.name }), /Wealth/)
  s = step(s, { type: 'study', name: p.name })
  assert.equal(s.wealth, 0)
  assert.equal(s.build.skills.length, 7)
  assert.equal(s.lessons.length, 0)
  assert.ok(s.field[0].catalog.some((i) => i.purchase.name === p.name))
})
test('Scenes & Downtime R29 · missed Rest applies cumulative Static Fatigue, Reset skips it, Rest clears every participant', () => {
  for (const seed of [14, 172]) {
    let s = session(generateBuild(seed), 17)
    for (let i = 0; i < 6; i++) s = step(s, { type: 'idle' })
    const fatigue = () =>
      s.field.map((u) => active(u.conditions).find((t) => t.label === 'Fatigue')?.magnitude ?? 0)
    assert.deepEqual(fatigue(), [20, seed === 14 ? 20 : 0])
    const rng = s.rng
    s = step(s, { type: 'rest', difficulty: 0 })
    assert.equal(s.rng, rng)
    assert.deepEqual(fatigue(), [0, 0])
    for (const u of s.field) {
      u.damage = u.threshold
      u.defeated = true
    }
    s = step(s, { type: 'rest', difficulty: 500 })
    assert.ok(s.field.every((u) => !u.defeated && u.damage === 0))
    assert.notEqual(s.rng, rng)
  }
})
test('Crawl Defeat · surviving preserves the offered Flaw and Damage until separate recovery', () => {
  const c = simulate(setup(1, 'Basic Elite')).combat
  const s = fromCombat(c, 17)
  assert.equal(s.build.skills.filter((p) => p.fn === 'Flaw').length, 1)
  assert.equal(s.field[0].catalog.filter((i) => i.purchase.fn === 'Flaw').length, 1)
  assert.ok(s.field[0].defeated)
  const recovered = step(s, { type: 'rest', difficulty: 500 })
  assert.equal(recovered.field[0].defeated, false)
  assert.equal(recovered.field[0].damage, 0)
})

test('Objectives & Obstacles · requirements, one activity per attempt, scoped Critical consequence and no Improvement', () => {
  let s = session(generateBuild(0), 43)
  s = step(s, { type: 'objective', name: 'Rebuild', required: 10 })
  const pursue = { type: 'pursue' as const, name: 'Rebuild', difficulty: 0, requirementsMet: true }
  assert.throws(() => step(s, { ...pursue, requirementsMet: false }))
  s = step(s, pursue)
  assert.equal(s.trial?.roll.used, 100)
  assert.equal(s.trial?.roll.total, 25)
  assert.equal(s.activities, 1)
  assert.throws(() => step(s, pursue), /consequence/)
  const narrated = step(s, { type: 'complication', narrative: 'The bell cracks' })
  assert.equal(narrated.trial?.complication, 'The bell cracks')
  assert.equal(step(narrated, pursue).trial?.roll.used, 28)
  s = step(s, { type: 'complication' })
  s = step(s, pursue)
  assert.equal(s.trial?.roll.used, 82)
  assert.equal(s.objectives[0].disadvantage, false)
  s = step(s, { ...pursue, difficulty: 40 })
  assert.equal(s.objectives[0].progress, 12)
  assert.equal(s.intervals, 1)
  assert.throws(() => step(s, pursue))
  assert.deepEqual(s.marks, [])
})
test('Wealth & Rewards · an Endeavor spends 10 Extended Downtime Activities, Critical Success doubles gain', () => {
  let s = session(generateBuild(0), 29)
  const work = { type: 'endeavor' as const, difficulty: 5 }
  assert.throws(() => step(s, work))
  s = step(s, { type: 'beginExtended', intervals: 4 })
  s = step(s, work)
  assert.equal(s.extended?.remaining, 2)
  assert.equal(s.wealth, 116)
  assert.equal(s.intervals, 3)
  assert.deepEqual(s.marks, [])
  assert.throws(() => step(s, work))
})
test('Reduced Learning can finish the lesson now and charges only its adjusted cost', () => {
  let s = session(generateBuild(0), 7)
  const skill = generateSkill(7, {
    name: 'River',
    points: 100,
    required: ['function.action', 'effect.recover', 'range.any'],
  })
  s = step(s, { type: 'learn', skill })
  s = step(s, { type: 'reducedLearning', name: skill.name, timeReduction: 20, costReduction: 50 })
  assert.equal(s.wealth, 50)
  assert.equal(s.activities, 0)
  assert.equal(s.build.skills.at(-1)?.name, 'River')
})
test('Scene transitions · replay into another encounter retains Damage, marks, Wealth and lesson progress', () => {
  let s = session(generateBuild(0), 43, 78)
  const skill = generateSkill(7, {
    name: 'River',
    points: 100,
    required: ['function.action', 'effect.recover', 'range.any'],
  })
  s = step(step(s, { type: 'learn', skill }), { type: 'study', name: 'River' })
  const spec = setup(0)
  const { commands, combat } = simulate(spec)
  assert.equal(fight(s, spec, commands.slice(0, 8)).session, undefined)
  const next = fight(s, spec, commands).session!
  assert.ok(next.field[0].damage > 0)
  assert.equal(next.field[0].damage, combat.state.field[0].damage)
  assert.equal(next.wealth, 78)
  assert.equal(next.lessons[0].spent, 1)
  assert.deepEqual(next.marks, [{ name: 'Starfall' }])
  const future = fight(next, setup(777), [])
  assert.equal(future.combat.state.field[0].damage, next.field[0].damage)
  assert.equal(future.combat.state.field[0].ap, 0)
  assert.equal(future.combat.stage, 'deploy')
  assert.equal(next.build.seed, 0)
})

test('Learning and Independent Skills · no separate Wealth cost or later top-up for Flaw-funded purchases', () => {
  const start = session(generateBuild(0), 9)
  const body = generateSkill(5, {
    name: 'Fennel',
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
  const learn = { type: 'learn' as const, skill: body, independent: { skills: [spark], flaws: [flaw] } }
  assert.throws(
    () => step(start, { ...learn, independent: { skills: [spark], flaws: [] } }),
    /Flaw Points/
  )
  assert.throws(
    () =>
      step(start, {
        ...learn,
        independent: { skills: [spark, { ...spark, name: 'Other' }], flaws: [{ ...flaw, points: 200 }] },
      }),
    /Flaw Points/
  )
  assert.throws(
    () => step(start, { ...learn, independent: { skills: [body], flaws: [flaw] } }),
    /Independent/
  )
  let s = step(start, learn)
  assert.equal(s.lessons[0].wealth, 100)
  assert.equal(s.field.length, 1)
  for (let i = 0; i < 20; i++) {
    if (s.activities === 2) s = step(s, { type: 'rest', difficulty: 0 })
    s = step(s, { type: 'study', name: body.name })
  }
  assert.equal(s.wealth, 0)
  assert.equal(s.field.length, 2)
  assert.deepEqual(s.build.independent, [{ ownerSkill: body.name, ...learn.independent }])
  assert.ok(s.field[1].conditions.some((c) => c.origin === flaw.name))
  assert.ok(!s.field[0].catalog.some((i) => i.purchase.name === 'Spark'))
  assert.ok(fight(s, setup(4), []).combat.state.field.some((u) => u.body?.name === body.name))
})

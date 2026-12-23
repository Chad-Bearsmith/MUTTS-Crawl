import { exampleBuild, exampleSetup } from './workshop.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fight, fromCombat, party, stepParty as step } from '../src/rules/party.ts'
import { generateBuild } from '../src/rules/build.ts'
import { setup } from '../src/rules/combat.ts'
import { simulate } from '../src/rules/simulation.ts'
import { active } from '../src/rules/conditions.ts'
import { generateSkill } from '../src/rules/construction.ts'

test('Skill Advancement · only mark a Skill once, pay before rolling, then upgrade at most once', () => {
  let s = fromCombat(simulate({ ...exampleSetup(0), seed: 19 }).combat, 1)
  const attack = { name: 'Starfall' },
    passive = { name: 'Halo' }
  assert.deepEqual(s.marks, [attack])
  assert.throws(() => step(s, { type: 'training', train: [passive, attack] }), /Already marked/)
  assert.equal(s.wealth, 100)
  s = step(s, { type: 'training', train: [passive] })
  assert.equal(s.wealth, 90)
  assert.throws(() => step(s, { type: 'improve', skill: { name: 'Health' } }))
  s = step(s, { type: 'improve', skill: attack })
  assert.equal(s.pending?.die, 63)
  assert.equal(s.pending?.gain, 4)
  assert.throws(() => step(s, { type: 'upgrade', remove: 0 }))
  assert.throws(() => step(s, { type: 'improve', skill: attack }))
  assert.equal(s.pending!.choices.length, 3)
  assert.throws(() => step(s, { type: 'upgrade', add: 3 }), /offered/)
  assert.throws(() => step(s, { type: 'upgrade', add: { id: 'damage.fire' } } as never), /offered/)
  const add = s.pending!.choices[0]
  s = step(s, { type: 'upgrade', add: 0 })
  assert.equal(s.build.skills[0].points, 104)
  assert.equal(s.build.skills[0].total, 104 - s.build.skills[0].cost)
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
  const c = simulate({ ...exampleSetup(14), seed: 25 }).combat
  c.state.field[1].marks.push('Health')
  let s = fromCombat(c, 2)
  assert.deepEqual(s.marks, [{ name: 'Tin Chorus', independent: 'Bell Wisp' }, { name: 'Bell Wisp' }])
  const flaws = structuredClone(s.build.independent[0].flaws)
  s = step(s, { type: 'training', train: [] })
  for (const skill of s.marks) {
    s = step(s, { type: 'improve', skill })
    s = step(s, { type: 'upgrade' })
  }
  assert.deepEqual(s.build.independent[0].flaws, flaws)
  assert.ok(s.build.independent[0].skills[0].points > 100)
  assert.ok(s.field[1].body!.points > 100)
  assert.equal(s.field[1].threshold, s.field[1].body!.total! * 5)
})
test('Crawl Defeat · surviving preserves the offered Flaw and Damage until separate recovery', () => {
  const c = simulate(exampleSetup(1, 'Basic Elite')).combat
  const s = fromCombat(c, 17)
  assert.equal(s.build.skills.filter((p) => p.fn === 'Flaw').length, 1)
  assert.equal(s.field[0].catalog.filter((i) => i.purchase.fn === 'Flaw').length, 1)
  assert.ok(s.field[0].defeated)
  const recovered = step(s, { type: 'townRest' })
  assert.equal(recovered.field[0].defeated, false)
  assert.equal(recovered.field[0].damage, 0)
})

test('Scene transitions · replay into another encounter retains Damage, marks and Wealth', () => {
  const s = party(exampleBuild(0), 43, 78)
  const spec = { ...exampleSetup(0), seed: 19 }
  const { commands, combat } = simulate(spec)
  assert.equal(fight(s, spec, commands.slice(0, 8)).party, undefined)
  const next = fight(s, spec, commands).party!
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
  const start = party(exampleBuild(0), 9)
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

test('Town Rest · no Intervals, missed-rest Fatigue, tabletop activities or recovery rolls', () => {
  let s = party(exampleBuild(14), 43, 72)
  for (let i = 0; i < 30; i++) s = step(s, { type: 'activeScene' })
  assert.ok(!('intervals' in s) && !('activities' in s) && !('lessons' in s))
  for (const type of [
    'endSession',
    'obstacle',
    'beginObjective',
    'sceneCritical',
    'completeObjective',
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
  assert.ok(fight(next, exampleSetup(0), []).combat)
})

test('Skill Upgrade · preserve the only source of a purchased [Use N X] without rerolling Improvement', () => {
  const skill = { name: 'Glowseed' }
  const paid = step(party(exampleBuild(5), 41), { type: 'training', train: [skill] })
  const choice = step(paid, { type: 'improve', skill })
  const remove = choice.build.skills
    .find((p) => p.name === skill.name)!
    .bindings.findIndex((b) => b.z === 'Star Salt')
  const change = { type: 'upgrade' as const, remove }
  assert.throws(() => step(choice, change), /Invalid Skill structure|Missing dependency/)
  const same = step(choice, { type: 'upgrade' })
  assert.equal(same.rng, choice.rng)
  assert.equal(same.wealth, paid.wealth)
  assert.equal(same.phase, 'play')
})

test('Dungeon clear · all three offers are legal, repeatable and optional, never reroll on inspection', () => {
  for (let seed = 0; seed < 24; seed++) {
    const initial = party(generateBuild(seed), seed)
    const train = initial.build.skills.map((p) => ({ name: p.name }))
    assert.throws(() => step(initial, { type: 'improve', skill: train[0] }))
    const rest = step(initial, { type: 'training', train })
    assert.equal(rest.wealth, 40)
    assert.throws(() => fight(rest, setup(2), []))
    for (const skill of train) {
      const input = { type: 'improve' as const, skill }
      const rolled = step(rest, input)
      const offered = rolled.pending!.choices
      const ids = new Set(offered.map((b) => b.id))
      const source = initial.build.skills.find((p) => p.name === skill.name)!
      // Anchored cannot also be Detached. Only these two Crawl Tags remain.
      if (source.fn === 'Independent' && source.labels.includes('Anchored'))
        assert.deepEqual(ids, new Set(['independent.reset', 'independent.summon']))
      else assert.equal(ids.size, 3)
      assert.equal(offered.length, ids.size)
      assert.deepEqual(step(rest, input).pending, rolled.pending)
      assert.throws(() => step(rolled, { type: 'townRest' }))
      for (const add of [...offered.keys(), undefined]) {
        const result = step(rolled, { type: 'upgrade', add })
        const next = result.build.skills.find((p) => p.name === skill.name)!
        assert.equal(result.rng, rolled.rng)
        assert.equal(next.points, 100 + rolled.pending!.gain)
        assert.equal(
          next.bindings.length,
          initial.build.skills.find((p) => p.name === skill.name)!.bindings.length +
            Number(add !== undefined)
        )
      }
    }
  }
})
test('Dungeon clear · Training Universal Skills grants BP without inventing eligible Tags', () => {
  const skill = { name: 'Health' }
  const initial = party(exampleBuild(0), 15)
  const rest = step(initial, { type: 'training', train: [skill] })
  assert.equal(rest.wealth, 90)
  const rolled = step(rest, { type: 'improve', skill })
  assert.deepEqual(rolled.pending?.choices, [])
  assert.throws(() => step(rolled, { type: 'upgrade', add: 0 }), /offered/)
  const done = step(rolled, { type: 'upgrade' })
  assert.equal(done.field[0].threshold, initial.field[0].threshold + 5 * rolled.pending!.gain)
  assert.equal(done.phase, 'play')
})

test('Town rest · a consumed Reward cannot leave an unresolvable mark', () => {
  const skill = generateSkill(4, {
    purpose: 'Reward',
    name: 'Pearl',
    required: ['function.action', 'effect.recover', 'range.self', { id: 'reward.uses', n: 2 }],
  })
  const s = step(party(exampleBuild(0), 22), { type: 'awardSkill', skill })
  s.marks = [{ name: 'Pearl' }, { name: 'Starfall' }]
  s.field[0].catalog.find((i) => i.purchase.name === 'Pearl')!.uses.permanent = 2
  const next = step(s, { type: 'townRest' })
  assert.deepEqual(next.marks, [{ name: 'Starfall' }])
  assert.ok(!next.build.skills.some((p) => p.name === 'Pearl'))
  assert.equal(
    step(
      step(step(next, { type: 'training', train: [] }), {
        type: 'improve',
        skill: { name: 'Starfall' },
      }),
      { type: 'upgrade' }
    ).phase,
    'play'
  )
})

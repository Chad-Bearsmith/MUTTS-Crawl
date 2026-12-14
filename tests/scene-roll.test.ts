import test from 'node:test'
import assert from 'node:assert/strict'
import { sceneRoll } from '../src/rules/sceneRoll.ts'
import { session, stepSession } from '../src/rules/session.ts'
import { generateBuild } from '../src/rules/build.ts'
import { unit } from '../src/rules/runtime.ts'
const member = (id: string) =>
  unit({ id, allied: true, zone: 0, conditions: [], damage: 0, threshold: 200, defeated: false }, 0, [])
test('Group and Assisting Skill Rolls · one die, modifiers for each member, choose the lowest for a group', () => {
  const field = ['Bell', 'Ash', 'Leaf'].map(member)
  field[1].conditions.push({ kind: 'Bane', label: 'Hinder', magnitude: 6 })
  field[2].conditions.push({ kind: 'Boon', label: 'Boost', magnitude: 2 })
  const group = { kind: 'group' as const, members: field.map((t) => t.id), lead: 'Ash', difficulty: 10 }
  assert.throws(() => sceneRoll(field, 113, { ...group, lead: 'Leaf' }), /lowest/)
  const g = sceneRoll(field, 113, group)
  assert.equal(g.rolls.length, 1)
  assert.equal(g.rolls[0].roll.total, 19 + 11 + 10)
  const a = sceneRoll(field, 113, { ...group, kind: 'assist', lead: 'Leaf' })
  assert.equal(a.rolls[0].roll.total, 27 + 9 + 10)
  field[2].owner = 'Ash'
  assert.throws(() => sceneRoll(field, 113, group), /participant/)
})

test('Opposed Rolls · compare signed degrees then totals, retain exact ties and pause before deciding Critical Success', () => {
  const field = ['Red', 'Blue'].map(member)
  const spec = { kind: 'opposed' as const, members: ['Red', 'Blue'], difficulty: { Red: 0, Blue: 0 } }
  assert.deepEqual(sceneRoll(field, 113, spec).winners, ['Red', 'Blue'])
  const question = sceneRoll(field, 65, spec)
  assert.equal(question.field, undefined)
  assert.deepEqual(question.pending, ['Red'])
  const doubled = sceneRoll(field, 65, spec, { Red: 'double' })
  assert.equal(doubled.rolls[0].roll.degrees, 28)
  assert.deepEqual(doubled.winners, ['Red'])
  const flair = sceneRoll(field, 65, spec, { Red: 'flair' })
  assert.equal(flair.rng, doubled.rng)
  assert.equal(flair.field![0].mode, 1)
  assert.equal(field[0].mode, 0)
  assert.equal(sceneRoll(field, 67, spec).field![0].mode, -1)
  field[0].ap = 2
  assert.equal(sceneRoll(field, 67, spec).field![0].ap, 1)
})
test('Active Scene · an Obstacle Critical locks the outcome until a choice, never awards an Untrained mark', () => {
  function start(seed: number) {
    const s = stepSession(session(generateBuild(0), seed), {
      type: 'beginObjective',
      name: 'Ford',
      obstacles: [{ name: 'Bridge', difficulty: 0, success: 'Cross', failure: 'Fall' }],
    })
    return stepSession(s, { type: 'obstacle', actor: 'player', name: 'Ford', obstacle: 'Bridge' })
  }
  const first = start(65)
  assert.throws(() => stepSession(first, { type: 'townRest' }), /Critical/)
  const next = stepSession(first, { type: 'sceneCritical', effect: 'double' })
  assert.equal(next.trial!.roll.degrees, 28)
  assert.equal(next.rng, first.rng)
  assert.deepEqual(next.marks, [])
  assert.equal(start(67).field[0].mode, -1)
})

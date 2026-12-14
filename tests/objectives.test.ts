import test from 'node:test'
import assert from 'node:assert/strict'
import { combat, setup, stepCombat, replayCombat, type Input, type Setup } from '../src/rules/combat.ts'
import { decide } from '../src/rules/simulation.ts'
import { fight, session, stepSession } from '../src/rules/session.ts'
import { assess } from '../src/rules/objectives.ts'
function begin(spec: Setup) {
  let c = combat(spec)
  const commands: Input[] = []
  for (let i = 0; i < 7; i++) {
    const next = decide(c)
    commands.push(next)
    c = stepCombat(c, next)
  }
  return { c, commands }
}
test('SRD Combat Objectives · spend AP at the controls, preserve the scene and replay without defeating the Enemy', () => {
  const spec: Setup = {
    ...setup(14),
    surprise: ['player'],
    objectives: [{ kind: 'task', name: 'Gate', allied: true, zone: 2, points: 2, endsCombat: true }],
  }
  const { c, commands } = begin(spec)
  const [u, child, foe] = c.state.field
  const task: Input = { type: 'task', id: child.id, name: 'Gate' }
  const command: Input = { ...task, id: u.id }
  assert.throws(() => stepCombat(c, { ...task, payer: foe.id }), /payer/)
  assert.throws(() => stepCombat(c, { ...task, name: 'Elsewhere' }), /Objective/)
  const d = stepCombat(c, task)
  assert.equal(d.objectives[0].progress, 1)
  assert.equal(d.state.field[1].ap, 0)
  assert.throws(() => stepCombat(d, task), /payer/)
  const done = stepCombat(d, command)
  assert.equal(done.stage, 'objective')
  assert.equal(done.objectives[0].status, 'completed')
  assert.equal(done.state.field[0].ap, u.ap - 1)
  assert.ok(!done.state.field[2].defeated)
  const full = [...commands, task, command]
  assert.deepEqual(replayCombat(spec, full), done)
  assert.ok(fight(session(spec.player, 0), spec, full).session)
})
test('SRD Combat Objectives · area protection, occupied zones and Environmental effects use the state on the field', () => {
  const spec: Setup = {
    ...setup(14),
    surprise: ['player'],
    environments: {
      mist: {
        zones: [1],
        interactable: true,
        effects: [{ kind: 'Bane', label: 'Blind', magnitude: 3 }],
      },
    },
    objectives: [
      { kind: 'protect', name: 'Hold', allied: true, zone: 1, throughRound: 1 },
      {
        kind: 'occupy',
        name: 'Gather',
        allied: true,
        zone: 2,
        entities: ['player', 'player/Bell Wisp'],
      },
      { kind: 'clear', name: 'Dispel', allied: true, environment: 'mist' },
      { kind: 'protect', name: 'Guard', allied: true, zone: 3, throughRound: 1 },
    ],
  }
  const { c } = begin(spec)
  assert.deepEqual(
    c.objectives.map((o) => o.status),
    ['failed', 'completed', 'open', 'completed']
  )
  c.state.environments.mist.effects = []
  assess(c.objectives, c.state)
  assert.equal(c.objectives[2].status, 'completed')
})
test('Objectives & Obstacles, Untrained Skill Rolls · an attempt changes circumstances, costs no Downtime and can be bypassed', () => {
  const initial = session(setup(14).player, 1)
  const obstacle = {
    name: 'Causeway',
    success: 'Cross before dawn',
    failure: 'Wake the guards',
    difficulty: 0,
  }
  const name = 'Reach the orchard'
  const open = stepSession(initial, { type: 'beginObjective', name, obstacles: [obstacle] })
  const attempt = { type: 'obstacle' as const, name, actor: 'player/Bell Wisp', obstacle: obstacle.name }
  const result = stepSession(open, attempt)
  assert.equal(result.trial?.roll.total, 25)
  assert.deepEqual(result.activeObjectives[0].outcomes, [
    result.trial!.roll.degrees >= 0 ? obstacle.success : obstacle.failure,
  ])
  assert.ok(!('activities' in result))
  assert.throws(() => stepSession(result, attempt), /Obstacle/)
  const alt = stepSession(open, { type: 'completeObjective', name, outcome: 'Take the ferry' })
  assert.equal(alt.rng, initial.rng)
  assert.ok(alt.activeObjectives[0].completed)
})

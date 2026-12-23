// SRD 41 Selections, Activated, Independent Skills, Delay and AP costs.
// Review 57 ruling — preselect every Boon permitted at deployment or Summon.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exampleSetup } from './workshop.ts'
import { combat, stepCombat } from '../src/rules/combat.ts'
import { decide } from '../src/rules/simulation.ts'
import { generateSkill } from '../src/rules/construction.ts'
import { decision, member, type Option } from '../src/encounters/decisions.ts'
import { configure, defaultSettings, type Setup } from '../src/encounters/configuration.ts'
import { picked } from '../src/encounters/removals.ts'
import { fields, groupCommands } from '../src/encounters/choices.ts'
import { play, replayPick, startContract } from '../src/encounters/run.ts'

function mist(paid = false) {
  return generateSkill(6, {
    name: paid ? 'Wick' : 'Aurora',
    points: 150,
    required: [
      'function.passive',
      'boon.hidden',
      'boon.boost',
      'unique.activated',
      ...(paid ? [{ id: 'restriction.x-activation', x: { id: 'restriction.draining-n', n: 5 } }] : []),
    ],
  })
}
function deploy() {
  const spec = { ...exampleSetup(0), surprise: ['player'] }
  spec.player.skills.push(mist(), mist(true))
  const c = combat(spec)
  assert.equal(c.state.time.active, 'player')
  const next = decision(c)
  return { ...startContract({ seed: 7, kind: 'Skirmish', choice: 1 }), combat: c, next }
}
test('57 · one entry per Zone, all legal starts on, paid starts off, exact replay including old indexes', () => {
  const run = deploy(),
    original = structuredClone(run.combat)
  const { options } = run.next
  assert.equal(options.length, 5)
  const old = decision(run.combat, false, true)
  const form = options[0].setup!
  const names = form.units[0].initial
  assert.deepEqual(names.Wick, [])
  assert.ok(names.Aurora.length >= 2)
  const selected = options[0].cmd
  assert.ok(selected.type === 'deploy')
  assert.deepEqual(selected.activated?.player.Aurora, names.Aurora)
  const index = 1
  for (let flags = 0; flags < 2 ** names.Aurora.length; flags++) {
    const pick = {
      index,
      settings: {
        positions: [],
        unchecked: names.Aurora.flatMap((_, i) => (flags & (1 << i) ? [i] : [])),
      },
    }
    const result = play(run, pick)
    const cmd = picked(options, pick).cmd
    const previous = old.options.findIndex((o) => JSON.stringify(o.cmd) === JSON.stringify(cmd))
    assert.ok(previous >= 0)
    assert.deepEqual(replayPick(run, previous).combat, result.combat)
    assert.deepEqual(replayPick(run, JSON.parse(JSON.stringify(result.picks.at(-1)))), result)
  }
  for (const unchecked of [[-1], [1, 0], [1, 1], [1.5], [names.Aurora.length]]) {
    assert.throws(() => picked(options, { index, settings: { positions: [], unchecked } }))
  }
  assert.throws(() => picked(options, { index, settings: { positions: [0], unchecked: [] } }))
  assert.deepEqual(run.combat, original)
})
test('57 · Independent placement and hidden Boons keep stable indexes without generating subsets', () => {
  const form: Setup = {
    units: [
      { id: 'player', initial: { Stones: Array.from({ length: 40 }, (_, i) => 'Boon ' + i) } },
      { id: 'Echo', zones: [1, 2, null], initial: { Fog: ['A', 'B'] } },
      { id: 'Pip', zones: [1], initial: { Aura: ['C', 'D'] } },
    ],
  }
  assert.deepEqual(defaultSettings(form), { positions: [0, 0], unchecked: [] })
  const result = configure({ type: 'deploy', zone: 1 }, form, {
    positions: [2, 0],
    unchecked: [0, 40, 43],
  })
  assert.ok(result.type === 'deploy')
  assert.equal(result.independents?.Echo, null)
  assert.equal(result.activated?.player.Stones.length, 39)
  assert.equal(result.activated?.Echo, undefined)
  assert.deepEqual(result.activated?.Pip.Aura, ['C'])
  assert.throws(() => configure(result, form, { positions: [3, 0], unchecked: [] }))
})
test('57 · summoning an Independent starts every permitted Boon and supports manual exclusions', () => {
  const spec = { ...exampleSetup(14), surprise: ['player'] }
  const at = spec.player.skills.findIndex((p) => p.fn === 'Independent')
  spec.player.skills[at] = generateSkill(4, {
    name: 'Bell Wisp',
    points: 200,
    required: ['function.independent', 'independent.summon', 'independent.detached'],
  })
  spec.player.independent[0].skills.push(mist(), mist(true))
  const id = 'player/Bell Wisp'
  let c = combat(spec)
  const first = decision(c).options[0]
  const form = first.setup!
  const positions = [form.units.find((u) => u.id === id)!.zones!.indexOf(null)]
  c = stepCombat(c, picked([first], { index: 0, settings: { positions, unchecked: [] } }).cmd)
  for (let i = 0; i < 10 && !(c.stage === 'turn' && decision(c).title === 'Your Turn'); i++)
    c = stepCombat(c, decision(c).auto ?? decide(c))
  const summons = decision(c).options.filter((o) => o.cmd.type === 'summon')
  assert.equal(summons.length, 5)
  assert.equal(groupCommands(summons).length, 1)
  for (const unchecked of [[], [0]]) {
    const cmd = picked(summons, { index: 0, settings: { positions: [], unchecked } }).cmd
    const u = member(stepCombat(c, cmd), id)
    assert.equal(u.removed, false)
    assert.equal(u.conditions.filter((t) => t.origin === 'Aurora' && t.off).length, unchecked.length)
    assert.equal(
      u.conditions.some((t) => t.origin === 'Wick' && !t.off),
      false
    )
  }
})
test('57 · paid activation offers an explicit AP split and charges one time for a subset', () => {
  const spec = { ...exampleSetup(14), surprise: ['player'] }
  spec.player.skills[spec.player.skills.findIndex((p) => p.fn === 'Independent')] = generateSkill(4, {
    name: 'Bell Wisp',
    points: 200,
    required: ['function.independent', { id: 'independent.autonomous-n', n: 1 }],
  })
  spec.player.independent[0].skills.push(
    generateSkill(6, {
      name: 'Aurora',
      independent: true,
      points: 150,
      required: [
        'function.passive',
        'boon.hidden',
        'boon.boost',
        'unique.activated',
        { id: 'restriction.x-activation', x: { id: 'restriction.exhausting-n', n: 2 } },
      ],
    })
  )
  let c = combat(spec)
  for (let i = 0; i < 7; i++)
    c = stepCombat(
      c,
      c.stage === 'deploy' && c.state.time.active === 'player' ? decision(c).options[0].cmd : decide(c)
    )
  const activations = decision(c).options.filter(
    (o) => o.cmd.type === 'activate' && o.cmd.boons.length > 1
  )
  assert.equal(activations.length, 2)
  for (const option of activations) {
    for (const boons of [[0], [0, 1]]) {
      const { cmd } = picked([option], { index: 0, boons })
      assert.ok(cmd.type === 'activate')
      const next = stepCombat(c, cmd)
      assert.equal(member(c, 'player').ap - member(next, 'player').ap, 2 - cmd.ownAP!)
      assert.equal(member(next, cmd.id).ap, 1 - cmd.ownAP!)
      assert.equal(
        member(next, cmd.id).conditions.filter((b) => b.origin === 'Aurora' && !b.off).length,
        boons.length
      )
    }
  }
  for (const boons of [[], [-1], [0, 0], [2], [1, 0]])
    assert.throws(() => picked(activations, { index: 0, boons }))
})
test('57 · dependent Equipment recipients and payers cannot be mixed, delayed targets require a legal set', () => {
  const run = deploy()
  const gear: Option[] = ['a', 'b'].map((id, i) => ({
    cmd: { type: 'transfer', from: 'player', name: 'Item ' + i, to: id, payer: id },
    label: 'Give',
  }))
  const d = fields(run, gear, { Equipment: ['Item 1'] })
  assert.deepEqual(
    d.shown.map((f) => f.label),
    ['Equipment']
  )
  assert.equal(d.option, gear[1])
  const delayed: Option[] = [
    ['player', 'a'],
    ['player', 'b'],
  ].map((targets) => ({ label: 'Release', cmd: { type: 'release', index: 0, choice: { targets } } }))
  assert.equal(fields(run, delayed, { Targets: ['player'] }).option, undefined)
  assert.equal(fields(run, delayed, { Targets: ['a', 'b'] }).option, undefined)
  assert.equal(fields(run, delayed, { Targets: ['b', 'player'] }).option, delayed[1])
})

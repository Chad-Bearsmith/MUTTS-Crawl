// Build Review 32. Cover rare combinations directly, independently of site
// frequency. Keep the same starting rolls and foe for each control fight.
import assert from 'node:assert/strict'
import { sources, hazardous, environment } from '../../src/encounters/zones.ts'
import { hazardRoll, hazards } from '../../src/encounters/zoneHazards.ts'
import { variation } from '../../src/encounters/zonePlan.ts'
import { effectSlots, compose } from '../../src/encounters/zoneVariants.ts'
import { nameOf } from '../../src/rules/conditions.ts'
import { unit } from '../../src/rules/runtime.ts'
import {
  encounter,
  openTurn,
  resolveNext,
  pass,
  declare,
  beginMovement,
} from '../../src/rules/encounter.ts'
import { generateSkill } from '../../src/rules/construction.ts'
import { finished } from '../../src/rules/combat.ts'
import { startContract, play, replayPick } from '../../src/encounters/run.ts'
import { pick } from '../policy.ts'

const stats = {
  variants: 0,
  layouts: 0,
  exits: 0,
  pulses: 0,
  removed: 0,
  blocked: 0,
  fights: 0,
  replays: 0,
  picks: 0,
  longest: 0,
  controlWins: 0,
  variantWins: 0,
  changed: 0,
}
const sweep = generateSkill(7, {
  name: 'Probe',
  points: 160,
  required: ['function.action', 'range.any', 'effect.remove'],
})
function probe(source, create) {
  const { zones } = create()[source.name]
  const figure = (id, zone) =>
    unit(
      { id, zone, damage: 20, threshold: 200, allied: id === 'a', conditions: [], defeated: false },
      1,
      [sweep]
    )
  const start = (a, b) => encounter([a, b], { active: a.id, round: 1, turn: 1 }, 5, create())
  for (const z of zones) {
    const a = figure('a', z)
    const state = start(a, figure('b', 1))
    assert.deepEqual(a.conditions.filter((e) => e.environment).map(nameOf), source.effects.map(nameOf))
    assert.equal(state.jobs.length + state.stack.length, 0)
    state.ended = true
    openTurn(state, 'a', 2)
    const pulse = source.effects.find((e) => e.label === 'Recurring X' || e.label === 'Regenerate')
    assert.equal(state.jobs.length, Number(!!pulse))
    if (pulse) {
      resolveNext(state, state.jobs[0])
      pass(state)
      pass(state)
      assert.equal(a.damage, pulse.label === 'Regenerate' ? 15 : 25)
      stats.pulses++
    }
    if (!hazardous(source)) continue
    const exit = [1, 2, 3, 4, 5].find((n) => Math.abs(z - n) === 1 && !zones.includes(n))
    assert(exit)
    const mover = figure('a', z)
    const entry = start(mover, figure('b', 1))
    beginMovement(entry, 'a', exit)
    pass(entry)
    pass(entry)
    assert.equal(mover.zone, exit)
    assert.equal(mover.ap, 0)
    assert(!mover.conditions.some((c) => c.environment))
    stats.exits++
  }
  for (const e of source.effects) {
    const a = figure('a', zones[0]),
      b = figure('b', zones.at(-1))
    const state = start(a, b)
    const use = () =>
      declare(state, 'a', 'Probe', {
        targets: [source.name],
        remove: { [source.name]: [{ name: nameOf(e), kind: e.kind }] },
        critical: 'double',
      })
    if (!source.interactable) {
      assert.throws(use, /Invalid targets/)
      stats.blocked++
      continue
    }
    const { degrees } = use()
    assert(degrees > 0)
    pass(state)
    pass(state)
    const expected = source.effects
      .map((v) => [nameOf(v), v === e ? Math.max(0, e.magnitude - Math.ceil(degrees / 5)) : v.magnitude])
      .filter(([, m]) => m)
    for (const list of [state.environments[source.name].effects, a.conditions, b.conditions])
      assert.deepEqual(
        list.filter((v) => v.magnitude).map((v) => [nameOf(v), v.magnitude]),
        expected
      )
    assert.deepEqual(create()[source.name].effects, source.effects)
    stats.removed++
  }
}
function fight(id, pattern, effects, seed, name, checkReplay) {
  const start = () =>
    startContract(
      { kind: 'Skirmish', seed, choice: seed % 3 },
      undefined,
      undefined,
      undefined,
      undefined,
      environment(id, pattern, effects, name)
    )
  let run = start()
  while (!finished(run.combat) && run.picks.length < 300)
    run = play(run, run.next.options.indexOf(pick(run)))
  assert(finished(run.combat), 'Unfinished ' + id + ' ' + seed)
  if (checkReplay) {
    let replay = start()
    for (const p of run.picks) replay = replayPick(replay, p)
    assert.deepEqual(replay.log, run.log)
    assert.deepEqual(replay.combat, run.combat)
    stats.replays++
    stats.picks += run.picks.length
    stats.longest = Math.max(stats.longest, run.picks.length)
  }
  stats.fights++
  return run.combat.stage === 'won'
}
const pure = process.argv.includes('--hazards')
for (const [id, source] of Object.entries(sources)) {
  const h = pure && hazards[id]
  if (pure && !h) continue
  const [a, b] = h ? [h.first, h.second] : effectSlots(id)
  for (const i of a.keys())
    for (const j of b.keys()) {
      const draw = (slot) => (slot === 0 ? i : j)
      const effects = h ? hazardRoll(id, draw).effects : compose(id, draw)
      const name = h ? h.name : source.name
      stats.variants++
      for (const pattern of source.layouts) {
        stats.layouts++
        probe({ ...source, name, effects }, () => environment(id, pattern, effects, name))
      }
      if (process.argv.includes('--rules-only')) continue
      const seed = (pure ? 33000 : 32000) + stats.variants
      const pattern = source.layouts[seed % source.layouts.length]
      const prior = pure ? variation(id, [seed, 'control']) : undefined
      const control = fight(id, pattern, prior, seed, source.name, false)
      const varied = fight(id, pattern, effects, seed, name, true)
      stats.controlWins += Number(control)
      stats.variantWins += Number(varied)
      stats.changed += Number(control !== varied)
    }
}
console.log(stats)

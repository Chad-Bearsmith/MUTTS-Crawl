// Use real combat commands, including every automatic one. Save the player
// indices separately to replay rare cases through the full contract runner.
import assert from 'node:assert/strict'
import { players, rows, contract, fixture } from './fixtures.mjs'
import { choice } from '../review12.mjs'
import { expedition } from '../../src/encounters/generate.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { afterCombat, canFlee, combat, finished, stepCombat } from '../../src/rules/combat.ts'
import { startContract, replayPick } from '../../src/encounters/run.ts'
import { party } from '../../src/rules/party.ts'

function validate(c) {
  for (const u of c.state.field) {
    assert(
      Number.isSafeInteger(u.damage) && u.damage >= 0 && u.damage <= u.threshold,
      'Damage ' + u.id + ' ' + u.damage + '/' + u.threshold
    )
    assert(Number.isSafeInteger(u.threshold) && u.threshold > 0)
    assert(Number.isSafeInteger(u.ap) && u.ap >= 0)
    for (const t of u.conditions) assert(Number.isSafeInteger(t.magnitude) && t.magnitude >= 0)
  }
  for (const f of c.state.stack) {
    assert.equal(new Set(f.innateEdges).size, f.innateEdges.length)
    assert.equal(new Set(f.used).size, f.used.length)
    if (f.event.initial !== undefined) assert(Number.isSafeInteger(f.event.initial))
  }
}

export function test(
  i,
  index,
  variant = 'base',
  { replay = false, trace, cap = 40, open = false, player } = {}
) {
  const row = rows[index],
    { plan, spec } = contract(i, row)
  const p = party(player ?? fixture(i, row.bp, variant), players[i].seed)
  const setup = expedition(spec, p.build)
  let c = combat(setup, p.field)
  const used = {},
    picks = []
  const out = {
    i,
    index,
    variant,
    lead: plan,
    seed: spec.seed,
    player: players[i].plan,
    first: c.order[0].id === 'player',
    turn: false,
    acted: false,
    reaction: false,
    guard: false,
    depth: 0,
    auto: 0,
    steps: 0,
    choices: 0,
    options: 0,
    round: 0,
  }
  let streak = 0
  while (!finished(c)) {
    validate(c)
    if (out.steps >= 3000) break
    const d = decision(c, true) // Preserve the measured 0.8.15 menu order.
    if (c.state.time.round > cap && !d.auto && canFlee(c)) break
    const o = d.auto ? undefined : choice(c, d, used)
    const cmd = d.auto ?? o.cmd
    if (!d.auto) {
      const pick = d.options.indexOf(o)
      assert(pick >= 0)
      picks.push(pick)
      streak = 0
      out.choices++
      out.options = Math.max(out.options, d.options.length)
    } else {
      out.auto = Math.max(out.auto, ++streak)
      assert(streak < 1000, 'automatic command limit')
    }
    if (d.title === 'Your Turn') {
      out.turn = true
      if (open) break
      if (cmd.type !== 'end') out.acted = true
    }
    if (!out.turn && (d.title === 'Reaction' || d.title === 'After Resolution')) {
      out.reaction = true
      if (d.options.some((o) => o.skill?.labels.includes('Defend'))) out.guard = true
    }
    trace?.(c, d, cmd)
    c = stepCombat(c, cmd)
    out.steps++
    out.depth = Math.max(out.depth, c.state.stack.length)
  }
  validate(c)
  out.round = c.state.time.round
  out.result = finished(c) ? c.stage : open && out.turn ? 'turn' : 'limit'
  if (!open) {
    if (out.result === 'limit') assert(canFlee(c), 'cannot flee at limit')
    const clean = afterCombat(c, finished(c) ? 'finish' : 'flee')
    assert(clean.every((u) => u.ap === 0))
    if (replay) {
      let run = startContract(spec, p)
      for (const pick of picks) run = replayPick(run, pick)
      assert.deepEqual(run.combat, c)
    }
  }
  return out
}

if (import.meta.main) {
  const [part = '0', stride = '1', variant = 'base', n = '64'] = process.argv.slice(2)
  let failures = 0
  for (let i = +part; i < +n; i += +stride)
    for (const [index, row] of rows.entries()) {
      const open = variant !== 'base'
      if (open && row.group) continue
      try {
        const result = test(i, index, variant, { open })
        console.log(JSON.stringify(result))
      } catch (e) {
        console.error({ i, index, variant, ...contract(i, row) }, e)
        if (++failures >= 5) process.exit(1)
      }
    }
  if (failures) process.exitCode = 1
}

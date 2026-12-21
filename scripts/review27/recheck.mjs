// Confirm representative outliers against run.play, including the full
// automatic command loop and journal. Also exercise an early exit on a copy.
import assert from 'node:assert/strict'
import { test } from './stress.mjs'
import { load } from './expanded.mjs'
import { party, settleFight } from '../../src/rules/party.ts'
import { canFlee } from '../../src/rules/combat.ts'
import { fixture, players, rows } from './fixtures.mjs'

export function audit(i, index, expanded) {
  const player = expanded ? load(i).build : fixture(i, rows[index].bp)
  const p = party(player, players[i].seed)
  let fled = false,
    actions = 0,
    reactions = 0,
    attacks = 0
  const opening = []
  const r = test(i, index, expanded ? 'expanded' : 'base', {
    player,
    replay: true,
    trace: (c, d, a) => {
      const u = c.state.field[0]
      if (!actions && a.type === 'use' && opening.length < 12)
        opening.push([a.id, a.name, u.damage, u.ap])
      if (d.title === 'Reaction' || d.title === 'After Resolution') reactions++
      if (d.title === 'Your Turn') {
        actions++
        if (!fled && c.state.time.round >= 5 && canFlee(c)) {
          const copy = structuredClone(c)
          const exit = settleFight(p, c, 'flee').party
          assert.equal(exit.wealth, p.wealth)
          assert.equal(exit.field[0].ap, 0)
          assert.deepEqual(c, copy)
          fled = true
        }
      }
      if (
        a.type === 'use' &&
        a.id === 'player' &&
        player.skills.find((p) => p.name === a.name)?.labels.includes('Attack')
      )
        attacks++
    },
  })
  return { ...r, fled, actions, reactions, attacks, opening }
}
if (import.meta.main) {
  for (const [i, index] of [
    [46, 1],
    [48, 16],
    [8, 1],
    [0, 18],
    [5, 10],
    [7, 1],
    [5, 2],
  ])
    console.log(JSON.stringify(audit(i, index, false)))
  for (const [i, index] of [
    [19, 20],
    [19, 18],
    [25, 19],
    [33, 19],
    [11, 19],
  ])
    console.log(JSON.stringify(audit(i, index, true)))
}

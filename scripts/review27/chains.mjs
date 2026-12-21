// Same starting event as R11 in timing.test.ts, increasing the number
// of different Innate responders. Deliberately dense synthetic purchases.
import assert from 'node:assert/strict'
import { compile } from '../../src/rules/construction.ts'
import { unit } from '../../src/rules/runtime.ts'
import { declare, encounter, pass, windowFor } from '../../src/rules/encounter.ts'

import { play } from '../../src/encounters/run.ts'
import { stepCombat } from '../../src/rules/combat.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { fixture } from './fixtures.mjs'

const buy = (name, ...ids) =>
  compile(
    name,
    300,
    ids.map((id) => ({ id }))
  )
export function start(n) {
  const a = [buy('Spark', 'function.action', 'effect.attack', 'range.any', 'damage.fire')]
  const b = [
    buy('Guard', 'function.reaction', 'range.self-only', 'trigger.on-attack', 'opposition.defend'),
  ]
  for (let i = 0; i < n; i++)
    (i % 2 ? b : a).push(
      buy(
        'Echo ' + i,
        'function.reaction',
        'range.any',
        'trigger.on-reaction',
        'effect.recover',
        'unique.innate',
        'restriction.automatic'
      )
    )
  const fighter = (id, p) =>
    unit(
      { id, allied: id === 'A', conditions: [], threshold: 500, damage: 0, defeated: false, zone: 1 },
      2,
      p
    )
  const s = encounter([fighter('A', a), fighter('B', b)], { active: 'A', round: 2, turn: 1 }, 5)
  declare(s, 'A', 'Spark', { targets: ['B'], critical: 'double' })
  declare(s, 'B', 'Guard', { targets: ['B'], critical: 'double' })
  return s
}
// Each separate trigger event can be answered. R11 limits repetition on
// the active path only. Check the designer's two branches, including parents.
export function chain(n, limit = 100_000) {
  const branches = []
  const s = start(n)
  let commands = 0,
    triggers = 0,
    depth = 0
  while (s.stack.length && commands < limit) {
    const next = windowFor(s).required[0]
    if (next) {
      declare(s, next.actor, next.name, { ...next.commands[0], critical: 'double' })
      triggers++
      if (n === 2) {
        const names = s.stack.slice(1).map((f) => JSON.parse(f.skill)[1])
        branches.push(
          names.map((name) => ({ 'Echo 0': 'Echo', 'Echo 1': 'Chime' })[name] ?? name).join(' > ')
        )
      }
      const edges = s.stack.at(-1).innateEdges
      assert.equal(new Set(edges).size, edges.length)
      depth = Math.max(depth, s.stack.length)
    } else pass(s)
    commands++
  }
  if (n === 2)
    assert.deepEqual(branches, [
      'Guard > Echo',
      'Guard > Echo > Chime',
      'Guard > Echo > Chime > Echo',
      'Guard > Chime',
      'Guard > Chime > Echo',
      'Guard > Chime > Echo > Chime',
    ])
  return { n, commands, triggers, depth, remaining: s.stack.length }
}

// Force a dangerous catalogue on four different combatants. Deliberate
// injection for the stress test only. No claim of an obtainable Enemy roll.
export function cascade(n) {
  const p = fixture(0, 300)
  const base = (id, skills) =>
    unit(
      {
        id,
        allied: id === 'player',
        zone: 1,
        conditions: [],
        threshold: 500,
        damage: 0,
        defeated: false,
      },
      2,
      [...p.universal, ...skills]
    )
  const field = [
    base('player', [buy('Spark', 'function.action', 'effect.attack', 'range.any', 'damage.fire')]),
  ]
  for (let i = 0; i < n; i++) {
    const skills = [
      buy(
        'Echo ' + i,
        'function.reaction',
        'range.any',
        'trigger.on-reaction',
        'effect.recover',
        'unique.innate',
        'restriction.automatic'
      ),
    ]
    if (!i)
      skills.push(
        buy('Guard', 'function.reaction', 'range.self-only', 'trigger.on-attack', 'opposition.defend')
      )
    field.push(base('enemy' + i, skills))
  }
  const state = encounter(field, { active: 'player', round: 3, turn: 1 }, 5)
  declare(state, 'player', 'Spark', { targets: ['enemy0'], critical: 'double' })
  declare(state, 'enemy0', 'Guard', { targets: ['enemy0'], critical: 'double' })
  return {
    stage: 'turn',
    state,
    seed: 5,
    player: p,
    order: field.map((u) => ({ id: u.id, score: 0, total: 1, die: 1 })),
    objectives: [],
    slot: 1,
    surprise: [],
  }
}

// Keep the contract runner's execution ceiling separate from the R11 rule.
export function probe(n) {
  const c = cascade(n)
  const next = decision(c)
  const run = play({ contract: { seed: c.seed }, combat: c, log: [], picks: [], next })
  return run.next.title
}

if (import.meta.main) {
  for (const n of [1, 2, 3, 4]) {
    const stats = chain(n)
    assert.equal(stats.remaining, 0)
    assert.equal(stats.triggers, [0, 1, 6, 99, 21004][n])
    if (n === 4) assert.throws(() => probe(n), /Automatic command limit at seed 5/)
    else assert.equal(probe(n), 'Your Turn')
    console.log(JSON.stringify({ stats, contract: n === 4 ? 'Automatic command limit' : 'Your Turn' }))
  }
}

// Optional longer check of the same four-Enemy state without the runner's
// per-call command ceiling. Keep both the real decisions and Reaction rules.
if (import.meta.main && process.argv.includes('--extended')) {
  let c = cascade(4),
    steps = 0,
    calls = 0,
    depth = 0
  for (;;) {
    const d = decision(c)
    if (!d.auto) {
      assert.equal(d.title, 'Your Turn')
      assert.equal(c.state.stack.length, 0)
      assert.equal(calls, 21004)
      console.log(
        JSON.stringify({ steps, calls, depth, title: d.title, remaining: c.state.stack.length })
      )
      break
    }
    if (++steps > 100000) throw Error('offline bound')
    const n = c.state.stack.length
    c = stepCombat(c, d.auto)
    if (c.state.stack.length > n) calls++
    depth = Math.max(depth, c.state.stack.length)
  }
}

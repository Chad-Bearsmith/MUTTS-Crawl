// Stress-test blanket pricing in place of introducing new archetypes.
import { generateEnemy, enemyPlan, enemyPlans } from '../../src/rules/enemy.ts'
import { enemyPackages } from '../../src/rules/creation.ts'
import { draft, generateBuild, plans } from '../../src/rules/starters.ts'
import { party, stepParty } from '../../src/rules/party.ts'
import { lookup } from '../../src/rules/library.ts'
import { prepare, refresh } from '../../src/rules/runtime.ts'
import { members } from '../../src/rules/combat.ts'
import { resolveRoll } from '../../src/dice.ts'
import { tags, insertChoice } from './choices.mjs'
import assert from 'node:assert/strict'
function panel(kind) {
  const table = new Map()
  for (let seed = 0; table.size < 64; seed++) {
    if (kind === 'player') {
      for (const [choice, { plan }] of draft(seed).entries())
        if (!table.has(plan)) table.set(plan, { seed, choice })
    } else if (!table.has(enemyPlan(seed))) table.set(enemyPlan(seed), { seed })
  }
  return [...table.values()]
}
function test(build, mode) {
  const starter = party(build, 0)
  const p = build.skills.find((x) => x.fn === 'Action' && x.labels.includes('Attack'))
  const skill = { name: p.name }
  const updated =
    mode === 'keep'
      ? starter
      : insertChoice({ ...starter, pending: { skill, choices: [], gain: 0 } }, tags[mode]).after
  const [owner] = updated.field
  const [target] = members('foe', build, false)
  owner.zone = 1
  owner.ap = 2
  target.zone = 2
  target.conditions = []
  owner.damage = Math.floor(owner.threshold / 2)
  refresh(owner)
  const cmd = {
    active: owner.id,
    round: 1,
    turn: 1,
    damage: lookup(p.bindings.find((t) => t.id.startsWith('damage.')).id).label,
    targets: mode === 'blast' ? [] : ['foe'],
    zones: ['sweep', 'blast'].includes(mode) ? [2] : undefined,
    includeSelf: false,
  }
  const { total, mode: fortune, cost } = prepare([owner, target], owner, p.name, cmd)
  assert.equal(cost.required, 1)
  return Array.from({ length: 100 }, (_, i) => resolveRoll(i + 1, total, fortune).degrees).filter(
    (x) => x >= 10
  ).length
}
export function rosters() {
  assert.equal(plans.length, 64)
  assert.equal(enemyPlans.length, 64)
  const players = panel('player'),
    foes = panel('enemy')
  const table = {}
  for (const role of ['player', ...enemyPackages]) {
    const builds =
      role === 'player'
        ? players.map(({ seed, choice }) => generateBuild(seed, choice))
        : foes.map(({ seed }) => generateEnemy(seed, role))
    const result = {}
    for (const mode of ['keep', 'pair', 'sweep', 'blast']) {
      const values = builds.map((build) => test(build, mode)).sort((a, b) => a - b)
      result[mode] = {
        n: values.length,
        min: values[0],
        median: (values[31] + values[32]) / 2,
        max: values.at(-1),
        under60: values.filter((x) => x < 60).length,
      }
    }
    table[role] = result
  }
  return table
}
if (import.meta.main) console.log(JSON.stringify(rosters()))

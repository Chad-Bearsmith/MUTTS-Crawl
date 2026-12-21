// Audit the actual setup, archived cohort, matchup pairing and replay path.
import { schedule, assigned, stages, fight, tiers, checkpoint } from './play.mjs'
import { replayCombat } from '../../src/rules/combat.ts'
import { expedition } from '../../src/encounters/generate.ts'
import { encounterKind } from '../../src/encounters/scaling.ts'
import { generateEnemy } from '../../src/rules/enemy.ts'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const [root, phase = 'check'] = process.argv.slice(2)
const read = (file) => JSON.parse(readFileSync(join(root, file)))
const panel = schedule(0),
  other = schedule(20)
assert.equal(new Set([...panel, ...other].map((x) => x.draw)).size, 128)
const histories = []
for (const name of readdirSync(join(root, 'parties'))
  .filter((n) => n.endsWith('.json'))
  .sort()) {
  const route = read('parties/' + name)
  for (const row of route)
    for (const t of row.thresholds) {
      const j = checkpoint(root, row.seed, row.arm, t)
      assert.deepEqual(row, j.info)
      assert(row.power >= t)
      histories.push({ ...row, thresholds: undefined, target: t })
    }
}
assert.equal(histories.filter((p) => p.target === 125).length, 28)
assert.equal(histories.filter((p) => [150, 175, 200].includes(p.target)).length, 79)
for (const x of [...panel, ...other]) {
  assert.deepEqual(generateEnemy(x.seeds[0], tiers.b), generateEnemy(x.seeds[0], tiers.h))
  assert.equal(new Set(x.plans).size, 4)
}
if (phase === 'setup') {
  writeFileSync(join(root, 'schedule.json'), JSON.stringify({ 0: panel, 20: other }))
  writeFileSync(join(root, 'checkpoints.json'), JSON.stringify(histories))
  console.log(
    'Checked 128 lineups and their equivalent Boss and Foe builds, plus',
    histories.length,
    'crossings'
  )
} else {
  assert(['check', 'later', 'crowd'].includes(phase))
  assert.deepEqual(read('schedule.json'), { 0: panel, 20: other })
  const tested = []
  for (const [stage, stageSpecs] of Object.entries(stages)) {
    const scope = stage.startsWith('later') ? 'later' : stage === 'crowd' ? 'crowd' : 'check'
    if (scope !== phase) continue
    const group = ['check', 'laterCheck'].includes(stage) ? 20 : 0
    const deck = group === 20 ? other : panel
    let k = 0
    for (const [t, forms] of Object.entries(stageSpecs))
      for (const form of forms) {
        for (const arm of group === 20 ? ['take'] : ['take', 'universal']) {
          const index = (k * 19 + (arm === 'take' ? 2 : 9)) % (group === 20 ? 60 : 64)
          const seed = assigned(group, index)
          const j = checkpoint(root, seed, arm, +t)
          const saved = read(
            (scope !== 'check' ? 'extension/' : 'data/') +
              stage +
              '-' +
              group +
              '/' +
              index +
              '-' +
              arm +
              '.json'
          ).find((r) => r.target === +t && r.form === form)
          const result = fight(j, deck[index], form, {
            reverse: stage === 'reverse',
            audit: (spec, inputs, final) => {
              if (form.length === 1) {
                const tier = tiers[form]
                const solo = expedition(
                  { seed: deck[index].draw, choice: j.choice, tier, kind: encounterKind(tier) },
                  j.party.build
                )
                assert.deepEqual(solo.enemies, spec.enemies)
              }
              assert.deepEqual(replayCombat(spec, inputs, j.party.field), final)
            },
          })
          for (const [field, value] of Object.entries(result)) assert.deepEqual(value, saved[field])
          tested.push([stage, t, form, seed, index, arm, result.steps])
        }
        k++
      }
    console.log(stage, tested.length, 'verified')
  }
  writeFileSync(
    join(
      root,
      phase === 'later' ? 'later-replays.json' : phase === 'crowd' ? 'more-replays.json' : 'replays.json'
    ),
    JSON.stringify(tested)
  )
  console.log(
    'Verified',
    tested.length,
    'complete replays including',
    tested.reduce((n, r) => n + r.at(-1), 0),
    'commands'
  )
}

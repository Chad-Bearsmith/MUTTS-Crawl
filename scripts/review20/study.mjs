// Offline comparison only. 'ef' is an Elite and a Foe of the same power,
// 'bf' is the Boss budget (also next power's Foe) alongside the lower Foe.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { replayCombat } from '../../src/rules/combat.ts'
import { powerValue } from '../../src/encounters/scaling.ts'
import { load } from '../review13.mjs'
import { fight, pairs, schedule, tiers } from '../review19/play.mjs'
export const codes = ['feb', 'hjk', 'lmn', 'opq']
export const formAt = (i, form) => [...form].map((c) => codes[i]['feb'.indexOf(c)]).join('')
export const members = (i, form) => [...formAt(i, form)].map((c) => tiers[c])
export function town(root, seed, target, arm = 'take') {
  const path = join(root, 'town', seed + '-' + arm + '-' + target + '.checkpoint.gz')
  if (!existsSync(path)) return
  const j = load(path)
  assert(j.seed === seed && j.info.thresholds.includes(target))
  assert.equal(powerValue(j.party.build), j.info.power)
  assert(j.info.power >= target && j.party.field[0].damage === 0)
  return j
}
export function trial(j, panel, i, form, audit = false, extra = {}) {
  let replay = 0
  const row = fight(j, panel, formAt(i, form), {
    mixed: true,
    ...extra,
    audit: audit
      ? (spec, commands, final) => {
          assert.deepEqual(replayCombat(spec, commands, j.party.field), final)
          replay = commands.length
        }
      : undefined,
  })
  assert.notEqual(row.result, 'limit', JSON.stringify(row))
  assert.equal(row.won, +(row.down === form.length))
  return {
    ...row,
    code: form,
    replay,
    seed: j.seed,
    arm: j.info.arm,
    power: j.info.power,
    build: j.info.plan,
    rank: i,
  }
}
const groups = {
  mid: ['e', 'ff', 'fff', 'ef'],
  top: ['b', 'ef', 'ee', 'bf'],
  late: ['e', 'fff', 'ef'],
}
export function run(root, stage, rank, offset, stride, arm = 'take', size = 64) {
  const deck = schedule(201)
  const dir = join(root, stage + '-' + rank + '-' + arm)
  mkdirSync(dir, { recursive: true })
  const target = 50 * rank + (stage === 'top' ? 150 : 137.5)
  for (let k = offset; k < size; k += stride) {
    const index = (k * 19) % 64
    const seed = pairs[index % 8]
    const file = join(dir, index + '.json')
    if (existsSync(file)) continue
    const j = town(root, seed, target, arm)
    if (!j) continue
    const rows = groups[stage].map((code, n) => ({
      index,
      stage,
      target,
      ...trial(j, deck[index], rank, code, k === n),
    }))
    assert.equal(new Set(rows.map((x) => x.die)).size, 1)
    writeFileSync(file, JSON.stringify(rows))
    console.log(stage, rank, index, seed, rows.map((x) => x.won).join(''), Date.now())
  }
}
if (import.meta.main) {
  const [root, stage, rank, offset = 0, stride = 1, arm, size = 64] = process.argv.slice(2)
  run(root, stage, +rank, +offset, +stride, arm, +size)
}

// Additional Journeys at 175 and 200, using the same holdout draws as the Basic checks.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { schedule, assigned, checkpoint, fight } from './play.mjs'
import { replayCombat } from '../../src/rules/combat.ts'
const [root, start = '0', stride = '1'] = process.argv.slice(2)
const dir = join(root, 'extension', 'heroes-20')
const list = schedule(20)
mkdirSync(dir, { recursive: true })
for (let i = +start; i < 60; i += +stride) {
  const seed = assigned(20, i),
    arm = 'take',
    dest = join(dir, i + '-take.json')
  if (existsSync(dest)) continue
  const saved = JSON.parse(readFileSync(join(root, 'parties', seed + '-take.json')))
  const rows = []
  for (const target of [175, 200]) {
    if (!saved.some((r) => r.thresholds.includes(target))) continue
    const j = checkpoint(root, seed, arm, target)
    for (const form of target === 175 ? ['j', 'hh'] : ['k', 'hh', 'hhh', 'hhhh', 'jj']) {
      const result = fight(j, list[i], form, {
        audit:
          i === 0
            ? (spec, inputs, c) => assert.deepEqual(replayCombat(spec, inputs, j.party.field), c)
            : undefined,
      })
      assert.notEqual(result.result, 'limit')
      const { power, plan, attempt, stamina, innate, defend } = j.info
      rows.push({
        stage: 'heroes',
        block: 20,
        index: i,
        seed,
        arm,
        plan,
        target,
        power,
        attempt,
        stamina,
        innate,
        defend,
        ...result,
      })
    }
  }
  writeFileSync(dest, JSON.stringify(rows))
  console.log(i, seed, rows.map((x) => x.won).join(''))
}

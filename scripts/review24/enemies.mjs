// Swap only the Basic Foe's primary Attack, at its original BP. Both the
// original and experimental purchases use the live AI and identical seeds.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { schedule } from '../review165/fresh.mjs'
import { party } from '../../src/rules/party.ts'
import { generateBuild } from '../../src/rules/starters.ts'
import { generateEnemy } from '../../src/rules/enemy.ts'
import { startContract } from '../../src/encounters/run.ts'
import { insertChoice, tags } from './choices.mjs'
import { fight } from './fights.mjs'
const [dir, start = '0', step = '1'] = process.argv.slice(2)
const { ps, es } = schedule()
const parties = [...ps.values()].map(([seed, slot]) => party(generateBuild(seed, slot), seed))
for (const [i, [foe, key]] of [...es].entries()) {
  if (i % +step !== +start) continue
  const rows = []
  const b = generateEnemy(key, 'Basic Foe')
  const p = b.skills.find((p) => p.fn === 'Action' && p.labels.includes('Attack'))
  for (const partner of [false, true]) {
    const pool = parties.filter((s) => !!s.build.independent.length === partner)
    const s = pool[i % pool.length]
    for (const mode of ['keep', ...Object.keys(tags)]) {
      const seed = (0x245c100 + i) >>> 0
      const pending = { skill: { name: p.name }, gain: 0, choices: [] }
      const enemy =
        mode === 'keep' ? b : insertChoice({ ...party(b, key), pending }, tags[mode]).after.build
      const start = startContract(
        { seed, kind: 'Skirmish', tier: 'Basic Foe', choice: 0 },
        s,
        undefined,
        undefined,
        enemy
      )
      const { run, stats } = fight(start, s.build.skills[0].name)
      const used = run.log.filter(
        (t) => t.title === p.name && t.source === 'enemy0' && t.roll !== undefined
      )
      const multi = used.filter(
        (t) => t.targets.filter((id) => id === 'player' || id.startsWith('player/')).length > 1
      ).length
      if (!partner) assert.equal(multi, 0)
      rows.push({
        foe,
        key,
        partner,
        mode,
        seed,
        playerSeed: s.rng,
        playerWon: stats.won,
        uses: used.length,
        multi,
        stalled: !!stats.stalled,
      })
    }
  }
  writeFileSync(join(dir, i + '.enemy.json'), JSON.stringify(rows))
}

// Controlled group-size comparison at real, rested 150-band checkpoints.
// Reprice the same BP with a Tag, or issue a fully paid Tag. No new Improvement roll.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import { gunzipSync } from 'node:zlib'
import { join } from 'node:path'
import { powerBand } from '../../src/encounters/scaling.ts'
import { startContract } from '../../src/encounters/run.ts'
import { item } from '../../src/journey/goods.ts'
import { stepParty } from '../../src/rules/party.ts'
import { additionCost } from '../../src/rules/library.ts'
import { modes, tags, insertChoice } from './choices.mjs'
import { fight } from './fights.mjs'
const [src, dir, start = '0', step = '1', count = '1'] = process.argv.slice(2)
for (const [i, file] of readdirSync(src)
  .filter((f) => f.endsWith('-take-150.bin.gz'))
  .sort()
  .entries()) {
  if (i % +step !== +start) continue
  const { seed, choice, party: s } = deserialize(gunzipSync(readFileSync(join(src, file))))
  assert.equal(powerBand(s.build), 150)
  assert.equal(s.field[0].damage, 0)
  const p = s.build.skills.find(
    (p) => p.fn === 'Action' && p.labels.includes('Attack') && !p.labels.includes('No Improvement')
  )
  const skill = { name: p.name }
  const rows = []
  for (let rep = 0; rep < +count; rep++) {
    const battleSeed = (Math.imul(seed, 0x5ac88a65) + 0x245a + Math.imul(rep, 0x381741)) >>> 0
    for (const mode of modes) {
      const funded = mode.startsWith('funded-'),
        tag = tags[mode.replace('funded-', '')]
      const party = !tag
        ? s
        : funded
          ? stepParty(s, { type: 'awardTag', skill, tag })
          : insertChoice({ ...s, pending: { skill, choices: [], gain: 0 } }, tag).after
      const total = item(party, skill).total
      assert.equal(total, p.total - (funded || !tag ? 0 : additionCost(p.bindings, tag)))
      const row = { seed, battleSeed, mode, skill: p.name, total }
      for (const [key, n] of [
        ['four', 4],
        ['elites', 2],
        ['boss', 1],
      ]) {
        const contract = {
          seed: battleSeed,
          choice,
          kind: n === 1 ? 'Boss' : 'Patrol',
          tier: 'Basic Boss',
          group: n === 1 ? undefined : Array(n).fill(n === 2 ? 'Basic Elite' : 'Basic Foe'),
        }
        row[key] = fight(startContract(contract, party), p.name).stats
      }
      rows.push(row)
    }
  }
  writeFileSync(join(dir, seed + '.crowds.json'), JSON.stringify(rows))
  console.log(seed, p.name, rows.length)
}

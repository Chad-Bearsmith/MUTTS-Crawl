import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import { gunzipSync } from 'node:zlib'
import { join } from 'node:path'
import { powerBand, powerValue, encounterKind } from '../../src/encounters/scaling.ts'
import { startContract } from '../../src/encounters/run.ts'
import { advance } from '../../src/journey/journey.ts'
import { modes, trial } from './choices.mjs'
import { fight, follow } from './fights.mjs'
const [dir, start = '0', step = '1', filter] = process.argv.slice(2)
for (const [i, file] of readdirSync(dir)
  .filter((f) => f.endsWith('.route.gz'))
  .sort()
  .entries()) {
  if (i % +step !== +start || (filter && parseInt(file) !== +filter)) continue
  const data = deserialize(gunzipSync(readFileSync(join(dir, file))))
  const { j, index, plan } = data
  const { contract, belfry } = advance(j, { type: 'engage', index }).battle
  const { seed, tier, choice } = contract
  const original = powerValue(j.party.build)
  const rows = []
  for (const mode of modes) {
    const { party, ...meta } = trial(data, mode)
    const path = follow({ ...j, party }, index, meta.skill)
    const solo = fight(
      startContract({ seed, tier, choice, kind: encounterKind(tier) }, party, j.looks, belfry),
      meta.skill
    ).stats
    rows.push({
      seed: j.seed,
      plan,
      mode,
      original,
      ...meta,
      power: powerValue(party.build),
      promotion: powerBand(party.build) > powerBand(j.party.build),
      ...path,
      solo,
    })
  }
  console.log(
    j.seed,
    plan,
    rows
      .map((r) =>
        [
          r.group.won ? 'W' : 'L',
          r.group.multi,
          r.guardian ? (r.guardian.won ? '+' : '-') : ' ',
          r.solo.won ? 'W' : 'L',
          r.group.damage,
        ].join('')
      )
      .join(' ')
  )
  writeFileSync(join(dir, j.seed + '.comparison.json'), JSON.stringify(rows))
}

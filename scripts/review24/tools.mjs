// Controlled availability of one lowest-band item. No assumption about affordability.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { deserialize } from 'node:v8'
import { gunzipSync } from 'node:zlib'
import { design } from './pool.mjs'
import { follow } from './fights.mjs'
import { stepParty } from '../../src/rules/party.ts'
import { startContract } from '../../src/encounters/run.ts'
import { fight } from './fights.mjs'
const [dir, src, folder, start = '0', stride = '1'] = process.argv.slice(2)
const late = readdirSync(folder)
  .filter((f) => f.endsWith('.crowds.json'))
  .flatMap((f) => JSON.parse(readFileSync(join(folder, f))))
assert.equal(late.length, 40 * 7)
for (const [i, path] of readdirSync(dir)
  .filter((f) => f.endsWith('.route.gz'))
  .sort()
  .entries()) {
  if (i % +stride !== +start) continue
  const { j, index } = deserialize(gunzipSync(readFileSync(join(dir, path))))
  const seed = j.seed
  const results = []
  for (const kind of ['sweep', 'blast']) {
    const damage = j.party.build.skills[0].bindings.find((t) => t.id.startsWith('damage.')).id
    const skill = design(kind, 100, damage, undefined, true)
    const grant = { type: 'awardSkill', skill }
    const party = stepParty(j.party, grant)
    const row = { seed, kind, ...follow({ ...j, party }, index, skill.name, true) }
    const ready = late.filter((r) => r.seed === seed && r.mode === 'keep')
    if (ready.length) {
      const s = deserialize(gunzipSync(readFileSync(join(src, seed + '-take-150.bin.gz'))))
      const companion = stepParty(s.party, grant)
      row.late = ready.map(
        ({ battleSeed }) =>
          fight(
            startContract(
              {
                seed: battleSeed,
                choice: s.choice,
                kind: 'Patrol',
                tier: 'Basic Boss',
                group: Array(4).fill('Basic Foe'),
              },
              companion
            ),
            skill.name,
            true
          ).stats
      )
    }
    for (const result of [row.group, row.guardian, ...(row.late ?? [])].filter(Boolean)) {
      assert(result.uses <= 4 && result.multi === result.uses && !result.ally)
    }
    results.push(row)
  }
  writeFileSync(join(dir, seed + '.tool.json'), JSON.stringify(results))
  console.log(seed)
}

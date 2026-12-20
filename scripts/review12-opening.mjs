// The proposed variant is created for this experiment only. Standard funding,
// Tag legality, Initiative, damage, dice and combat decisions remain in force.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { compile, stream } from '../src/rules/construction.ts'
import { generateEnemy } from '../src/rules/enemy.ts'
import { checkpoints, readCheckpoint, duel, schedule } from './review12.mjs'

const tier = 'Heroic Boss'
export function opponent(draw, late) {
  const b = generateEnemy(stream(draw).draw(2 ** 32), tier)
  const index = b.skills.findIndex((p) => p.name === 'Press the Breach')
  const p = b.skills[index]
  const tags = p.bindings.map((t) =>
    t.id === 'boon.boost-initiative' ? { id: 'boon.reduce-remove-boon' } : t
  )
  if (late) tags.push({ id: 'restriction.over-n-10-wounded', n: 5 })
  b.skills[index] = compile(p.name, p.points, tags)
  return b
}
if (import.meta.main) {
  const [source, out, start = '0', stride = '1'] = process.argv.slice(2)
  mkdirSync(out, { recursive: true })
  const samples = checkpoints(source).filter((s) => s.band === 200)
  const primary = schedule(3),
    other = schedule(3, 0xe2b391f0)
  assert.equal(new Set([...primary, ...other]).size, 60)
  for (let idx = +start; idx < samples.length; idx += +stride) {
    const info = samples[idx],
      file = join(out, info.key + '.json.gz')
    if (existsSync(file)) continue
    const j = readCheckpoint(info)
    const rows = []
    for (const draw of [...primary, ...other]) {
      const group = primary.includes(draw) ? 'original' : 'repeat'
      for (const arm of ['ceiling', 'cover', 'late']) {
        if (group === 'original' && arm === 'ceiling') continue
        const changed = arm === 'ceiling' ? undefined : opponent(draw, arm === 'late')
        const result = duel(j, draw, tier, j.party, changed)
        rows.push({ seed: j.seed, band: 200, draw, arm, tier, ...result, group })
      }
    }
    writeFileSync(file, gzipSync(JSON.stringify(rows)))
    console.log(
      info.key,
      ...['cover', 'late'].map((a) => rows.filter((x) => x.won && x.arm === a).length)
    )
  }
}

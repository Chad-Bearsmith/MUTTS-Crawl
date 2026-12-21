// Read the actual pre-combat approaches recorded by Review 23. Prefer the longer panel on overlap.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import { serialize } from 'node:v8'
import { journey, advance, encode, priorOfferGenerator } from '../../src/journey/journey.ts'
import { item } from '../../src/journey/goods.ts'
import { draft } from '../../src/rules/starters.ts'
import { powerValue } from '../../src/encounters/scaling.ts'
const [out, start, step, ...dirs] = process.argv.slice(2)
assert(dirs.length)
mkdirSync(out, { recursive: true })
const files = new Map()
for (const dir of dirs)
  for (const file of readdirSync(dir).sort()) {
    const m = /^(\d+)-group-(\d+)\.gz$/.exec(file)
    if (m && !files.has(+m[1])) files.set(+m[1], { file: join(dir, file), index: +m[2] })
  }
for (const [i, [seed, { file, index }]] of [...files].entries()) {
  if (i % +step !== +start) continue
  const text = gunzipSync(readFileSync(file)).toString(),
    saved = JSON.parse(text)
  assert.equal(saved.generator, priorOfferGenerator)
  let j = journey(seed, saved.choice, saved.identity, undefined, priorOfferGenerator)
  const earned = []
  for (const a of saved.history) {
    if (a.type === 'upgrade' && j.party.pending) {
      const { skill, gain, choices, exchanges } = j.party.pending
      const p = item(j.party, skill)
      if (p.fn === 'Action' && p.labels.includes('Attack'))
        earned.push({
          skill,
          gain,
          points: p.points,
          total: p.total,
          labels: p.labels,
          chosen: a,
          choices,
          exchanges,
          offset: j.history.length,
        })
    }
    j = advance(j, a)
  }
  assert.equal(encode(j), text)
  const plan = draft(seed)[saved.choice].plan
  const data = { j, index, plan, earned }
  writeFileSync(join(out, seed + '.route.gz'), gzipSync(serialize(data)))
  console.log(
    seed,
    plan,
    Math.floor(powerValue(j.party.build)),
    j.dungeon?.level ?? 'world',
    earned.length,
    j.party.build.skills
      .filter(
        (p) => p.fn === 'Action' && p.labels.includes('Attack') && !p.labels.includes('No Improvement')
      )
      .map((p) => p.name + ' ' + p.total + ' ' + p.labels.join('/'))
      .join('; ')
  )
}

// Offline design review only. No in-game inspection or saved data.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { draft, assembleStarter, plans } from '../../src/rules/starters.ts'
import { enemyPlan, enemyPlans, generateEnemy } from '../../src/rules/enemy.ts'
import { enemyPackages } from '../../src/rules/creation.ts'
import { priorGenerator } from '../../src/rules/archetypes/variation.ts'
import { rival } from '../../src/encounters/situations.ts'
import { contexts } from './audit.mjs'

const [dir, out] = process.argv.slice(2)
const read = (file) => JSON.parse(readFileSync(join(dir, file + '.json'), 'utf8'))
const details = {
  Players: read('players'),
  ...Object.fromEntries(enemyPackages.map((tier, i) => [tier, read(i)])),
  Specialists: read('specialists'),
}
const entries = { Players: {}, 'Basic Foe': {}, Specialists: {} }
const groups = (b) => [...b.skills, ...b.independent.flatMap((c) => [...c.skills, ...c.flaws])]
const sheet = (b) => groups(b).map((p) => [p.name, p.points, p.total ?? p.magnitude, p.labels])
function record(key, role, draw, create) {
  const variants = (entries[key][role] ??= [])
  if (variants.length === 3) return
  const before = create(true),
    after = create(false)
  const diff = groups(after)
    .map((p, i) => {
      const prev = groups(before)[i]
      if (p.fn === 'Passive' || p.fn === 'Flaw') return ''
      return (
        p.labels.filter((l) => !prev.labels.includes(l)).join('/') +
        '|' +
        prev.labels.filter((l) => !p.labels.includes(l)).join('/')
      )
    })
    .join(';')
  if (!diff.replace(/[|;]/g, '') || variants.some((v) => v.diff === diff)) return
  variants.push({ draw, diff, before: sheet(before), after: sheet(after) })
}
for (let seed = 0; seed < 6000; seed++) {
  for (const [slot, c] of draft(seed).entries())
    record('Players', c.plan, 'Seed ' + seed + ' · Choice ' + (slot + 1), (old) =>
      assembleStarter(c, seed, old)
    )
  record('Basic Foe', enemyPlan(seed), 'Enemy seed ' + seed, (old) =>
    generateEnemy(seed, 'Basic Foe', undefined, old ? priorGenerator : false)
  )
  if (
    [...Object.values(entries.Players), ...Object.values(entries['Basic Foe'])].filter(
      (v) => v.length === 3
    ).length === 128
  )
    break
}
for (const { role, tier, player } of contexts()) {
  const key = role + ' / ' + tier
  for (let i = 0; i < 100; i++)
    record('Specialists', key, 'Enemy seed ' + i, (old) => rival(role, i, tier, player, 3, old))
}
for (const [key, expected] of [
  ['Players', plans],
  ['Basic Foe', enemyPlans],
  ['Specialists', Object.keys(details.Specialists.details)],
]) {
  assert.deepEqual(Object.keys(entries[key]).sort(), [...expected].sort())
  for (const [name, v] of Object.entries(entries[key])) assert.equal(v.length, 3, name)
}
const template = readFileSync(new URL('./review.html', import.meta.url), 'utf8')
writeFileSync(
  out,
  template.replace('/*ROSTER*/null', () =>
    JSON.stringify({ entries, details }).replaceAll('<', '\\u003c')
  )
)

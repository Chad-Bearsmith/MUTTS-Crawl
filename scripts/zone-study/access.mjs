// Structural access, under the most favorable positioning. Does not grant
// Equipment, assume a purchase, or award a successful roll.
import { draft, assembleStarter } from '../../src/rules/starters.ts'
import { lookup } from '../../src/rules/library.ts'
import { stock } from '../../src/journey/goods.ts'
import { generateEnemy } from '../../src/rules/enemy.ts'
import { stream } from '../../src/rules/construction.ts'
import { townSeed } from '../../src/world/region.ts'
import { eligible, targetPool } from '../../src/rules/declaration.ts'
import { concrete } from '../../src/rules/bindings.ts'
import { removalPool } from '../../src/rules/resolution.ts'
import { nameOf } from '../../src/rules/conditions.ts'
import { sources, footprint } from './catalog.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
const who = { id: 'player', damage: 0, threshold: 120, defeated: false, allied: true, conditions: [] }
const targets = Object.entries(sources)
  .filter(([, s]) => s.interactable)
  .flatMap(([id, s]) =>
    s.patterns.map((pattern) => ({
      id,
      zone: Number(pattern[0]),
      environmentalZones: footprint(pattern),
      damage: 0,
      threshold: 1,
      allied: false,
      defeated: false,
      conditions: s.effects,
    }))
  )
const stats = {},
  plans = new Set()
function check(type, skills) {
  const s = (stats[type] ??= {
    count: 0,
    anyRemove: 0,
    onlyRemove: 0,
    reactionMatch: 0,
    anyMatch: 0,
    actionMatch: 0,
    matching: {},
    pureSkills: {},
  })
  s.count++
  const removes = skills.filter((p) => p.bindings.some((b) => b.id.startsWith('effect.remove')))
  if (removes.length) s.anyRemove++
  const pure = removes.filter((p) =>
    p.bindings.every(
      (b) =>
        !['Effect', 'Opposition'].includes(lookup(b.id).category) || b.id.startsWith('effect.remove')
    )
  )
  if (pure.length) s.onlyRemove++
  const hit = new Set()
  let action = false,
    reaction = false
  for (const p of pure) {
    const key = p.labels.join(' / ')
    s.pureSkills[key] = (s.pureSkills[key] ?? 0) + 1
    const bs = p.bindings.map(concrete)
    for (const zone of [1, 2, 3, 4, 5])
      for (const t of targetPool(bs, { ...who, zone }, targets)) {
        if (
          removalPool(t.conditions, bs).length ||
          bs.some(
            (b) => b.id === 'effect.remove-specific' && t.conditions.some((c) => b.x === nameOf(c))
          )
        ) {
          hit.add(t.id)
          if (p.fn === 'Action') action = true
          if (p.fn === 'Reaction') {
            const event = {
              kind: 'Action',
              source: who.id,
              targets: ['enemy'],
              tags: ['Attack'],
              effects: [{ kind: 'Bane', label: 'Hinder' }],
              initial: 20,
              resolved: { enemy: [true] },
            }
            if (eligible(bs, { ...who, zone }, [t], event).length) reaction = true
          }
        }
      }
  }
  if (hit.size) s.anyMatch++
  if (action) s.actionMatch++
  if (reaction) s.reactionMatch++
  for (const id of hit) s.matching[id] = (s.matching[id] ?? 0) + 1
}
const list = (b) => [...b.universal, ...b.skills, ...b.independent.flatMap((i) => i.skills)]
for (let seed = 0; seed < 4096; seed++) {
  for (const card of draft(seed)) {
    plans.add(card.plan)
    const b = assembleStarter(card, seed)
    check('starters', list(b))
    if (seed < 512)
      for (const town of [0, 1])
        check(
          'markets',
          stock(townSeed(seed, town, true), 0, !!town, { build: b }).map((x) => x.skill)
        )
  }
  check('foes', list(generateEnemy(stream(seed).draw(2 ** 32), 'Basic Foe')))
}
const results = JSON.stringify({ plans: plans.size, ...stats }, null, 2)
mkdirSync('.artifacts/frequency', { recursive: true })
writeFileSync('.artifacts/frequency/access.json', results + '\n')
console.log(results)

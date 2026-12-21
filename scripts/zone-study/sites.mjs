// Review 31c. Use the release's Journey constructor, actual 8-region world,
// entrance generator, locked opponents and current art selector. This is a
// census of sites, not a path through them. Each entrance is a first visit.
import assert from 'node:assert/strict'
import { appendFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { journey, regionalGenerator } from '../../src/journey/journey.ts'
import { area } from '../../src/world/travel.ts'
import { trailSeed } from '../../src/world/region.ts'
import { visit } from '../../src/dungeon/expedition.ts'
import { mist } from '../../src/dungeon/explore.ts'
import { tx, ty } from '../../src/world/scale.ts'
import { expedition } from '../../src/encounters/generate.ts'
import { lookup } from '../../src/rules/library.ts'
import { sources, plan } from './catalog.mjs'

// Match region() in src/journey/Art.tsx, including its last-town fallback.
function rendered(s, sites, oddTown = false) {
  if (s.stage === 'causeway')
    return sites.some(
      (t) => t.art === 5 && Math.abs(ty(t.pos) - ty(s.pos)) <= 6 && Math.abs(tx(t.pos) - tx(s.pos)) < 14
    )
      ? 'Autumn Weir'
      : 'Ferry Crossing'
  if (s.stage === 'forge') return 'Ember Foundry'
  if (s.stage !== 'bellwater' || oddTown) return 'Windmill Hills'
  return 'Riverside Plaza'
}
function skills(b) {
  return [...b.skills, ...b.independent.flatMap((t) => t.skills)]
}
function access(list) {
  const removes = list.filter((p) => p.bindings.some((b) => b.id.startsWith('effect.remove')))
  const pure = removes.filter((p) =>
    p.bindings.every(
      (b) =>
        !['Effect', 'Opposition'].includes(lookup(b.id).category) || b.id.startsWith('effect.remove')
    )
  )
  return [removes.length, pure.length]
}
function relevant(id, all) {
  const has = (x) => all.some((p) => ['Action', 'Reaction'].includes(p.fn) && p.labels.includes(x))
  if (id === 'draft') return has('Fire')
  if (id === 'pennants') return has('Bolster')
  if (id === 'brand') return has('Recover') || all.some((p) => p.labels.includes('Regenerate'))
  return null
}
const lo = Number(process.argv[2] ?? 0),
  hi = Number(process.argv[3] ?? 256)
const dir = '.artifacts/frequency'
mkdirSync(dir, { recursive: true })
const file = dir + '/sites-' + lo + '.jsonl'
writeFileSync(file, '')
for (let origin = lo; origin < hi; origin++) {
  const choice = origin % 3
  const j = journey(origin, choice, undefined, undefined, regionalGenerator),
    sites = area(j).sites
  const player = j.party.build
  const team = skills(player)
  const rows = []
  const capture = (place, seed, spawn, meta) => {
    const { kind, tier, rival, guardian = false, group } = spawn
    assert.equal(group, undefined)
    const spec = expedition({ kind, seed, choice, tier }, player, rival)
    const enemySkills = spec.enemies.flatMap((e) => skills(e.build))
    const opposingColumns = Math.max(
      1 + player.independent.length,
      spec.enemies.reduce((n, e) => n + 1 + e.build.independent.length, 0)
    )
    const ctx = { mandatory: guardian, opposingColumns }
    const { id, pattern } = plan(place, seed, ctx)
    const alternate = meta.stage ? plan(rendered(spawn, sites, true), seed, ctx).id : id
    rows.push({
      origin,
      choice,
      place,
      seed,
      kind,
      tier,
      opposingColumns,
      guardian,
      id,
      pattern,
      interactive: !!sources[id]?.interactable,
      alternate,
      player: access(team),
      foe: access(enemySkills),
      potential: relevant(id, [...team, ...enemySkills]),
      crab: !!rival?.skills.some((p) => p.name === 'Porous Gills'),
      special: !!rival,
      ...meta,
    })
  }
  let visits = 0
  for (const [i, s] of sites.entries()) {
    if (s.type === 'enemy') {
      capture(
        rendered(s, sites),
        trailSeed(origin, i, j.world.epochs[i]),
        { ...s, rival: j.world.rivals[i], group: j.world.groups[i] },
        { site: i, stage: s.stage, where: 'world' }
      )
    }
    if (s.type !== 'dungeon') continue
    const dummied = { ...j, world: { ...j.world, pos: s.pos }, place: 'world' }
    visit(dummied, { type: 'enter', entrance: i, kiln: s.kiln })
    const d = dummied.dungeon
    assert.equal(d.cycle, 0)
    visits++
    for (const [floor, m] of d.maps.entries()) {
      d.level = floor
      for (const [index, e] of m.spawns.entries()) {
        capture(d.kiln ? 'Sunken Kiln' : 'Flooded Belfry', e.seed, e, {
          site: i,
          where: e.guardian ? 'required' : 'optional',
          floor,
          index,
          goal: d.goal,
          depth: d.depth,
          mist: mist(d, e),
        })
      }
    }
  }
  assert.equal(visits, 16)
  assert.equal(rows.filter((r) => r.where === 'world').length, 96)
  assert.equal(rows.filter((r) => r.guardian).length, 16)
  appendFileSync(file, rows.map((r) => JSON.stringify(r) + '\n').join(''))
  if ((origin + 1 - lo) % 16 === 0) console.log('Journeys through', origin)
}

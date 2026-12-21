import { encounterKind } from '../../src/encounters/scaling.ts'
// Cross-check live site construction against the approved 31d study, including
// drainage, replacement sites, full parties and group placement.
import assert from 'node:assert/strict'
import { journey } from '../../src/journey/journey.ts'
import { area } from '../../src/world/travel.ts'
import { trailSeed, repopulate } from '../../src/world/region.ts'
import { visit } from '../../src/dungeon/expedition.ts'
import { directions } from '../../src/dungeon/layout.ts'
import { sources, hazardous } from '../../src/encounters/zones.ts'
import { hazards } from '../../src/encounters/zoneHazards.ts'
import { battleZones, variation } from '../../src/encounters/zonePlan.ts'
import { expedition } from '../../src/encounters/generate.ts'
import { family, assign, worldPlan, atBattle } from './themes/plan.mjs'
const total = { world: 0, optional: 0, required: 0 }
const hits = { ...total }
const ids = new Set(),
  themes = new Set(),
  outcomes = new Set(),
  configurations = new Set()
const forms = new Set()
const counts = () => ({ boon: 0, mixed: 0, bane: 0 })
const mix = { world: counts(), optional: counts(), required: counts() }
const previous = counts()
const kind = (effects) =>
  effects.every((e) => e.kind === 'Bane')
    ? 'bane'
    : effects.every((e) => e.kind === 'Boon')
      ? 'boon'
      : 'mixed'
let repeats = 0
let crabs = 0,
  drained = 0,
  groups = 0,
  activeGroups = 0,
  guardians = 0
function bound(player, e, plan) {
  const { seed, kind, tier, group, rival } = e
  const { enemies } = expedition(
    { seed, choice: 0, kind: group ? 'Patrol' : kind, tier, group },
    player,
    rival
  )
  if (group) {
    groups++
    if (plan.id !== 'clear') activeGroups++
  }
  if (rival?.skills.some((p) => p.name === 'Scalding Vent')) {
    crabs++
    assert(plan.id !== 'clear' && hazardous(sources[plan.id]))
  }
  return Math.min(
    5,
    Math.max(
      1 + player.independent.length,
      enemies.reduce((n, u) => n + 1 + u.build.independent.length, 0)
    )
  )
}
function check(where, plan, ref, seedKey) {
  total[where]++
  assert.deepEqual({ id: plan.id, pattern: plan.pattern }, { id: ref.id, pattern: ref.pattern })
  if (plan.id !== 'clear') {
    hits[where]++
    ids.add(plan.id)
    assert(plan.effects?.length)
    const source = sources[plan.id]
    const before = variation(plan.id, seedKey)
    previous[kind(before)]++
    mix[where][kind(plan.effects)]++
    if (plan.hazardName) {
      assert.equal(plan.hazardName, hazards[plan.id]?.name)
      assert.equal(kind(plan.effects), 'bane')
      assert.notEqual(kind(before), 'boon')
      forms.add(plan.hazardName)
      if (where === 'required') assert.equal(plan.effects.length, 1)
    } else assert.deepEqual(plan.effects, before)
    assert.equal(hazardous({ effects: plan.effects }), hazardous(source))
    if (where === 'required')
      assert(
        plan.effects.every((e) => e.magnitude === 5 && !['Recurring X', 'Regenerate'].includes(e.label))
      )
    const key = JSON.stringify([plan.hazardName ?? plan.id, plan.effects])
    outcomes.add(key)
    configurations.add(key + plan.pattern)
  } else assert.equal(plan.effects, undefined)
}
for (let origin = 0; origin < Number(process.argv[2] ?? 8); origin++) {
  const j = journey(origin, origin % 3),
    player = j.party.build,
    sites = area(j).sites
  const cleared = []
  for (const [i, s] of sites.entries()) {
    if (s.type === 'enemy') {
      cleared.push(i)
      const seed = trailSeed(origin, i)
      const z = j.world.terrain[i]
      const opposingColumns = bound(player, { ...s, seed, rival: j.world.rivals[i] }, z)
      check('world', z, worldPlan({ where: 'world', place: z.place, seed, opposingColumns }), [
        'world',
        seed,
        z.place,
      ])
    }
    if (s.type !== 'dungeon') continue
    const v = { ...j, place: 'world', visits: i % 3 }
    visit(v, { type: 'enter', entrance: i, kiln: s.kiln })
    const d = v.dungeon
    const place = s.kiln ? 'Sunken Kiln' : 'Flooded Belfry'
    const f = family(origin, i, d.cycle, place, d.depth)
    assert.equal(d.family.theme, f.theme)
    assert.deepEqual(d.family.pool, f.pool)
    themes.add(f.theme)
    const list = []
    const definitions = new Map()
    for (const [floor, m] of d.maps.entries()) {
      const reachable = new Set([m.start])
      for (const p of reachable)
        for (const dx of directions)
          if (m.ground.has(p + dx) && !m.flood.has(p + dx)) reachable.add(p + dx)
      for (const [index, e] of m.spawns.entries()) {
        const plan = e.terrain
        if (plan.id !== 'clear') {
          if (definitions.has(plan.id)) {
            repeats++
            assert.deepEqual([plan.hazardName, plan.effects], definitions.get(plan.id))
          } else definitions.set(plan.id, [plan.hazardName, plan.effects])
        }
        if (e.guardian) guardians++
        list.push({
          index,
          floor,
          origin,
          site: i,
          place,
          depth: d.depth,
          seed: e.seed,
          where: e.guardian ? 'required' : 'optional',
          gated: !reachable.has(e.pos),
          opposingColumns: bound(player, e, plan),
          plan,
        })
        const dry = atBattle(plan, true)
        if (dry.id !== plan.id) drained++
        assert.equal(
          Object.keys(battleZones(plan, player, true, e.guardian)).length,
          Number(dry.id !== 'clear')
        )
      }
    }
    const ref = assign(f, list.toReversed())
    list.forEach(({ plan, where }, k) => check(where, plan, ref[k], [origin, i, d.cycle, place]))
  }
  // A high-BP test party lets the real replacement selector draw Patrols.
  const high = structuredClone(player)
  for (const p of high.skills) p.points = 250
  const next = repopulate({ ...j.world, cleared }, origin, high)
  for (const i of cleared) {
    const z = next.terrain[i],
      seed = trailSeed(origin, i, 1)
    const opposingColumns = bound(
      high,
      {
        ...sites[i],
        kind: encounterKind(next.tiers[i]),
        tier: next.tiers[i],
        group: next.groups[i],
        rival: next.rivals[i],
        seed,
      },
      z
    )
    check('world', z, worldPlan({ where: 'world', place: z.place, seed, opposingColumns }), [
      'world',
      seed,
      z.place,
    ])
  }
}
console.log({
  total,
  hits,
  mix,
  previous,
  hazards: forms.size,
  designs: ids.size,
  outcomes: outcomes.size,
  configurations: configurations.size,
  repeats,
  themes: themes.size,
  crabs,
  drained,
  groups,
  activeGroups,
  guardians,
})
assert(themes.size === 6 && crabs && drained && activeGroups)

// Read-only coverage probes. Run from the repository root with Node 24.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import { createHash } from 'node:crypto'
import { runInNewContext } from 'node:vm'
import { models } from '../../../src/journey/characters.ts'
import { journey, encode, restore } from '../../../src/journey/journey.ts'
import { nextLook } from '../../../src/journey/goods.ts'
import { forms, appearance } from '../../../src/encounters/cast.ts'
import { area, challenge } from '../../../src/world/travel.ts'
import { visit, opponent } from '../../../src/dungeon/expedition.ts'
import { siteLabels, walkable } from '../../../src/dungeon/explore.ts'
import { X, Y, directions, moods } from '../../../src/dungeon/layout.ts'
import { sourceGridOrigins, portraitColors } from '../../../scripts/sprites/portrait.ts'
import { panelPalette } from '../../../scripts/sprites/palette.ts'
import { nativePixels } from '../../../src/pixels.ts'
import { choices } from '../../../src/generation.ts'

// Track *all* discriminants even when rare decisions don't appear in the sample.
const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile).config
const options = ts.parseJsonConfigFileContent(config, ts.sys, '.').options
const roots = ['src/journey/journey.ts', 'src/rules/combat.ts', 'src/journey/View.tsx']
const prog = ts.createProgram(roots, { ...options, noEmit: true }),
  tc = prog.getTypeChecker()
function members(idx, name, prop) {
  const file = prog.getSourceFile(roots[idx])
  const decl = file.statements.find((s) => ts.isTypeAliasDeclaration(s) && s.name.text === name)
  const union = tc.getTypeAtLocation(decl)
  const group = prop ? tc.getTypeOfSymbolAtLocation(union.getProperty(prop), decl) : union
  return group.types
    .map((t) => {
      assert.ok(t.isStringLiteral(), tc.typeToString(t))
      return t.value
    })
    .sort()
}
const states = {
  act: members(0, 'Act', 'type'),
  place: members(0, 'Journey', 'place'),
  battle: members(1, 'Input', 'type'),
  panel: members(2, 'Panel'),
}
// The approved 09a, 09b and 09c navigation fixtures contain this same pure
// helper. Run only the reviewed function, excluding the viewer and demo state.
function reviewPlan(group) {
  const source = fs.readFileSync('docs/visual/approved/' + group + '/source/navigation.js', 'utf8')
  const helper = source.match(/^function galleryPlan\(map\)\{[\s\S]*?^\}\n/m)[0]
  assert.equal(
    createHash('sha256').update(helper).digest('hex'),
    '849e71ec12369581012ef94a9e8098898ffadf98e763fcbc6f10571c0ff31df5'
  )
  return runInNewContext(helper + '\ngalleryPlan', { directions })
}
const plans = {
  Moonlit: reviewPlan('belfry-09a-v3'),
  Belfry: reviewPlan('belfry-09b-v1'),
  Kiln: reviewPlan('kiln-09c-v1'),
}
const fit = {},
  rejected = {},
  overflow = {},
  floorTotals = {},
  firstExamples = {}
const samples = 256
const stages = {
  F3: 'Flooded-Belfry',
  K3: 'Sunken-Kiln',
  H9: 'Windmill-Hills',
  C4: 'Riverside-Plaza',
  W18: 'Autumn-Weir',
  W17: 'Ferry-Crossing',
  E7: 'Ember-Foundry',
}
const themes = Object.fromEntries(
  Object.entries(stages).map(([id, t]) => [
    id,
    {
      theme: t,
      player: portraitColors(t),
      enemy: portraitColors(t, true),
      jewels: panelPalette(t).jewels,
    },
  ])
)
const records = JSON.parse(fs.readFileSync('docs/visual/approved/formations-06c-v6/assignments.json'))
const stageCount = {},
  roles = {},
  sites = {},
  goals = {},
  depths = {},
  modes = {},
  encounters = {},
  seen = {},
  palettes = {},
  crossings = {},
  dungeons = {},
  actors = {},
  landmarks = new Set()
const inc = (dict, id) => (dict[id] = (dict[id] || 0) + 1)
let floors = 0,
  gated = 0,
  dry = 0,
  blockedValve = 0,
  dryKey = 0,
  unreachable = 0,
  merchants = 0,
  saves = 0,
  bosses = 0,
  encountersChecked = 0
const hits = { towns: new Set(), traders: new Set(), players: new Set() }
const shape = (f) => f.family + (f.variant ? '/variant' : '')
const track = (a, who) => {
  assert(forms.some((f) => shape(f) === shape(a.form)))
  inc(seen, shape(a.form))
  inc(palettes, a.palette)
  inc(actors, who)
}
function battle(run) {
  encountersChecked++
  assert.equal(Object.keys(run.tiers).length, 1)
  for (const [id, look] of Object.entries(run.cast))
    if (id !== 'player') track(look, id === 'enemy0' ? 'Enemy' : 'Independent')
  if (run.contract.kind === 'Boss') {
    assert.equal(run.cast.enemy0.form.family, 'golem')
    bosses++
  }
}
// Geometry only. Compare reachable rooms and legal interaction cells before and
// after draining, ignoring mobile actors and all non-geometric prerequisites.
function scan(d, m, drained) {
  d.floors[d.level].drained = drained
  const reach = new Set([m.start])
  for (const p of reach)
    for (const step of directions) if (!reach.has(p + step) && walkable(d, p + step)) reach.add(p + step)
  return {
    rooms: m.rooms.filter((r) => reach.has(r.center)).length,
    sites: m.sites.filter((s) => [0, ...directions].some((step) => reach.has(s.pos + step))),
  }
}
for (let seed = 0; seed < samples; seed++) {
  const model = models[seed % models.length]
  const j = journey(seed, choices[seed % choices.length], { name: 'River', model })
  hits.players.add(model)
  assert.equal(j.looks.player.form.name, model)
  const towns = j.residents.flatMap((x) => Object.values(x))
  assert.equal(new Set([model, ...towns]).size, 7)
  for (const resident of towns) {
    assert(models.includes(resident))
    hits.towns.add(resident)
  }
  for (const choice of choices) {
    const draft = choice === j.choice ? j : journey(seed, choice, { name: 'River', model })
    for (const [id, look] of Object.entries(draft.looks)) if (id !== 'player') track(look, 'Independent')
  }
  if (seed < models.length) {
    const r = restore(encode(j))
    assert.deepEqual(r.identity, j.identity)
    assert.deepEqual(r.residents, j.residents)
    saves++
  }
  const map = area(j)
  const weir = map.sites.find((s) => s.name === 'Lantern Weir')
  const contexts = []
  for (const [idx, s] of map.sites.entries()) {
    inc(sites, s.type)
    if (s.type === 'vista') landmarks.add(s.name)
    if (s.type === 'enemy' || s.type === 'dungeon') {
      const id =
        s.type === 'dungeon'
          ? s.kiln
            ? 'K3'
            : 'F3'
          : s.stage === 'causeway'
            ? Math.abs(Y(s.pos) - Y(weir.pos)) <= 4
              ? 'W18'
              : 'W17'
            : { meadow: 'H9', forge: 'E7', bellwater: 'C4' }[s.stage]
      assert(id)
      inc(stageCount, id)
      contexts.push({ x: X(s.pos), y: Y(s.pos), id })
      if (s.type === 'enemy' && seed < 32) {
        const run = challenge(j, idx)
        assert.equal(run.stage, s.stage)
        battle(run)
      }
    }
    if (s.type !== 'dungeon') continue
    const trip = { ...j, place: 'world', visits: 0 }
    visit(trip, { type: 'enter', kiln: s.kiln })
    const d = trip.dungeon
    const scene = d.kiln ? 'Kiln' : d.moon ? 'Moonlit' : 'Belfry'
    inc(dungeons, scene)
    inc(goals, scene + '/' + d.goal)
    inc(depths, d.depth)
    const entered = new Set([model, ...towns])
    for (const [index, m] of d.maps.entries()) {
      floors++
      d.level = index
      for (const f of m.sites) {
        inc(roles, f.kind)
        if (f.kind === 'merchant') {
          assert(models.includes(f.model) && !entered.has(f.model))
          entered.add(f.model)
          hits.traders.add(f.model)
          merchants++
        }
      }
      for (const e of m.spawns) {
        inc(modes, e.mood)
        inc(encounters, e.kind)
      }
      if (seed < 8 || (m.spawns.some((e) => e.guardian) && seed < 55)) {
        const k = m.spawns.findIndex((e) => e.guardian)
        const run = opponent(trip, Math.max(0, k))
        battle(run)
        assert.equal(!!run.belfry.kiln, !!s.kiln)
      }
      inc(floorTotals, scene)
      try {
        plans[scene](m)
        inc(fit, scene)
      } catch (e) {
        if (e.message !== 'No isolated treasure room with dry access to the wheel') throw e
        inc(rejected, scene)
        firstExamples[scene] ??= { seed, floor: index + 1 }
      }
      // Conservative camera check: even a room centre must fit the backdrop.
      // Terrain uses +192/+256 offsets (+128/+256 in moonlight). Player at 340,348.
      const [w, dx] = d.moon ? [3968, 128] : [4160, 192]
      if (
        m.rooms.some(({ center: p }) => {
          const x = X(p) * 64 + 32 + dx - 340,
            y = Y(p) * 64 + 32 + 256 - 348
          return x < 0 || y < 0 || x + 680 > w || y + 540 > 2304
        })
      )
        inc(overflow, scene)
      inc(crossings, m.flood.size ? 'water' : 'dry')
      const a = scan(d, m, false),
        b = scan(d, m, true)
      d.floors[index].drained = false
      if (a.rooms < b.rooms || a.sites.length < b.sites.length) gated++
      if (a.rooms === m.rooms.length && a.sites.length === m.sites.length) dry++
      if (!a.sites.some((x) => x.kind === 'valve')) blockedValve++
      if (a.sites.some((x) => x.kind === 'key')) dryKey++
      if (b.rooms < m.rooms.length || b.sites.length < m.sites.length) unreachable++
    }
  }
  const match = records.examples.find((r) => r.seed === seed)
  if (match)
    assert.deepEqual(
      contexts,
      match.records.map(({ x, y, id }) => ({ x, y, id }))
    )
}
assert.deepEqual(stageCount, records.summary.assignments)
assert.deepEqual(Object.keys(roles).sort(), Object.keys(siteLabels).sort())
assert.deepEqual(Object.keys(modes).sort(), [...moods].sort())
const evolution = forms
  .filter((f) => f.pool !== 'enemy' && !f.variant)
  .map((f) => {
    const next = nextLook(appearance(f, 0, 'Test'))
    return { from: f.family, to: shape(next.form), palette: next.palette }
  })
for (const f of forms) assert.ok(seen[shape(f)], 'Not sampled: ' + shape(f))
const probes = {
  samples,
  builds: samples * choices.length,
  stageCount,
  sites,
  landmarks: [...landmarks],
  dungeons,
  goals,
  depths,
  floors,
  roles,
  modes,
  encounters,
  reviewGeometry: { floorTotals, fit, rejected, overflow, firstExamples },
  crossings,
  gated,
  dry,
  blockedValve,
  dryKey,
  unreachable,
  merchants,
  saves,
  bosses,
  encountersChecked,
  actors,
  seen,
  palettes,
  distinctModels: Object.fromEntries(Object.entries(hits).map(([key, set]) => [key, set.size])),
}
process.stdout.write(
  JSON.stringify(
    { states, models, forms, sourceGridOrigins, nativePixels, themes, evolution, probes },
    null,
    2
  ) + '\n'
)

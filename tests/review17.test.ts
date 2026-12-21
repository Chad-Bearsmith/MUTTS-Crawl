import test from 'node:test'
import assert from 'node:assert/strict'
import { encode, restore, advance, valleyGenerator } from '../src/journey/journey.ts'
import { valleyJourney as journey } from '../scripts/valley-fixture.ts'
import { generateBuild, draft, plans } from '../src/rules/starters.ts'
import { generateEnemy, enemyPlans, enemyPlan } from '../src/rules/enemy.ts'
import { encounter } from '../src/rules/encounter.ts'
import { compile, stream } from '../src/rules/construction.ts'
import { unit } from '../src/rules/runtime.ts'
import { decision, member } from '../src/encounters/decisions.ts'
import { picked } from '../src/encounters/removals.ts'
import { startContract, exportRun, importRun, play } from '../src/encounters/run.ts'
import { stepCombat, previewUse } from '../src/rules/combat.ts'
import type { Condition } from '../src/rules/conditions.ts'
import { visit, use } from '../scripts/play-route.ts'
import { here } from '../src/dungeon/explore.ts'
import { opponentTier } from '../src/encounters/scaling.ts'
import { opponent } from '../src/dungeon/expedition.ts'

// Review 16.5 approval. Canonical drafts on either side of
// the expansion are pinned independently of whichever save was opened last.
test('Review 17 · retain both pools, generators and replay identities', () => {
  assert.equal(plans.length, 64)
  assert.equal(enemyPlans.length, 64)
  assert.deepEqual(
    draft(0, true).map((c) => c.plan),
    ['Briar Knight', 'Borrowed Hours', 'Orchard Keeper']
  )
  assert.deepEqual(
    draft(0).map((c) => c.plan),
    ['Glass Diver', 'Salt Skater', 'Rook Keeper']
  )
  const raw = JSON.stringify({
    version: 'journey-v17',
    generator: 'bellwater-5',
    seed: 0,
    choice: 0,
    identity: { name: 'Moss', model: 'Rowan' },
    history: [],
  })
  const legacy = restore(raw),
    current = journey(0, 0)
  assert.equal(JSON.parse(encode(current)).generator, valleyGenerator)
  assert.equal(encode(legacy), raw)
  assert.notDeepEqual(current.party.build, legacy.party.build)
  assert.deepEqual(legacy.party.build, generateBuild(0, 0, true))
  assert.throws(() => restore(raw.replace('bellwater-5', 'unknown')))
  assert.throws(() => restore(raw.replace('journey-v17', 'journey-v16')))
  for (const j of [current, legacy]) {
    const town = restore(encode(j))
    const field = visit(town, 8)
    assert.equal(field.battle!.contract.legacy, j.legacy)
    const played = advance(field, { type: 'pick', index: 0 })
    assert.deepEqual(restore(encode(played)), played)
    assert.throws(() =>
      restore(encode(played).replace('"index":0}', '"index":{"index":0,"remove":[0]}}'))
    )
    const d = visit(town, 2)
    const index = here(d.dungeon!).spawns.findIndex((e) => !e.rival)
    assert(index >= 0)
    const r = opponent(d, index)
    assert.equal(r.contract.legacy, j.legacy)
    assert.deepEqual(restore(encode(d)), d)
    assert.equal(advance(use(d, 0), { type: 'explore', native: true }).legacy, j.legacy)
  }
  const file = JSON.stringify({
    version: 'encounters-v11',
    seed: 0,
    choice: 0,
    kind: 'Skirmish',
    picks: [],
  })
  let run = importRun(file)
  assert.equal(exportRun(run), file)
  for (let i = 0; i < 3 && run.next.options.length; i++) run = play(run, 0)
  assert.deepEqual(importRun(exportRun(run)), run)
  assert.notDeepEqual(run.combat.player, current.party.build)
  assert.notDeepEqual(generateEnemy(0), generateEnemy(0, 'Basic Foe', undefined, true))
})

// SRD 35, Unique Tags → Multiremoval. All choices are optional, named
// matches automatic, and a delayed declaration locks decisions only once.
function arena(enemyTurn = false, area = false, named = false) {
  const c = startContract({ seed: 7, kind: 'Skirmish', choice: 1 }).combat
  const tags = [
    'function.action',
    'effect.attack',
    'damage.fire',
    'effect.remove-boon',
    'unique.multiremoval',
    'range.any',
  ]
  const skill = compile('Wash', 200, [
    ...tags.map((id) => ({ id })),
    ...(named ? [{ id: 'effect.remove-specific', x: 'Hidden' }] : []),
    ...(area ? [{ id: 'unique.explosive-n', n: 1 }] : enemyTurn ? [] : [{ id: 'unique.delay' }]),
  ])
  const actors = ['player', 'enemy0'].map((id) =>
    unit(
      {
        id,
        zone: 1,
        damage: 0,
        threshold: 200,
        allied: id === 'player',
        conditions: [],
        defeated: false,
      },
      3,
      [skill]
    )
  )
  c.state = encounter(actors, { active: enemyTurn ? 'enemy0' : 'player', round: 2, turn: 1 }, 27)
  c.stage = 'turn'
  return c
}
function add(n: number): Condition[] {
  return Array.from({ length: n }, (_, i) => ({
    kind: 'Boon',
    label: 'Z',
    x: 'Test ' + i,
    magnitude: 10,
  }))
}
test('Multiremoval · large targets, every subset, empty, invalid, automated opposition', () => {
  const c = arena()
  const foe = member(c, 'enemy0')
  foe.conditions.push(
    ...add(128),
    { kind: 'Boon', label: 'Hidden', permanent: true, magnitude: 10 },
    { kind: 'Boon', label: 'Boost', environment: true, magnitude: 10 }
  )
  const before = structuredClone(c)
  const d = decision(c)
  const i = d.options.findIndex(
    (o) => o.target === foe.id && o.cmd.type === 'use' && !o.cmd.choice.delayUntil
  )
  assert(i >= 0)
  assert.equal(d.options[i].removals?.length, 128)
  assert(d.options.length < 30)
  for (const remove of [[], [0], [1, 9, 95, 127], Array.from({ length: 128 }, (_, i) => i)]) {
    const { cmd } = picked(d.options, { index: i, remove })
    assert(cmd.type === 'use')
    assert.equal(cmd.choice.remove?.enemy0?.length ?? 0, remove.length)
    stepCombat(c, cmd)
  }
  for (const remove of [[-1], [0, 0], [128], [0.5], [6, 4]])
    assert.throws(() => picked(d.options, { index: i, remove }))
  assert.throws(() => picked(d.options, { index: d.options.length - 1, remove: [0] }))
  assert.deepEqual(c, before)
  const ai = arena(true)
  member(ai, 'player').conditions.push(...add(128))
  const act = decision(ai).auto
  assert(act?.type === 'use')
  assert.equal(act.choice.remove?.player.length, 128)
  stepCombat(ai, act)
})
test('Multiremoval · locked explosion distinguishes targets, no selections required', () => {
  const c = arena(false, true)
  for (const u of c.state.field) u.conditions.push(...add(40))
  const d = decision(c)
  const index = d.options.findIndex((o) => o.removals?.length === 80)
  assert(index >= 0)
  const { cmd } = picked(d.options, { index, remove: [0, 41] })
  assert(cmd.type === 'use')
  assert.equal(cmd.choice.remove?.player[0].name, 'Test 0')
  assert.equal(cmd.choice.remove?.enemy0[0].name, 'Test 1')
  stepCombat(c, cmd)
  stepCombat(c, picked(d.options, { index, remove: [] }).cmd)
})
test('Multiremoval · deferred release uses current pool and never rerolls or repays', () => {
  const c = arena()
  const hold = decision(c).options.find(
    (o) =>
      o.cmd.type === 'use' && o.cmd.choice.deferTargets && o.cmd.choice.delayUntil?.type === 'indefinite'
  )
  assert(hold && !hold.removals)
  let held = stepCombat(c, hold.cmd)
  if (held.critical)
    held = stepCombat(held, {
      type: 'critical',
      effect: held.critical.roll.degrees >= 0 ? 'double' : 'own',
    })
  member(held, 'enemy0').conditions.push(...add(64))
  const d = decision(held)
  const i = d.options.findIndex((o) => o.cmd.type === 'release' && o.target === 'enemy0')
  assert(i >= 0)
  assert.equal(d.options[i].removals?.length, 64)
  for (const remove of [[], [2, 8]]) {
    const next = stepCombat(held, picked(d.options, { index: i, remove }).cmd)
    assert.equal(next.state.rng, held.state.rng)
    assert.equal(member(next, 'player').ap, member(held, 'player').ap)
    assert.equal(
      next.state.stack.at(-1)?.event.effects.filter((e) => e.kind === 'Remove').length,
      remove.length
    )
  }
})

test('Review 17 · all 64 standard plans reach both final tiers, including Kiln and Molting', () => {
  const seen = [new Set<string>(), new Set<string>()]
  const r = stream(170064)
  for (let i = 0; i < 8192; i++) {
    const draw = r.draw(2 ** 32)
    const final = opponentTier(draw, 200, 'final')
    assert(['Heroic Boss', 'Heroic Elite'].includes(final))
    seen[Number(final === 'Heroic Boss')].add(enemyPlan(stream(draw).draw(2 ** 32)))
  }
  for (const plans of seen) assert.deepEqual(plans, new Set(enemyPlans))
})

test('Multiremoval · named matches stay automatic, even on skip', () => {
  const c = arena(false, false, true)
  member(c, 'enemy0').conditions.push(...add(2), { kind: 'Boon', label: 'Hidden', magnitude: 10 })
  const { options } = decision(c)
  const index = options.findIndex((o) => o.target === 'enemy0' && o.removals)
  assert(index >= 0)
  assert.deepEqual(
    options[index].removals?.map((x) => x.name),
    ['Test 0', 'Test 1']
  )
  for (const remove of [[], [1]]) {
    const { cmd } = picked(options, { index, remove })
    assert(cmd.type === 'use')
    const matches = previewUse(c, cmd).parts.flatMap((p) =>
      p.effects.flatMap(({ effect: e }) => (e.kind === 'Remove' ? [e.selected.name] : []))
    )
    assert.deepEqual(matches, remove.length ? ['Hidden', 'Test 1'] : ['Hidden'])
  }
})

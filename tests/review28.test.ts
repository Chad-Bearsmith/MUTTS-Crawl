// SRD 35 · Targeting, Remove, Multiremoval and Delayed Skills. The Crawl
// ruling keeps flexible choices optional, including on delayed release.
import test from 'node:test'
import assert from 'node:assert/strict'
import { visit } from '../scripts/play-route.ts'
import { advance, encode, restore } from '../src/journey/journey.ts'
import { valleyJourney as journey } from '../scripts/valley-fixture.ts'
import { decision, member } from '../src/encounters/decisions.ts'
import { picked, toggleRemoval } from '../src/encounters/removals.ts'
import { play, startContract } from '../src/encounters/run.ts'
import { previewUse, stepCombat } from '../src/rules/combat.ts'
import { compile } from '../src/rules/construction.ts'
import { closeTurn, declare, encounter, openTurn } from '../src/rules/encounter.ts'
import { unit } from '../src/rules/runtime.ts'
import type { Binding } from '../src/rules/library.ts'

function arena(mode = 'unique.multitarget-n', others: Binding[] = [], opponent = false) {
  const c = startContract({ seed: 7, kind: 'Skirmish', choice: 1 }).combat
  const p = compile('Wash', 300, [
    ...['function.action', 'effect.attack', 'damage.fire', 'effect.remove-boon', 'range.any'].map(
      (id) => ({ id })
    ),
    { id: mode, n: mode === 'unique.n-targets' ? 2 : 1 },
    ...others,
  ])
  const field = ['player', 'enemy0', 'enemy1'].map((id) =>
    unit(
      {
        id,
        allied: id === 'player',
        zone: id === 'player' ? 1 : 2,
        damage: 0,
        threshold: 1000,
        defeated: false,
        conditions: [],
      },
      3,
      [...c.player.universal, p]
    )
  )
  c.state = encounter(field, { active: opponent ? 'enemy0' : 'player', round: 3, turn: 1 }, 27)
  c.stage = 'turn'
  return c
}
function add(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    kind: 'Boon' as const,
    label: 'Z',
    x: 'Light ' + i,
    magnitude: 10,
  }))
}

for (const mode of ['unique.multitarget-n', 'unique.explosive-n', 'unique.n-targets']) {
  test(
    'Review 28 · ' + mode + ' stages conditions, respects actual recipients and supports skipping',
    () => {
      const c = arena(mode)
      const prior = decision(c).options
      for (const t of c.state.field) t.conditions.push(...add(64))
      const before = structuredClone(c)
      const { options } = decision(c)
      assert.equal(options.length, prior.length)
      assert(!prior.some((o) => o.removals))
      const index = options.findIndex(
        (o) => o.preview?.parts.length === 2 && o.preview.parts.every((p) => p.id !== 'player')
      )
      const o = options[index]
      assert.equal(o.removals?.length, 128)
      assert(o.limit && o.removals)
      const menu = { removals: o.removals, limit: o.limit }
      assert.deepEqual(toggleRemoval(menu, [0, 65], 2), [2, 65])
      assert.deepEqual(toggleRemoval(menu, [2, 65], 65), [2])
      for (const remove of [[], [5], [66], [5, 66]]) {
        const { cmd } = picked(options, { index, remove })
        assert(cmd.type === 'use')
        const parts = previewUse(c, cmd).parts
        assert.deepEqual(
          parts.map((t) => t.id),
          ['enemy0', 'enemy1']
        )
        assert.equal(
          parts.flatMap((t) => t.effects).filter((p) => p.effect.kind === 'Remove').length,
          remove.length
        )
        assert(parts.every((t) => t.effects.some((p) => p.effect.kind === 'Damage')))
        stepCombat(c, cmd)
      }
      for (const remove of [[0, 1], [64, 65], [64, 1], [3, 3], [-1], [128]])
        assert.throws(() => picked(options, { index, remove }))
      assert.deepEqual(c, before)
    }
  )
}

test('Review 28 · named matches stay automatic, typed and general capacity apply per recipient', () => {
  const c = arena('unique.multitarget-n', [
    { id: 'effect.remove-specific', x: 'Hidden' },
    { id: 'effect.remove' },
  ])
  for (const t of c.state.field.slice(1))
    t.conditions.push(
      { kind: 'Boon', label: 'Hidden', magnitude: 8 },
      ...add(3),
      { kind: 'Bane', label: 'Blind', magnitude: 6 },
      { kind: 'Bane', label: 'Immobile', magnitude: 5 },
      { kind: 'Boon', label: 'Regenerate', magnitude: 5, permanent: true }
    )
  const { options } = decision(c)
  const index = options.findIndex((o) => o.preview?.parts.length === 2)
  assert.equal(options[index].removals?.length, 10)
  for (const remove of [[], [0, 1], [1, 3, 5, 8]]) {
    const { cmd } = picked(options, { index, remove })
    assert(cmd.type === 'use')
    const parts = previewUse(c, cmd).parts
    const names = parts.flatMap((t) =>
      t.effects.flatMap(({ effect }) => (effect.kind === 'Remove' ? [effect.selected.name] : []))
    )
    assert.equal(names.filter((n) => n === 'Hidden').length, 2)
    assert.equal(names.length, remove.length + 2)
    stepCombat(c, cmd)
  }
  for (const remove of [
    [3, 4],
    [0, 1, 3],
    [5, 6, 7],
  ])
    assert.throws(() => picked(options, { index, remove }))
})

test('Review 28 · held attacks use conditions present at release without another payment or roll', () => {
  const c = arena('unique.multitarget-n', [{ id: 'unique.delay' }])
  const hold = decision(c).options.find(
    (o) =>
      o.cmd.type === 'use' && o.cmd.choice.deferTargets && o.cmd.choice.delayUntil?.type === 'indefinite'
  )
  assert(hold && !hold.removals)
  let held = stepCombat(c, hold.cmd)
  if (held.critical) held = stepCombat(held, { type: 'critical', effect: 'double' })
  for (const t of held.state.field.slice(1)) t.conditions.push(...add(4))
  const { options } = decision(held)
  const index = options.findIndex((o) => o.cmd.type === 'release' && o.cmd.choice?.targets.length === 2)
  assert.equal(options[index].removals?.length, 8)
  for (const remove of [[], [1], [0, 6]]) {
    const next = stepCombat(held, picked(options, { index, remove }).cmd)
    assert.equal(next.state.rng, held.state.rng)
    assert.equal(member(next, 'player').ap, member(held, 'player').ap)
    assert.equal(
      next.state.stack.at(-1)?.event.effects.filter((e) => e.kind === 'Remove').length,
      remove.length
    )
  }
  assert.throws(() => picked(options, { index, remove: [0, 1] }))
})

test('Review 28 · opposing Skills use helpful removals within each target’s capacity', () => {
  const c = arena('unique.multitarget-n', [], true)
  member(c, 'enemy1').zone = 1
  for (const t of c.state.field) t.conditions.push(...add(3))
  const cmd = decision(c).auto
  assert(cmd?.type === 'use')
  assert.deepEqual(Object.keys(cmd.choice.remove!), ['player'])
  assert.equal(cmd.choice.remove?.player.length, 1)
  stepCombat(c, cmd)
})

for (const [seed, k, add, site] of [
  [17, 2, 0, 9],
  [26, 0, 1, 8],
] as const) {
  test(
    'Review 28 · old and new Journey choices keep their exact meaning after Fusion, seed ' + seed,
    () => {
      let j = advance(journey(seed, k), {
        type: 'fuse',
        primary: { name: 'Pry Loose' },
        secondary: { name: 'Buy Time' },
      })
      j = advance(j, { type: 'upgrade', add })
      if (j.evolution) j = advance(j, { type: 'evolve', accept: false })
      j = advance(visit(j, site), { type: 'pick', index: 1 })
      const run = j.battle!
      const old = { ...run, next: decision(run.combat, true) }
      assert.equal(old.next.options.length, seed === 17 ? 22 : 17)
      const raw = JSON.parse(encode(j))
      for (const [index] of old.next.options.entries()) {
        const saved = JSON.stringify({ ...raw, history: [...raw.history, { type: 'pick', index }] })
        const got = restore(saved)
        assert.deepEqual(got.battle?.combat, play(old, index).combat)
        assert.equal(encode(got), saved)
      }
      const { options } = run.next
      const hit = options.findIndex((o) => o.removals?.[0].target === 'enemy0')
      assert.equal(hit, 1)
      for (const index of [
        hit,
        { index: hit, remove: [1] },
        options.findIndex((o) => o.cmd.type === 'end'),
        options.findIndex((o) => o.cmd.type === 'move'),
      ]) {
        const next = advance(j, { type: 'pick', index })
        assert.deepEqual(next.battle?.picks.at(-1), { targetsFirst: index })
        assert.deepEqual(restore(encode(next)), next)
        assert.deepEqual(next.battle?.combat, play(run, index).combat)
      }
      assert.throws(() => advance(j, { type: 'pick', index: { index: hit, remove: [0, 1] } }))
    }
  )
}

// SRD Delayed N · a single legal Zone still needs a prompt if removal is optional.
test('Review 28 · due Explosive with one Zone prompts for current matches only', () => {
  const c = arena('unique.explosive-n', [{ id: 'restriction.delayed-n', n: 1 }])
  declare(c.state, 'player', 'Wash', {
    targets: [],
    deferTargets: true,
    includeSelf: false,
    critical: 'double',
  })
  closeTurn(c.state)
  openTurn(c.state, 'player', 4)
  assert.equal(decision(c).auto?.type, 'resolve')
  member(c, 'enemy0').conditions.push(...add(2))
  const d = decision(c)
  assert.equal(d.options.length, 1)
  assert.equal(d.options[0].removals?.length, 2)
  const before = member(c, 'player').ap
  for (const remove of [[], [1]]) {
    const cmd = picked(d.options, { index: 0, remove }).cmd
    assert.equal(cmd.type, 'resolve')
    const next = stepCombat(c, cmd)
    assert.equal(next.state.rng, c.state.rng)
    assert.equal(member(next, 'player').ap, before)
    assert.equal(
      next.state.stack.at(-1)?.event.effects.filter((e) => e.kind === 'Remove').length,
      remove.length
    )
  }
})

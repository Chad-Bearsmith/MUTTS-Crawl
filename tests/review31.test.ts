import test from 'node:test'
import assert from 'node:assert/strict'
import type { Binding } from '../src/rules/library.ts'
import type { Environment } from '../src/rules/effects.ts'
import { compile, type Purchase } from '../src/rules/construction.ts'
import {
  encounter,
  declare,
  closeTurn,
  openTurn,
  syncEnvironment,
  targets,
  windowFor,
} from '../src/rules/encounter.ts'
import { unit, useSkill } from '../src/rules/runtime.ts'
import { stepCombat, previewUse } from '../src/rules/combat.ts'
import { decision, member } from '../src/encounters/decisions.ts'
import { picked } from '../src/encounters/removals.ts'
import { hazardRoll } from '../src/encounters/zoneHazards.ts'
import { hazard, removalValue } from '../src/encounters/terrain.ts'
import { deployment, moveScore } from '../src/encounters/tactics.ts'
import { startContract, play, replayPick } from '../src/encounters/run.ts'
import { party } from '../src/rules/party.ts'
import { generateBuild } from '../src/rules/starters.ts'
import { forecast } from '../src/encounters/journal.ts'

const source = 'Signal Drum'
const shared = (): Environment => ({
  interactable: true,
  zones: [2, 4],
  effects: [
    { label: 'Boost X', x: 'Attack', kind: 'Boon', magnitude: 5 },
    { label: 'Boost X', x: 'Defend', kind: 'Boon', magnitude: 5 },
  ],
})
const valve = (): Environment => ({
  interactable: true,
  zones: [2],
  effects: [
    { label: 'Blind', kind: 'Bane', magnitude: 10 },
    { label: 'Hidden', kind: 'Boon', magnitude: 10 },
  ],
})
const purchase = (name: string, ...tags: (Binding | string)[]) =>
  compile(
    name,
    200,
    tags.map((t) => (typeof t === 'string' ? { id: t } : t))
  )
const wash = (...extra: (Binding | string)[]) =>
  purchase('Wash', 'function.action', 'effect.remove', 'range.any', ...extra)
const attack = purchase('Shot', 'function.action', 'effect.attack', 'damage.fire', 'range.any')
function arena(skills: Purchase[] = [wash()], env = shared(), enemy = false) {
  const c = startContract({ seed: 7, choice: 1, kind: 'Skirmish' }).combat
  const field = ['player', 'enemy0'].map((id, i) =>
    unit(
      { id, allied: !i, zone: i ? 2 : 5, damage: 0, threshold: 500, defeated: false, conditions: [] },
      3,
      [...c.player.universal, ...skills]
    )
  )
  c.state = encounter(field, { active: enemy ? 'enemy0' : 'player', round: 3, turn: 1 }, 27, {
    [source]: env,
  })
  c.stage = 'turn'
  return c
}
test('31e · the second covered column grants range, once, to Remove-only Skills', () => {
  const c = arena([
    purchase('Near', 'function.action', 'effect.remove', 'range.distance-1'),
    attack,
    purchase('Mixed', 'function.action', 'effect.attack', 'effect.remove', 'damage.fire', 'range.any'),
  ])
  const before = structuredClone(c)
  const options = decision(c).options.filter((o) => o.target === source)
  assert.deepEqual(
    options.map((o) => o.skill?.name),
    ['Near']
  )
  assert.equal(options[0].removals?.length, 2)
  assert.deepEqual(c, before)
  assert.equal(c.state.field.length, 2)
  c.state.environments[source].zones = [2]
  syncEnvironment(c.state)
  assert(!decision(c).options.some((o) => o.target === source))
  c.state.environments[source] = { ...shared(), interactable: false }
  syncEnvironment(c.state)
  assert(!decision(c).options.some((o) => o.target === source))
})
test('31e · All Remove variants, typed slots, shared copies and empty selections', () => {
  for (const [b, expected] of [
    ['effect.remove', 2],
    ['effect.remove-boon', 1],
    ['effect.remove-bane', 1],
    [{ id: 'effect.remove-specific', x: 'Hidden' }, 0],
  ] as const) {
    const c = arena([purchase('Wash', 'function.action', b, 'range.any')], valve())
    const opts = decision(c).options
    const i = opts.findIndex((o) => o.target === source)
    assert(i >= 0)
    const option = opts[i]
    assert.equal(option.removals?.length ?? 0, expected)
    assert.equal(option.preview?.parts[0].effects.length, expected ? 0 : 1)
    assert(!opts.find((o) => o.target === 'enemy0')?.removals)
    if (expected) {
      for (const remove of [[], [0]]) {
        const { cmd } = picked(opts, { index: i, remove })
        assert(cmd.type === 'use')
        const preview = previewUse(c, cmd)
        assert.equal(preview.parts[0].effects.length, remove.length)
      }
      if (expected === 2) assert.throws(() => picked(opts, { index: i, remove: [0, 1] }))
    } else {
      const e = option.preview!.parts[0].effects[0].effect
      assert(e.kind === 'Remove' && e.selected.name === 'Hidden')
    }
  }
})
test('31e · area and Multiremoval include one shared source, no occupant copies', () => {
  for (const id of ['unique.explosive-n', 'unique.multitarget-n']) {
    const c = arena([wash({ id, n: 2 }, 'unique.multiremoval')])
    const options = decision(c).options
    const index = options.findIndex(
      (o) => o.cmd.type === 'use' && o.cmd.choice.zones?.join('') === '24' && o.removals
    )
    assert(index >= 0)
    assert.equal(options[index].removals?.length, 2)
    const { cmd } = picked(options, { index, remove: [0, 1] })
    assert(cmd.type === 'use')
    const preview = previewUse(c, cmd)
    assert.equal(preview.parts.filter((t) => t.id === source).length, 1)
    assert.equal(preview.parts.flatMap((p) => p.effects).length, 2)
  }
})
test('31e · held and due selection uses current source effects without new rolls or costs', () => {
  for (const delay of ['unique.delay', { id: 'restriction.delayed-n', n: 1 }]) {
    const c = arena([wash(delay)])
    const held = typeof delay === 'string'
    declare(c.state, 'player', 'Wash', {
      targets: [],
      deferTargets: true,
      ...(held ? { delayUntil: { type: 'indefinite' } } : {}),
      critical: 'double',
    })
    if (!held) {
      closeTurn(c.state)
      openTurn(c.state, 'player', 4)
    }
    c.state.environments[source].effects.shift()
    syncEnvironment(c.state)
    const { options } = decision(c)
    const index = options.findIndex(
      (o) => o.target === source && o.cmd.type === (held ? 'release' : 'resolve')
    )
    assert(index >= 0)
    assert.deepEqual(
      options[index].removals?.map((x) => x.name),
      ['Boost Defend']
    )
    for (const remove of [[], [0]]) {
      const next = stepCombat(c, picked(options, { index, remove }).cmd)
      assert.equal(next.state.rng, c.state.rng)
      assert.equal(member(next, 'player').ap, member(c, 'player').ap)
      assert.equal(next.state.stack.at(-1)!.event.effects.length, remove.length)
    }
    c.state.environments[source].effects = []
    syncEnvironment(c.state)
    assert(!decision(c).options.some((o) => o.target === source))
  }
})
test('31e · locked delay fizzles if a source was exhausted without retargeting', () => {
  const c = arena([wash('unique.delay')])
  declare(c.state, 'player', 'Wash', {
    targets: [source],
    remove: { [source]: [{ kind: 'Boon', name: 'Boost Attack' }] },
    delayUntil: { type: 'indefinite' },
    critical: 'double',
  })
  c.state.environments[source].effects = []
  syncEnvironment(c.state)
  const option = decision(c).options.find((o) => o.cmd.type === 'release')!
  const next = stepCombat(c, option.cmd)
  assert.equal(next.state.skills.length, 0)
  assert.equal(next.state.stack.length, 0)
  assert.equal(member(next, 'player').ap, member(c, 'player').ap)
})
test('31e · Automatic locks source matches including on delayed Reactions', () => {
  const clean = purchase(
    'Answer',
    'function.reaction',
    'trigger.on-remove',
    'effect.remove',
    'range.any',
    'restriction.automatic',
    'unique.innate',
    { id: 'restriction.delayed-n', n: 1 }
  )
  const c = arena([wash()])
  const u = member(c, 'enemy0')
  u.catalog.push({ purchase: clean, inherited: false, uses: { free: 0, count: 0, permanent: 0 } })
  declare(c.state, 'player', 'Wash', {
    targets: [source],
    remove: { [source]: [{ kind: 'Boon', name: 'Boost Defend' }] },
    critical: 'double',
  })
  const required = windowFor(c.state).required.find((x) => x.name === 'Answer')!
  const result = useSkill(targets(c.state), u, 'Answer', required.commands[0], 20, c.state.stack.at(-1))
  assert.equal(result.scheduled!.rolled.use.parts.find((x) => x.id === source)?.effects.length, 2)
  assert.equal(
    result.scheduled!.rolled.use.parts.find((x) => x.id === u.id),
    undefined
  )
})
test('31e · source reductions appear once in the real journal and replay identically', () => {
  const b = generateBuild(2, 0)
  b.skills.push(wash('unique.multiremoval'))
  const env = shared()
  const create = () =>
    startContract(
      { seed: 2, choice: 0, kind: 'Skirmish' },
      party(b, 2),
      undefined,
      undefined,
      undefined,
      { [source]: env }
    )
  const start = create()
  let run = play(
    start,
    start.next.options.findIndex((o) => o.cmd.type === 'deploy' && o.cmd.zone === 2)
  )
  const index = run.next.options.findIndex((o) => o.target === source)
  assert(index >= 0)
  run = play(run, { index, remove: [0, 1] })
  assert.equal(run.combat.state.environments[source].effects.length, 0)
  assert(!run.next.options.some((o) => o.target === source))
  assert(!run.combat.state.field.some((t) => t.conditions.some((x) => x.environment)))
  assert.equal(
    run.log.findLast((e) => e.title === 'Wash')?.changes.filter((x) => x.id === source).length,
    2
  )
  assert.equal(env.effects.length, 2)
  const replay = run.picks.reduce((s, p) => replayPick(s, p), create())
  assert.deepEqual(replay.combat, run.combat)
  assert.deepEqual(replay.log, run.log)
})
test('31e · forecast uses unmodified source Magnitudes and no occupant Hidden penalty', () => {
  const c = arena([wash()], valve())
  declare(c.state, 'player', 'Wash', {
    targets: [source],
    remove: { [source]: [{ kind: 'Bane', name: 'Blind' }] },
    critical: 'double',
  })
  assert.equal(forecast(c)[0].value, c.state.stack.at(-1)?.event.initial)
})
test('31e · Enemy values usable rolls and effective stacking, with no access to the opposing build', () => {
  const c = arena([attack], shared(), true)
  const u = member(c, 'enemy0')
  assert.equal(hazard(c, u, 4), -5)
  assert.equal(deployment(c, u, [4, 5]).zone, 4)
  u.conditions.push({ kind: 'Boon', label: 'Boost', magnitude: 20 })
  assert.equal(hazard(c, u, 4), 0)
  u.conditions.pop()
  c.state.environments[source].effects[0].x = 'Cold'
  assert.equal(hazard(c, u, 4), 0)
  c.state.environments[source].effects[0].x = 'Fire'
  assert.equal(hazard(c, u, 4), -5)
  u.conditions.push({ kind: 'Boon', label: 'Reduce Environmental Boon', magnitude: 5 })
  assert.equal(hazard(c, u, 4), 0)
  u.conditions.pop()
  const player = member(c, 'player')
  declare(c.state, 'enemy0', 'Shot', { targets: ['player'], critical: 'double' })
  Object.defineProperty(player, 'catalog', {
    get() {
      throw Error('read opposing purchases')
    },
  })
  assert.equal(removalValue(c, u, source, [{ kind: 'Boon', name: 'Boost Fire' }], 5), -5)
  assert(Number.isFinite(moveScore(c, 'player', 4)))
})
test('31e · Enemy removes a harmful effect on its side, not its own protection or an empty source', () => {
  const c = arena([wash()], valve(), true)
  const choice = decision(c).auto
  assert(choice?.type === 'use' && choice.choice.targets[0] === source)
  assert.deepEqual(choice.choice.remove?.[source], [{ kind: 'Bane', name: 'Blind' }])
  const ally = member(c, 'enemy0')
  const target = member(c, 'player')
  target.zone = 2
  syncEnvironment(c.state)
  assert.notEqual(decision(c).auto?.type, 'use')
  ally.zone = 5
  syncEnvironment(c.state)
  const denial = decision(c).auto
  assert(denial?.type === 'use' && denial.choice.remove?.[source]?.[0].name === 'Hidden')
  target.zone = 4
  syncEnvironment(c.state)
  assert.notEqual(decision(c).auto?.type, 'use')
})

test('31e · a legal step into range beats spending the turn stripping a shared Boost', () => {
  const fire = purchase('Shot', 'function.action', 'effect.attack', 'damage.fire', 'range.distance-1')
  const c = arena(
    [wash(), fire],
    {
      interactable: true,
      zones: [1, 3],
      effects: [{ label: 'Boost X', x: 'Attack', kind: 'Boon', magnitude: 10 }],
    },
    true
  )
  member(c, 'player').zone = 3
  member(c, 'enemy0').zone = 1
  syncEnvironment(c.state)
  const before = structuredClone(c)
  const cmd = decision(c).auto
  assert(cmd?.type === 'move' && cmd.zone === 2)
  assert.deepEqual(c, before)
  member(c, 'enemy0').zone = 2
  member(c, 'enemy0').ap = 1
  syncEnvironment(c.state)
  const shot = decision(c).auto
  assert(shot?.type === 'use' && shot.name === 'Shot')
})
test('31e · cooldown and charge gates, range, incoming damage, Regenerate and environmental resistance', () => {
  const shot = purchase(
    'Shot',
    'function.action',
    'effect.attack',
    'damage.fire',
    { id: 'unique.n-free', n: 1 },
    'range.distance-1',
    { id: 'restriction.charges', n: 4 },
    'restriction.cooldown-1'
  )
  const c = arena([shot], shared(), true)
  const t = member(c, 'enemy0')
  const uses = t.catalog.find((i) => i.purchase.name === 'Shot')!.uses
  assert.equal(hazard(c, t, 2), 0)
  assert.equal(hazard(c, t, 4), -5)
  uses.round = c.state.time.round
  assert.equal(hazard(c, t, 4), 0)
  delete uses.round
  uses.count = 4
  assert.equal(hazard(c, t, 4), 0)
  c.state.environments[source].effects = [{ kind: 'Boon', label: 'Regenerate', magnitude: 5 }]
  assert.equal(hazard(c, t, 2), 0)
  t.damage = 10
  assert(hazard(c, t, 2) < 0)
  c.state.environments[source].effects = [
    { kind: 'Bane', label: 'Recurring X', x: 'Fire', magnitude: 5 },
  ]
  assert(hazard(c, t, 2) > 0)
  t.conditions.push({ kind: 'Boon', label: 'Reduce Environmental Bane', magnitude: 5 })
  assert.equal(hazard(c, t, 2), 0)
})
test('31e · one source across a crowded column leaves room for the banner, icon and count', async () => {
  const { arrangeZone } = await import('../src/formation.ts')
  for (const zone of [1, 2, 3, 4, 5])
    for (let count = 1; count <= 8; count++) {
      const positions = arrangeZone(
        zone,
        Array.from({ length: count }, (_, id) => ({
          id,
          size: { width: 128, height: 128, airborne: true },
        }))
      )
      assert.equal(positions.size, count)
      for (const pos of positions.values()) assert(pos.y - 58 >= 48)
    }
})
test('31e · Enemy keeps a last AP shot instead of moving to improve its roll', () => {
  const c = arena(
    [attack],
    {
      ...shared(),
      zones: [3],
      effects: [{ kind: 'Boon', label: 'Boost X', x: 'Attack', magnitude: 10 }],
    },
    true
  )
  member(c, 'enemy0').ap = 1
  const next = decision(c).auto
  assert(next?.type === 'use' && next.name === 'Shot')
})

test('A pure hazard deters deployment and favors pushing a rival into it over standing in it', () => {
  const { effects } = hazardRoll('flue', () => 0)
  const c = arena([attack], { ...shared(), effects }, true)
  const u = member(c, 'enemy0')
  assert(hazard(c, u, 4) > hazard(c, u, 3))
  assert.equal(deployment(c, u, [3, 4]).zone, 3)
  assert(removalValue(c, u, source, [{ kind: 'Bane', name: 'Recurring Fire' }], 5) > 0)
  declare(c.state, 'enemy0', 'Shot', { targets: ['player'], critical: 'double' })
  assert(moveScore(c, 'player', 4) > moveScore(c, 'player', 3))
  assert(moveScore(c, 'enemy0', 4) < moveScore(c, 'enemy0', 3))
})

// Build Review 25. SRD 35 Skill Advancement, Wealth & Rewards, Reaction
// Skills, Skill Costs and Targeting. The designer confirmed funded credits.
import assert from 'node:assert/strict'
import test from 'node:test'
import { isDeepStrictEqual } from 'node:util'
import { decodeState, encodeState } from '../src/journey/direct.ts'
import { readFileSync } from 'node:fs'
import {
  journey,
  priorOfferGenerator,
  singleTagGenerator,
  advance,
  restore,
  encode,
} from '../src/journey/journey.ts'
import { item, otherBonus, bonus, drop } from '../src/journey/goods.ts'
import { stepParty } from '../src/rules/party.ts'
import { finished } from '../src/rules/combat.ts'
import { prepare } from '../src/rules/runtime.ts'
import { kitContext, definitions, variants } from '../src/rules/earnedBindings.ts'
import { useful } from '../src/rules/opportunities.ts'
import { stream } from '../src/rules/construction.ts'
import { labelOf } from '../src/rules/bindings.ts'
import { visit } from '../scripts/play-route.ts'
import { pick } from '../scripts/policy.ts'

const review = (seed: number) =>
  journey(seed, (seed % 3) as 0 | 1 | 2, undefined, undefined, singleTagGenerator)
function menu(seed: number, name: string, rng: number, independent?: string) {
  const skill = { name, independent }
  const trained = stepParty(review(seed).party, { type: 'training', train: [skill] })
  const m = stepParty({ ...trained, rng }, { type: 'improve', skill })
  assert.equal(m.pending?.choices.length, 3)
  return m
}
function accept(m: ReturnType<typeof menu>, id: string) {
  const a = m.pending!
  const add = a.choices.findIndex((b) => b.id === id)
  assert(add >= 0, id)
  const remove = a.exchanges?.[add] ?? undefined
  if (remove !== undefined) assert.throws(() => stepParty(m, { type: 'upgrade', add }), /exchange/)
  return stepParty(m, { type: 'upgrade', add, remove })
}
const jam = 'Jam the Gear'
test('Review 25 · funded and ordinary Restrictions use the existing purchase rules', () => {
  const m = menu(36, jam, 28)
  const skill = m.pending!.skill
  const keep = item(stepParty(m, { type: 'upgrade' }), skill)
  const paid = item(accept(m, 'restriction.cooldown-1'), skill)
  assert.equal(paid.points, keep.points)
  assert.equal(paid.total, keep.total! + 10)
  const s = review(36).party
  const added = item(
    stepParty(s, { type: 'awardTag', skill, tag: { id: 'restriction.cooldown-1' } }),
    skill
  )
  assert.deepEqual([added.points, added.total], [110, 60])
  const table = { ...drop(36, 1), kind: 'Tag' as const }
  const first = bonus(s, table)!
  const second = otherBonus(s, table, first)!
  assert(first.type === 'awardTag' && second.type === 'awardTag')
  assert.notDeepEqual(first, second)
  assert.deepEqual(bonus(s, table), first)
  assert.deepEqual(otherBonus(s, table, first), second)
})

test('Review 25 · Unlucky is optional on all three routes and applies Disadvantage', () => {
  const s = review(36).party
  const id = 'restriction.unlucky'
  const reward = bonus(s, { relief: false, kind: 'Tag', tier: 'Basic Foe', seed: 13 })
  assert(reward?.type === 'awardTag' && reward.tag.id === id)
  const before = item(s, reward.skill)
  const funded = item(stepParty(s, reward), reward.skill)
  assert(funded.labels.includes('Unlucky'))
  assert.equal(funded.points, before.points + 15)
  assert.equal(funded.total, before.total! + 30)

  const primary = { name: jam }
  const fusion = stepParty(
    { ...s, rng: 99 },
    { type: 'fuse', primary, secondary: { name: 'Mill Race' } }
  )
  const improvement = menu(36, jam, 20)
  for (const m of [improvement, fusion]) {
    const kept = item(stepParty(m, { type: 'upgrade' }), primary)
    const changed = item(accept(m, id), primary)
    assert(!kept.labels.includes('Unlucky') && changed.labels.includes('Unlucky'))
    assert.equal(changed.points, kept.points)
    assert.equal(changed.total, kept.total! + 15)
  }
  const [user] = accept(improvement, id).field
  user.ap = 2
  user.zone = 1
  const foe = { ...structuredClone(user), id: 'foe', allied: false, conditions: [] }
  const roll = () =>
    prepare([user, foe], user, jam, {
      active: user.id,
      turn: 1,
      round: 1,
      targets: [foe.id],
    }).mode
  assert.equal(roll(), 'ordinary') // Fortune Electric offsets Disadvantage.
  user.conditions = []
  assert.equal(roll(), 'disadvantage')
  const skill = item(s, primary)
  const ctx = kitContext(s, primary, skill)
  assert(!useful(ctx, [...skill.bindings, { id: 'unique.lucky' }], { id }))
  assert(useful(ctx, skill.bindings, { id }))
})

test('Review 25 · a rolled targeting Upgrade reaches the actual recipients with the original Damage type', () => {
  for (const [rng, id] of [
    [4, 'unique.n-targets'],
    [0, 'unique.multitarget-n'],
    [12, 'unique.explosive-n'],
  ] as const) {
    const m = menu(36, jam, rng)
    const s = accept(m, id)
    const [u] = s.field
    u.zone = 1
    u.ap = 2
    const foes = ['one', 'two'].map((id, i) => ({
      ...structuredClone(u),
      id,
      zone: rng === 4 ? i + 2 : 2,
      conditions: [],
      allied: false,
    }))
    const friend = { ...structuredClone(u), id: 'friend', zone: 2 }
    const field = [u, friend, ...foes]
    const targets = foes.map((q) => q.id)
    const area = id !== 'unique.n-targets'
    const explode = id === 'unique.explosive-n'
    const { use, cost } = prepare(field, u, jam, {
      active: u.id,
      turn: 1,
      round: 1,
      targets: explode ? [] : targets,
      zones: area ? [2] : undefined,
      includeSelf: explode ? false : undefined,
    })
    assert.deepEqual(
      use.parts.map((t) => t.id),
      explode ? ['friend', ...targets] : targets
    )
    for (const part of use.parts)
      assert.deepEqual(part.effects[0].effect, { kind: 'Damage', label: 'Electric' })
    assert.equal(cost.required, 1)
    assert.equal(u.ap, 2)
  }
})

test('Review 25 · a real Reaction window, a changed recipient and a mandatory exchange', () => {
  const wall = menu(171, 'Sea Wall', 13, 'Crest')
  const n = accept(wall, 'unique.interpose')
  const [u, crest] = n.field
  u.zone = crest.zone = 1
  u.ap = 1
  crest.ap = 0
  const parent = {
    use: { source: 'opponent', tags: ['Attack'], parts: [], penalty: 0 },
    adjustments: new Map(),
    critical: false,
    skill: 'Strike',
    used: [],
    innateEdges: [],
    event: {
      kind: 'Action' as const,
      tags: ['Attack'],
      effects: [],
      source: 'opponent',
      targets: [u.id],
      initial: 44,
    },
  }
  const a = prepare(
    n.field,
    crest,
    'Sea Wall',
    { active: 'opponent', turn: 1, round: 1, interpose: true, targets: [u.id], free: true },
    parent
  )
  assert.equal(a.use.redirect, u.id)
  const shell = menu(20, 'Silver Back', 6)
  const innate = item(accept(shell, 'unique.innate'), shell.pending!.skill)
  assert(innate.labels.includes('Innate') && !innate.labels.includes('1 Free'))
  assert(item(stepParty(shell, { type: 'upgrade' }), shell.pending!.skill).labels.includes('1 Free'))
})

test('Review 25 · no duplicate credit, unsupported choice, dead timing or invented resource', () => {
  assert.equal(definitions.length, 171)
  const s = review(36).party
  const p = item(s, { name: 'Flywheel' })
  const k = kitContext(s, { name: p.name }, p)
  for (const id of [
    'restriction.if-targeted',
    'restriction.if-not-targeted',
    'restriction.if-success',
    'restriction.if-failure',
    'restriction.cooldown-2',
    'trigger.on-bane',
    'effect.support',
    'unique.versatile',
    'restriction.delayed-n',
  ])
    assert(!useful(k, p.bindings, { id }), id)
  const skill = item(s, { name: jam })
  const ctx = kitContext(s, { name: jam }, skill)
  assert(!useful(ctx, skill.bindings, { id: 'bane.control' }))
  assert.deepEqual(variants('bane.z-bane', ctx, stream(2)), [])
  // Millwright has no second offensive setup. Its own Boosts and
  // Momentum cannot be assumed present on the opposing side.
  assert.deepEqual(variants('restriction.if-target-x', ctx, stream(2)), [])
  const source = item(s, { name: 'Trip the Brake' })
  const mine = kitContext(s, { name: source.name }, source)
  assert(
    variants('restriction.if-target-x', mine, stream(2)).some((b) => labelOf(b) === 'If Target Momentum')
  )
  assert(variants('restriction.use-n-x', ctx, stream(2)).some((b) => labelOf(b) === 'Use 1 Momentum'))
  const fresh = menu(36, jam, 26)
  const [user] = accept(fresh, 'unique.n-free').field
  user.ap = 0
  user.zone = 1
  const enemy = { ...structuredClone(user), id: 'foe', allied: false, conditions: [] }
  const cast = () =>
    prepare([user, enemy], user, jam, {
      active: user.id,
      turn: 1,
      round: 1,
      targets: [enemy.id],
      free: true,
    })
  const first = cast()
  assert.equal(first.cost.required, 0)
  first.uses.free = 1
  assert.throws(cast, /free uses/)
})

test('Review 25 · earned funding, both alternatives and decline survive Journey resume', () => {
  let j = visit(review(6), 8)
  while (!finished(j.battle!.combat)) {
    const b = j.battle!
    assert(b.picks.length < 150)
    j = advance(j, { type: 'pick', index: b.next.options.indexOf(pick(b)) })
  }
  j = advance(j, { type: 'finish' })
  assert(j.offer?.type === 'awardTag' && j.otherOffers?.length === 1)
  assert(isDeepStrictEqual(restore(encode(j)), j))
  for (const cmd of [{ accept: false }, { accept: true }, { accept: true, alternate: true }] as const) {
    const n = advance(j, { type: 'reward', ...cmd })
    assert(isDeepStrictEqual(restore(encode(n)), n))
    if (!cmd.accept) assert.deepEqual(n.party, j.party)
    assert.throws(() => advance(n, { type: 'reward', accept: true }))
  }
})

test('Review 25 · Fusion previews, exchanges and historical choice indices replay exactly', () => {
  for (const seed of [23, 36]) {
    const text = readFileSync('tests/fixtures/journey-' + seed + '.json', 'utf8').trim()
    assert(encodeState(decodeState(text)) === text)
  }
  const released = journey(36, 0, undefined, undefined, priorOfferGenerator)
  const next = review(36)
  assert.equal(JSON.parse(encode(released)).generator, priorOfferGenerator)
  assert.equal(JSON.parse(encode(next)).generator, singleTagGenerator)
  assert.deepEqual(next.world, released.world)
  assert.deepEqual(next.party.build, released.party.build)
  for (const j of [released, next]) {
    const f = advance(j, { type: 'fuse', primary: { name: jam }, secondary: { name: 'Mill Race' } })
    assert.equal(f.party.pending?.choices.length, 3)
    assert(isDeepStrictEqual(restore(encode(f)), f))
    for (const add of [undefined, 0, 1, 2]) {
      const remove = add === undefined ? undefined : (f.party.pending!.exchanges?.[add] ?? undefined)
      const n = advance(f, {
        type: 'upgrade',
        ...(add === undefined ? {} : { add }),
        ...(remove === undefined ? {} : { remove }),
      })
      assert(isDeepStrictEqual(restore(encode(n)), n))
    }
  }
})

test('Review 25 · optional removal cannot erase the only Restriction from an Ignore offer', () => {
  const m = menu(20, 'Slip the Surface', 27)
  const { skill, choices } = m.pending!
  const add = choices.findIndex((b) => b.id === 'unique.ignore')
  const remove = item(m, skill).bindings.findIndex((b) => b.id === 'restriction.cooldown-1')
  assert(add >= 0 && remove > 0)
  assert.throws(() => stepParty(m, { type: 'upgrade', add, remove }), /prevents/)
  const retained = item(stepParty(m, { type: 'upgrade', add }), skill)
  assert(retained.labels.includes('Ignore') && retained.labels.includes('Cooldown 1'))
  const omitted = item(stepParty(m, { type: 'upgrade', remove }), skill)
  assert(!omitted.labels.includes('Cooldown 1'))
})

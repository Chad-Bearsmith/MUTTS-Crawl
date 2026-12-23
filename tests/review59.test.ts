// SRD 42 Reaction, Opposition, Unique and Restriction Tags.
import { begin } from '../src/encounters/run.ts'
import { encounterKind } from '../src/encounters/scaling.ts'
import {
  journey,
  encode,
  restore,
  generatorOf,
  growthGenerator,
  currentGenerator,
} from '../src/journey/journey.ts'
import { encodeState, decodeState } from '../src/journey/direct.ts'
import { stream } from '../src/rules/construction.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { generateProgressiveEnemy as previous } from '../src/rules/archetypes/progression.ts'
import { generateDefendedEnemy } from '../src/rules/archetypes/defenses.ts'
import { rolledUse } from '../src/rules/resolution.ts'
import { lookup } from '../src/rules/library.ts'
import { type EnemyPackage, enemyPackages, budget } from '../src/rules/creation.ts'
import { funding } from '../src/rules/packages.ts'
import { members } from '../src/rules/combat.ts'
import { unit, prepare, automatic } from '../src/rules/runtime.ts'
import { blockedByDamage, payUse } from '../src/rules/declaration.ts'
import { type Purchase } from '../src/rules/construction.ts'
import { checkDistinctChoices, hasDamagePlan } from '../src/rules/buildPolicy.ts'

const build = (seed: number, tier: EnemyPackage = 'Mythic Boss') => generateDefendedEnemy(seed, tier)
const shield = (s: Purchase) => s.labels.includes('Defend')
const source = unit(
  { id: 'player', allied: true, zone: 2, damage: 0, threshold: 300, defeated: false, conditions: [] },
  5,
  []
)
const time = { active: 'player', round: 1, turn: 1 }
function frame(initial = 40) {
  return rolledUse(
    {
      source: 'player',
      penalty: 0,
      parts: [{ id: 'enemy0', effects: [{ effect: { kind: 'Damage', label: 'Fire' } }] }],
      tags: ['Action', 'Attack', 'Fire', 'Any'],
    },
    'test',
    { degrees: initial, critical: false }
  )
}

test('Review 59 • funded by existing purchases with fixed offense and weaknesses', () => {
  for (const seed of [1363023822, 1041835742, 1765574983, 2093869448, 2784373061, 1831548528]) {
    for (const tier of enemyPackages) {
      const b = build(seed, tier),
        current = previous(seed, tier)
      if (budget(tier).limit <= 125) assert.deepEqual(b, current)
      assert.deepEqual(b, build(seed, tier))
      assert.deepEqual(b.universal, current.universal)
      const fixed = (s: Purchase) => s.fn === 'Flaw' || s.labels.includes('Attack')
      assert.deepEqual(b.skills.filter(fixed), current.skills.filter(fixed))
      checkDistinctChoices(b)
      assert(hasDamagePlan(b, 'enemy'))
      assert.deepEqual(funding(tier, b).left, funding(tier, current).left)
    }
  }
  assert.equal(build(1831548528).skills.some(shield), false)
})

test('Review 59 • the second guard has a distinct wound window, including exact boundaries', () => {
  for (const seed of [1363023822, 1041835742, 236133410]) {
    const gs = build(seed).skills.filter(shield)
    assert.equal(gs.length, 2)
    assert(gs.every((s) => !s.labels.includes('Automatic')))
    const count = [0, 0]
    for (let value = 0; value < 1000; value++) {
      const allowed = gs.map((g) =>
        g.bindings.every((b) => !blockedByDamage(lookup(b.id).label, value, 1000, false, b.n))
      )
      assert(!allowed.every(Boolean))
      for (let i = 0; i < 2; i++) if (allowed[i]) count[i]++
    }
    assert(count.every((n) => n > 0))
  }
})

test('Review 59 • automatic shell protects against a fresh hit without forcing a miss or spending AP', () => {
  const [u] = members('enemy0', build(1195564361), false)
  u.zone = 3
  const field = [source, u]
  const name = 'Rinse Shell'
  assert.equal(u.ap, 0)
  assert.equal(automatic(field, frame(-1), time).length, 0)
  for (let i = 0; i < 2; i++) {
    const parent = frame()
    const required = automatic(field, parent, time).find((r) => r.name === name)
    assert(required)
    const t = prepare(field, u, name, required.commands[0], parent)
    assert.equal(payUse(t.cost, t.uses, u), 0)
  }
  assert.equal(u.ap, 0)
})

test('Review 59 • preserve the charge ceiling and Boon expenditure, leave movement voluntary', () => {
  const [u] = members('enemy0', build(2784373061), false)
  u.zone = 3
  const guard = u.catalog.find((s) => shield(s.purchase))!.purchase
  assert(guard.labels.includes('Innate'))
  assert(!guard.labels.includes('Automatic'))
  const use = () =>
    prepare([source, u], u, guard.name, { ...time, free: true, targets: [u.id] }, frame())
  for (let i = 0; i < 6; i++) {
    const t = use()
    assert.equal(payUse(t.cost, t.uses, u), 0)
  }
  assert.throws(use, /No Charges/)
  const paid = build(2093869448).skills.find(shield)!
  assert(paid.bindings.some((t) => t.id === 'restriction.use-n-x'))
  assert(!paid.labels.includes('Automatic'))
  const moving = build(1765574983).skills.find(shield)!
  assert(moving.labels.includes('Move') && moving.labels.includes('Innate'))
  assert(!moving.labels.includes('Automatic'))
})

test('Review 59 • a new supported cleanse exhausts after six blocks, including free ones', () => {
  const [u] = members('enemy0', build(2447760794, 'Heroic Boss'), false)
  u.zone = 3
  const g = u.catalog.find((x) => x.purchase.name === 'Gate Beam')!.purchase
  assert(
    g.labels.includes('Innate') && g.labels.includes('6 Charges') && !g.labels.includes('Automatic')
  )
  const defend = () => prepare([source, u], u, g.name, { ...time, free: true, targets: [u.id] }, frame())
  for (let i = 0; i < 6; i++) {
    const t = defend()
    assert.equal(payUse(t.cost, t.uses, u), 0)
  }
  assert.throws(defend, /No Charges/)
  const guards = build(1363023822).skills.filter(shield)
  assert(guards[0].labels.includes('Remove Bane') && guards[1].labels.includes('Reduce Bane'))
})

test('Review 59 • new and resumed Journeys retain the selected recipe for every tier', () => {
  const seed = 3
  const who = stream(seed).draw(2 ** 32)
  assert.notDeepEqual(previous(who, 'Mythic Elite'), build(who, 'Mythic Elite'))
  for (const start of [journey(32, 0), journey(32, 0, undefined, undefined, growthGenerator)]) {
    const current = start.party.progressiveEnemies === 'defended'
    const gen = current ? currentGenerator : growthGenerator
    const make = current ? build : previous
    const j = decodeState(encodeState(start))
    assert.equal(generatorOf(j), gen)
    assert.equal(generatorOf(restore(encode(j))), gen)
    for (const tier of enemyPackages) {
      const r = begin({ seed, choice: 0, tier, kind: encounterKind(tier) }, j.party, j.looks)
      const enemy = r.combat.state.field.find((u) => u.id === 'enemy0')!
      const expected = make(who, tier)
      assert.deepEqual(
        enemy.catalog.map((item) => item.purchase),
        [...expected.universal, ...expected.skills]
      )
    }
  }
  assert.equal(generatorOf(journey(32, 0)), 'crawl-64-v16')
})

test('Review 59 • both patrol members develop defenses, a fixed specialist keeps its purchases', () => {
  const seed = 3,
    j = journey(32, 0)
  const r = begin(
    { seed, choice: 0, kind: 'Patrol', tier: 'Mythic Boss', group: ['Mythic Elite', 'Mythic Elite'] },
    j.party,
    j.looks
  )
  const rng = stream(seed)
  for (const id of ['enemy0', 'enemy1']) {
    const who = rng.draw(2 ** 32)
    const b = build(who, 'Mythic Elite')
    assert.notDeepEqual(b, previous(who, 'Mythic Elite'))
    const roster = r.combat.state.field.find((u) => u.id === id)!.catalog
    assert.deepEqual(
      roster.map((s) => s.purchase),
      [...b.universal, ...b.skills]
    )
  }
  const fixed = previous(stream(seed).draw(2 ** 32), 'Mythic Elite')
  const solo = begin(
    { seed, choice: 0, kind: 'Elite', tier: 'Mythic Elite' },
    j.party,
    j.looks,
    undefined,
    fixed
  )
  const roster = solo.combat.state.field.find((u) => u.id === 'enemy0')!.catalog
  assert.deepEqual(
    roster.map((s) => s.purchase),
    [...fixed.universal, ...fixed.skills]
  )
})

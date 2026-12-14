import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  generate,
  rolledSkills,
  choices,
  price,
  validateBuilds,
  type Choice,
} from '../src/generation.ts'
import { build, damages, defense } from '../src/skills.ts'
import {
  ai,
  bodyOf,
  flawsFor,
  getActor,
  legal,
  orders,
  partyIds,
  replay,
  rollMode,
  skillOf,
  start,
  step,
} from './duel.ts'
import { readSave, serialize } from '../src/storage.ts'

test('Tag Library · exact Range, one supported Damage Tag, Lucky and the SRD Advantage rules', () => {
  for (const d of damages) {
    const k = build('Test', 100, ['Action', 'Attack', d, '0', '3', '4', 'Lucky'])
    assert.equal(k.total, 45)
    assert.deepEqual(k.range, [0, 3, 4])
    assert.equal(k.damage, d)
  }
  assert.equal(build('Defend', 100, [...defense, 'Lucky']).total, 65)
  assert.throws(() => build('Two', 100, ['Action', 'Attack', 'Fire', 'Cold', '1']))
  assert.throws(() => build('Extra', 100, [...defense, '0']))
  assert.throws(() => build('Twice', 100, [...defense, 'Lucky', 'Lucky']))
  assert.deepEqual(
    [-1, 0, 1].map((m) => rollMode(m, true)),
    ['ordinary', 'advantage', 'advantage']
  )
  assert.deepEqual(
    [-1, 0, 1].map((m) => rollMode(m, false)),
    ['disadvantage', 'ordinary', 'advantage']
  )
})

test('SRD Flexible Basic and Basic Foe · separate Universal pools, full party spend and seeded streams', () => {
  for (const seed of [0, 7, 175, 0xffffffff]) {
    const drafts = choices.map((choice) => generate(seed, choice))
    for (const g of drafts) {
      assert.deepEqual(g, generate(seed, g.choice))
      assert.deepEqual(g.frog, drafts[0].frog)
      assert.equal(price(g.frog), 400)
      const allies = Object.values(g.allies)
      assert.equal(price(g.rowan) + allies.reduce((total, a) => total + a.bp, 0), 600)
      for (const c of [g.rowan, g.frog]) {
        assert.equal(c.health + c.stamina, 100)
        assert.ok(c.health >= 20 && c.stamina >= 20)
      }
      for (const c of [g.rowan, g.frog, ...allies]) {
        assert.equal(new Set(c.attacks.map((k) => k.range.join())).size, c.attacks.length)
        for (const k of rolledSkills(c)) {
          assert.ok(k.bp >= 10 && k.bp <= 100)
          assert.deepEqual(build(k.name, k.bp, k.list), k)
        }
      }
    }
  }
  assert.deepEqual(
    [30, 133, 44576].map((seed) => partyIds(start(seed, 0)).length),
    [1, 2, 3]
  )
  for (const choice of choices) assert.equal(start(7, choice).rng, start(7).rng)
  assert.notDeepEqual(generate(7, 0).frog, generate(8, 0).frog)
  for (const seed of [-1, 1.2, NaN, 0x100000000]) assert.throws(() => generate(seed, 0))
  assert.throws(() => generate(7, 3 as Choice))
})

test('SRD Skill Totals and Independent Skills · reject invalid builds, even on a supported portrait', () => {
  const make = () => generate(7, 0)
  const bad = make()
  bad.rowan.attacks[0].total++
  assert.throws(() => validateBuilds(bad))
  const cheap = make()
  cheap.rowan.defend = build('Defend', 50, defense)
  assert.throws(() => validateBuilds(cheap), /BP|purchase|Skill/i)
  const health = make()
  health.frog.health++
  assert.throws(() => validateBuilds(health), /Universal/)
  const ally = generate(30, 0)
  ally.allies.cog!.anchored = !ally.allies.cog!.anchored
  assert.throws(() => validateBuilds(ally), /Independent/)
  const seen = new Set<string>()
  for (let i = 0; i < 600; i++) {
    const kit = generate(i, 1).allies.cog
    if (kit) seen.add(kit.list.join())
  }
  assert.ok(seen.size > 3)
})

test('SRD Range, Action and Independent Skills · generated legal orders use the rolled Skill and payer', () => {
  const initial = start(7, 0)
  assert.throws(() => step(initial, 'toggle:pip' as never))
  assert.throws(() => step(initial, 'bring:solo' as never))
  const s = replay(36, ['zone1', 'zone4'], 0)
  const rng = s.rng
  assert.deepEqual(skillOf(s, 0, 0).range, [0, 1])
  assert.throws(() => step(s, 'use:0:0:1:0'))
  assert.throws(() => step(s, 'fire'))
  assert.equal(s.rng, rng)
  assert.ok(legal(s).includes('use:0:0:1:1'))
  assert.equal(bodyOf(s, 'cog').stationary, true)
  assert.deepEqual(
    orders(s)
      .filter((o) => o.source === 'cog' && o.target === 0)
      .map((o) => o.payer)
      .sort(),
    [0, 'cog']
  )
  const next = step(s, 'use:cog:cog:0:0')
  assert.equal(next.pending?.attack.side, 'cog')
  assert.equal(next.pending?.attack.payer, 'cog')
  assert.equal(next.actors[0].ap, s.actors[0].ap)
  assert.equal(flawsFor(s)[1].bane, 'Hinder Iron Shroud')
  assert.equal(flawsFor(s)[2].bane, 'Hinder Crescent Sweep')
})

test('SRD Critical Success · preserve generated decisions and reject incompatible imports', () => {
  const s = replay(175, ['zone1', 'zone4'], 2)
  const attack = 'use:0:0:1:1'
  const critical = step(s, attack)
  assert.equal(critical.phase, 'critical')
  assert.equal(critical.actors[0].ap, s.actors[0].ap)
  assert.deepEqual(readSave(serialize(critical)), critical)
  assert.equal(step(critical, 'double').actors[1].damage, 118)
  s.builds!.rowan.attacks[1] = build('Lucky', 100, ['Action', 'Attack', 'Cold', 'Lucky', 'Any'])
  s.actors[0].mode = -1
  const cancelled = step(s, attack)
  assert.match(cancelled.events.at(-1)!.text, /Lucky cancels Disadvantage/)
  assert.equal(cancelled.actors[0].mode, 0)
  const data = JSON.parse(serialize(critical))
  for (const change of [
    { choice: 3 },
    { generator: 'unknown' },
    { generator: undefined },
    { choice: undefined },
    { revision: 3 },
  ]) {
    assert.throws(() => readSave(JSON.stringify({ ...data, ...change })))
  }
})

test('Bellwater · 900 generated duels finish with legal actions, nonnegative AP and deterministic saves', (t) => {
  for (const choice of choices) {
    let victories = 0,
      longest = 0,
      rounds = 0
    for (let seed = 0; seed < 300; seed++) {
      let s = start(seed, choice)
      const label = 'seed ' + seed + ' choice ' + choice
      while (legal(s).length) {
        assert.ok(s.commands.length < 1000, label)
        s = step(s, ai(s))
        for (const id of [0, 1, ...partyIds(s)] as const) assert.ok(getActor(s, id).ap >= 0, label)
      }
      assert.ok(s.phase === 'won' || s.phase === 'survived', label)
      if (s.phase === 'won') victories++
      longest = Math.max(longest, s.commands.length)
      rounds += s.round - 2
      assert.deepEqual(readSave(serialize(s)), s, label)
    }
    t.diagnostic(
      'Choice ' +
        (choice + 1) +
        ' · ' +
        victories +
        '/300 wins, mean ' +
        (rounds / 300).toFixed(1) +
        ' combat rounds, max ' +
        longest +
        ' commands'
    )
  }
})

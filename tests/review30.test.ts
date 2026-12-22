import assert from 'node:assert/strict'
import { test } from 'node:test'
import { generateSkill, type Purchase } from '../src/rules/construction.ts'
import type { Binding } from '../src/rules/library.ts'
import { unit, prepare, automatic, useSkill } from '../src/rules/runtime.ts'
import { encounter, declare, windowFor, pass } from '../src/rules/encounter.ts'
import { stepParty } from '../src/rules/party.ts'
import { journey, advance, encode, restore, townStock } from '../src/journey/journey.ts'
import { visit, approach, use } from '../scripts/play-route.ts'
import { fightGuardian, clearBelfry } from '../scripts/belfry.ts'
import { stock } from '../src/journey/goods.ts'
import { townSeed } from '../src/world/region.ts'
import { progress, here } from '../src/dungeon/explore.ts'

const make = (name: string, ...required: (string | Binding)[]) =>
  generateSkill(7, { name, points: 160, required })
const fighter = (id: string, ...skills: Purchase[]) =>
  unit(
    { id, zone: 1, damage: 0, threshold: 500, allied: id === 'A', conditions: [], defeated: false },
    6,
    skills
  )
const time = { active: 'A', round: 1, turn: 1 }
const flare = make('Flare', 'function.action', 'effect.attack', 'damage.fire', 'range.any')
const delayed = { id: 'restriction.delayed-n', n: 1 }
function bearer(skill: Purchase) {
  const b = fighter('B', skill)
  b.conditions.push(
    { kind: 'Bane', label: 'Blind', magnitude: 5 },
    { kind: 'Bane', label: 'Hinder', magnitude: 8 },
    { kind: 'Boon', label: 'Boost', magnitude: 3 }
  )
  return b
}
test('SRD 41 · a funded Automatic Silver Back both defends and removes every Bane. Past rolls replay unchanged', () => {
  const t = stepParty(journey(0, 0).party, {
    type: 'awardTag',
    skill: { name: 'Silver Back' },
    tag: { id: 'restriction.automatic' },
  })
  const silver = t.build.skills.find((p) => p.name === 'Silver Back')!
  for (const past of [false, true]) {
    const a = fighter('A', flare)
    const b = bearer(silver)
    const s = encounter([a, b], time, 1)
    if (past) s.pre41 = true
    declare(s, 'A', 'Flare', { targets: ['B'], critical: 'double' })
    const act = windowFor(s).required[0]
    declare(s, act.actor, act.name, { ...act.commands[0], critical: 'double' })
    assert.deepEqual(
      s.stack.at(-1)!.event.effects.map((e) => e.kind),
      past ? ['Defend'] : ['Defend', 'Remove', 'Remove']
    )
    for (let i = 0; i < 14 && s.stack.length > 1; i++) pass(s)
    assert.deepEqual(
      b.conditions.map((c) => c.magnitude),
      past ? [5, 8, 3] : [0, 0, 3]
    )
  }
})

test('SRD 41 · Automatic locks all and only eligible matches even on Delayed 1', () => {
  for (const [tag, expected] of [
    ['effect.remove-bane', ['Blind', 'Hinder']],
    ['effect.remove-boon', ['Boost']],
    ['effect.remove', ['Blind', 'Hinder', 'Boost']],
    [{ id: 'effect.remove-specific', x: 'Blind' }, ['Blind']],
  ] as const) {
    const a = fighter('A', flare)
    const b = bearer(
      make(
        'Clean',
        'function.reaction',
        'trigger.on-attack',
        tag,
        'range.self-only',
        'restriction.automatic',
        'unique.innate',
        delayed
      )
    )
    b.conditions.push(
      { kind: 'Bane', label: 'Misfortune', environment: true, magnitude: 5 },
      { kind: 'Boon', label: 'Regenerate', permanent: true, magnitude: 5 },
      { kind: 'Bane', label: 'Immobile', magnitude: 0 }
    )
    const f = [a, b],
      fr = useSkill(f, a, 'Flare', { ...time, targets: ['B'] }, 20).frame!
    const cmd = automatic(f, fr, time).find((r) => r.name === 'Clean')!.commands[0]
    assert.throws(() => prepare(f, b, 'Clean', { ...cmd, deferTargets: true }, fr), /immediately/)
    const result = useSkill(f, b, 'Clean', cmd, 20, fr)
    const effects = result.scheduled!.rolled.use.parts[0].effects
    assert.deepEqual(
      effects.flatMap(({ effect: e }) => (e.kind === 'Remove' ? [e.selected.name] : [])),
      expected
    )
  }
})
test('SRD 40–41 · declaring removal now may offset Hinder and Misfortune. A later selection cannot change the roll', () => {
  for (const delay of ['unique.delay', delayed]) {
    const p = make(
      'Clean',
      'function.action',
      'range.any',
      'effect.remove-bane',
      'unique.multiremoval',
      delay
    )
    const a = fighter('A', p)
    a.conditions.push(
      { kind: 'Bane', label: 'Hinder', magnitude: 8 },
      { kind: 'Bane', label: 'Misfortune', magnitude: 1 }
    )
    const cmd = {
      ...time,
      ...(typeof delay === 'string' ? { delayUntil: { type: 'indefinite' as const } } : {}),
    }
    const remove = { A: ['Hinder', 'Misfortune'].map((name) => ({ kind: 'Bane' as const, name })) }
    const now = prepare([a], a, 'Clean', { ...cmd, targets: ['A'], remove })
    const later = prepare([a], a, 'Clean', { ...cmd, targets: [], deferTargets: true })
    assert.deepEqual([now.total, now.mode], [p.total, 'ordinary'])
    assert.deepEqual([later.total, later.mode], [p.total! - 8, 'disadvantage'])
    assert.throws(
      () => prepare([a], a, 'Clean', { ...cmd, targets: [], deferTargets: true, remove }),
      /at release/
    )
  }
})
test('Town Markets · a sold item stays sold through Rest, retreat and combat, then refills once at completion, before the lift', () => {
  // The second Build wins both fights on this shopping route with varied Enemy Flaws.
  const start = journey(17, 1)
  const bought = advance(start, { type: 'buy', index: 1 })
  const rested = advance(restore(encode(bought)), { type: 'townRest' })
  const trial = visit(rested, 68)
  const won = fightGuardian(trial)
  assert.equal(won.wins, 1)
  const home = visit(won, 0)
  for (const j of [rested, advance(trial, { type: 'flee' }), home, use(visit(home, 16), 0)]) {
    assert.deepEqual(j.sold, [1])
    assert.deepEqual(townStock(j), townStock(start))
  }
  assert.throws(() => advance(home, { type: 'buy', index: 1 }), /Unavailable/)
  const clear = clearBelfry(visit(advance(home, { type: 'townRest' }), 16))
  assert(clear.training)
  const before = restore(
    JSON.stringify({ ...JSON.parse(encode(clear)), history: clear.history.slice(0, -1) })
  )
  assert(before.dungeon!.complete)
  for (const j of [before, clear, restore(encode(clear))]) {
    assert.equal(j.market.cycle, 1)
    assert.deepEqual(j.sold, [])
    assert.deepEqual(townStock(j), townStock(clear))
  }
  assert.notDeepEqual(townStock(clear), townStock(start))
})
test('A dungeon merchant keeps its own sales through victory and gets a new floor on re-entry', () => {
  const inside = visit(advance(journey(5, 0), { type: 'buy', index: 1 }), 16)
  const merchant = here(inside.dungeon!).sites.findIndex((t) => t.kind === 'merchant')
  const buy = { type: 'useSite' as const, index: merchant, buy: 1 }
  const purchased = advance(approach(inside, merchant), buy)
  const combat = advance(approach(purchased, 0, true), { type: 'engage', index: 0 })
  const won = restore(encode(fightGuardian(combat)))
  assert.equal(won.wins, 1)
  assert.deepEqual(progress(won.dungeon!).sold, [1])
  assert.deepEqual(won.sold, [1])
  assert.equal(won.market.cycle, 0)
  const back = approach(won, merchant)
  assert.throws(() => advance(back, buy), /Choose available/)
  const next = visit(use(back, 0), 16)
  assert.deepEqual(progress(next.dungeon!).sold, [])
  assert.deepEqual(next.sold, [1])
})
test('Existing v17 logs · replay the pre-update purchase at its original price, then keep the shelf and sold slots', () => {
  const home = visit(fightGuardian(visit(journey(17, 0), 68)), 0)
  const raw = JSON.parse(encode(home))
  delete raw.rules41From
  raw.history.push({ type: 'buy', index: 1 })
  const old = stock(townSeed(17, 0, true), 1, false, home.party)
  assert.notEqual(old[1].price, townStock(home)[1].price)
  const imported = restore(JSON.stringify(raw))
  assert.deepEqual(townStock(imported), old)
  assert.equal(imported.party.wealth, home.party.wealth - old[1].price)
  assert.deepEqual(imported.sold, [1])
  const next = advance(imported, { type: 'townRest' })
  const resumed = restore(encode(next))
  assert.equal(resumed.rules41From, raw.history.length)
  assert.deepEqual(resumed.sold, [1])
  assert.deepEqual(townStock(resumed), old)
  assert.throws(() => restore(JSON.stringify({ ...raw, rules41From: -1 })), /Invalid Journey/)
})

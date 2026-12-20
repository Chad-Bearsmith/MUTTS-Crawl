import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  actionsOf,
  adjustedTotal,
  ai,
  legal,
  partyIds,
  start,
  step,
  threshold,
  type State,
} from '../src/engine.ts'
import { choices, generate, price, rolledSkills, validateBuilds } from '../src/generation.ts'
import { readSave, serialize } from '../src/storage.ts'
import { active, nameOf } from '../src/rules/conditions.ts'
import { build } from '../src/skills.ts'

function until(s: State, stop: (s: State) => boolean) {
  while (!stop(s) && legal(s).length && s.commands.length < 300) s = step(s, ai(s))
  assert.ok(stop(s), 'seed ' + s.seed + ' · ' + s.commands.length + ' commands')
  return s
}

test('Crawl starts · six distinct 100 BP purchases, no personal Flaws, legal combat and deterministic saves', (t) => {
  let independent = 0,
    multiple = 0,
    longest = 0,
    wins = 0
  for (let seed = 0; seed < 300; seed++) {
    const enemy = generate(seed, 0).frog
    for (const choice of choices) {
      const s = start(seed, choice)
      const { rowan: pc, frog, allies } = s.builds!
      assert.deepEqual(frog, enemy)
      assert.equal(s.flaw, undefined)
      assert.equal(
        s.actors[0].conditions.some((c) => c.kind === 'Bane'),
        false
      )
      const ids = partyIds(s)
      const purchases = [
        ...rolledSkills(pc),
        ...(pc.passive ? [pc.passive] : []),
        ...Object.values(allies),
      ]
      assert.equal(purchases.length, 6)
      assert.ok(purchases.every((k) => k.bp === 100))
      assert.equal(price(pc) + ids.length * 100, 600)
      assert.equal(pc.health + pc.stamina, 100)
      assert.ok(pc.defend.list.includes('Defend'))
      assert.ok(!pc.defend.lucky || !pc.passive?.list.includes('Fortune Defend'))
      assert.ok(pc.attacks[0].total >= 60)
      assert.ok(pc.attacks[0].range.includes(0) && pc.attacks[0].range.includes(1))
      assert.ok(pc.attacks[1].range.includes(3) && !pc.attacks[1].range.includes(0))
      if (ids.length) independent++
      if (ids.length > 1) multiple++
      for (const id of ids) {
        const a = allies[id]!
        assert.equal(
          a.flaws!.reduce((sum, f) => sum + f.points, 0),
          100
        )
        assert.equal(price(a), 100)
        assert.equal(a.defend, undefined)
        const k = a.attacks[0]
        assert.ok(adjustedTotal(s, id, k, 1) >= 30)
      }
      const end = until(s, (s) => ['won', 'survived'].includes(s.phase))
      assert.ok(!end.commands.some((c) => c.startsWith('stunt:')))
      if (end.phase === 'won') wins++
      longest = Math.max(longest, end.commands.length)
      assert.deepEqual(readSave(serialize(end)), end)
    }
  }
  assert.ok(independent > 0 && independent < 135 && multiple > 0)
  t.diagnostic(JSON.stringify({ duels: 900, independent, multiple, wins, longest }))
})
test('Crawl rejects duplicate attacks, a missing prerequisite, missing Independent funding and unauthorized Stunts', () => {
  const g = generate(7, 0)
  g.rowan.attacks[1] = build('Duplicate', 100, ['Action', 'Attack', 'Acid', '2', '3', '4'])
  assert.throws(() => validateBuilds(g), /Redundant/)
  const b = generate(0, 0)
  b.frog.attacks[1] = build('Hit', 100, ['Action', 'Attack', 'Cold', '2', '3'])
  assert.throws(() => validateBuilds(b), /Bane source/)
  const c = generate(30, 0)
  delete c.allies.cog!.flaws
  assert.throws(() => validateBuilds(c), /Flaw/)
  const s = until(start(15), (s) => s.phase === 'turn')
  const cmd = 'stunt:0:0:1:0:Any' as never
  assert.throws(() => step(s, cmd))
  assert.throws(() =>
    readSave(JSON.stringify({ ...JSON.parse(serialize(s)), commands: [...s.commands, cmd] }))
  )
})
test('SRD Move · one movement, legal destinations survive reload, Immobile prevents distance', () => {
  let s = step(step(start(15), 'zone1'), 'zone4')
  s = step(s, 'use:0:0:0:2')
  assert.deepEqual(legal(s), ['zone1', 'zone2', 'zone3'])
  assert.throws(() => step(s, 'zone4'))
  assert.equal(step(readSave(serialize(s)), 'zone3').actors[0].zone, 3)
  s.actors[0].conditions.push({ kind: 'Bane', label: 'Immobile', magnitude: 1 })
  const t = step(s, 'zone3')
  assert.equal(t.actors[0].zone, 2)
  assert.equal(t.actors[0].ap, s.actors[0].ap)
})
test('SRD Remove Bane · select before the roll and reduce only the chosen Bane', () => {
  let s = until(
    start(29),
    (s) =>
      legal(s).includes('use:0:0:0:2') &&
      active(s.actors[0].conditions).some((c) => nameOf(c) === 'Misfortune Attack')
  )
  assert.ok(actionsOf(s.builds!.rowan)[2].list.includes('Remove Bane'))
  const pending = step(s, 'use:0:0:0:2')
  assert.equal(pending.rng, s.rng)
  assert.deepEqual(readSave(serialize(pending)), pending)
  assert.throws(() => step(pending, 'remove:Blind'))
  const keep = step(pending, 'remove:')
  assert.ok(active(keep.actors[0].conditions).some((c) => nameOf(c) === 'Misfortune Attack'))
  pending.actors[0].conditions.push({ kind: 'Bane', label: 'Immobile', magnitude: 3 })
  s = step(pending, 'remove:Misfortune Attack')
  assert.deepEqual(
    active(s.actors[0].conditions)
      .filter((c) => c.kind === 'Bane')
      .map(nameOf),
    ['Immobile']
  )
})
test('SRD Reaction and Unique Tags · paid, free, automatic and Innate Defend', () => {
  let s = until(start(5), (s) => legal(s).includes('free-defend') && legal(s).includes('defend'))
  assert.ok(threshold(s.actors[0]) > 3 * s.actors[0].health)
  const free = step(s, 'free-defend'),
    paid = step(s, 'defend')
  assert.equal(free.actors[0].ap, paid.actors[0].ap + 1)
  assert.ok(free.actors[0].freeDefenseUsed && !paid.actors[0].freeDefenseUsed)
  assert.deepEqual(readSave(serialize(free)), free)
  s = until(free, (s) => s.turn === 0 && s.phase === 'turn')
  assert.ok(!s.actors[0].freeDefenseUsed)
  const auto = until(start(0), (s) => s.events.some((e) => e.text.includes('[Innate]')))
  assert.ok(!auto.commands.includes('free-defend'))
  assert.deepEqual(readSave(serialize(auto)), auto)
})
test('SRD Regenerate · apply Static Magnitude at turn start, never exceed missing Damage', () => {
  const s = until(start(20), (s) => s.turn === 1 && s.phase === 'turn')
  s.actors[0].damage = 3
  const t = step(s, 'end')
  assert.equal(t.actors[0].damage, 0)
  assert.ok(t.events.some((e) => e.text === 'Regenerate · Damage Value reduced by 3 · 0/165'))
})

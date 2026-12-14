import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ai,
  decidingUnit,
  legal,
  onField,
  orders,
  partyIds,
  pools,
  replay,
  start,
  step,
  threshold,
  type Command,
} from '../src/engine.ts'
import { sandboxBudget, roster, type IndependentId } from '../src/independent.ts'
import { readSave, serialize } from '../src/storage.ts'

function team(seed = 175) {
  return replay(seed, ['zone3', 'zone4'], undefined, roster)
}
// Designer sandbox allowance, SRD Skill Rules → Building Skills for an Independent Skill.
test('purchased Independent Skills cannot be added or discarded during deployment', () => {
  assert.deepEqual(sandboxBudget([]), { spent: 300, limit: 600 })
  assert.deepEqual(sandboxBudget(['pip', 'cog']), { spent: 900, limit: 900 })
  assert.deepEqual(sandboxBudget(roster), { spent: 1200, limit: 1200 })
  assert.throws(() => sandboxBudget(['pip', 'pip']))
  const s = start(175, undefined, ['glim', 'pip'])
  assert.deepEqual(partyIds(s), ['glim', 'pip'])
  assert.deepEqual(onField(step(s, 'withdraw:glim')), ['pip'])
  assert.ok(!legal(s).some((c) => /bring|toggle/.test(c)))
  const t = team()
  assert.equal(t.rng, replay(175, ['zone3', 'zone4']).rng)
  assert.throws(() => step(t, 'toggle:cog' as Command))
  assert.deepEqual(t.actors[0], replay(175, ['zone3', 'zone4']).actors[0])
})
// SRD Using an Independent Skill, Anchored, Stationary, Self-Directed and Summon.
test('movement, targeting and Autonomous grants stay attached to the right Independent', () => {
  const s = team()
  assert.deepEqual(pools(s, 'pip'), ['shared'])
  assert.deepEqual(pools(s, 'cog'), ['own', 'shared'])
  assert.deepEqual(pools(s, 'glim'), ['own'])
  const moved = step(step(s, 'right'), 'act:pip:0:pip:left')
  assert.deepEqual(
    roster.map((id) => moved.party[id]!.unit.zone),
    [2, 4, 3]
  )
  assert.equal(moved.actors[0].ap, 1)
  assert.throws(() => step(moved, 'act:pip:0:cog:strike'))
  assert.throws(() => step(moved, 'act:cog:glim:1:fire'))
  assert.throws(() => step(moved, 'act:glim:0:1:fire'))
  const cast = step(step(moved, 'act:glim:glim:1:fire'), 'flair')
  const hidden = step(cast, 'withdraw:glim')
  assert.ok(!orders(hidden).some((o) => o.target === 'glim' || o.source === 'glim'))
  assert.ok(orders(hidden).some((o) => o.target === 'pip' && o.source === 'cog'))
  const back = step(hidden, 'summon:glim')
  assert.equal(back.party.glim!.unit.zone, 4)
  assert.equal(back.party.glim!.unit.mode, 1)
  assert.equal(back.party.cog!.unit.mode, 0)
  assert.equal(back.party.glim!.unit.ap, 0)
  assert.equal(back.party.cog!.unit.ap, 1)
  assert.deepEqual(readSave(serialize(back)), back)
})
// SRD [Reactive], [Self Only], AP & Independent Skills and Damage & Defeat.
test('an Independent can target a sibling, but only the target can Defend', () => {
  const hit = step(step(team(), 'act:glim:glim:cog:fire'), 'double')
  assert.equal(decidingUnit(hit), 'cog')
  assert.deepEqual(legal(hit), ['act:cog:cog:cog:defend', 'act:cog:0:cog:defend', 'pass'])
  assert.deepEqual(readSave(serialize(hit)), hit)
  const paid = step(hit, 'act:cog:0:cog:defend')
  assert.equal(paid.actors[0].ap, 2)
  const defeated = step(hit, 'pass')
  assert.equal(defeated.party.cog!.unit.ap, 0)
  assert.equal(defeated.actors[0].ap, 3)
  assert.deepEqual(pools(defeated, 'cog'), [])
  assert.deepEqual(pools(defeated, 'pip'), ['shared'])
  assert.equal(defeated.phase, 'turn')
  const self = step(step(team(), 'act:glim:glim:glim:fire'), 'double')
  assert.equal(self.phase, 'turn')
  assert.equal(self.party.cog!.unit.ap, 1)
})
test('Critical Failure can never take a different Independent Skill’s private AP', () => {
  const s = step(team(200), 'act:cog:0:1:fire')
  assert.equal(s.phase, 'loss')
  assert.deepEqual(readSave(serialize(s)), s)
  const lost = step(s, 'lose-own')
  assert.equal(lost.party.cog!.unit.ap, 0)
  assert.equal(lost.party.glim!.unit.ap, 1)
  assert.equal(lost.actors[0].ap, 2)
  const exhausted = team(200)
  exhausted.actors[0].ap = 0
  const fail = step(exhausted, 'act:cog:cog:1:fire')
  assert.equal(fail.party.cog!.unit.mode, -1)
  assert.equal(fail.party.glim!.unit.ap, 1)
})
// SRD Order of Operations & Resolutions and Recovering from Defeated.
test('simultaneous recovery rolls pause, replay in the chosen order, then grant Stamina once', () => {
  let s = start(11, undefined, ['cog', 'glim', 'pip'])
  if (s.turn === 1) s = step(s, ai(s))

  while (s.phase !== 'recover' && s.commands.length < 100) s = step(s, ai(s))
  assert.deepEqual(legal(s), ['recover:cog', 'recover:pip'])
  assert.deepEqual(readSave(serialize(s)), s)
  assert.throws(() => step(s, 'end'))
  for (const cmd of ['recover:pip', 'recover:cog'] as const) {
    const next = step(s, cmd)
    const rolls = next.events.slice(s.events.length).filter((e) => e.kind === 'roll')
    assert.deepEqual(
      rolls.map((r) => r.side),
      cmd === 'recover:pip' ? ['pip', 'cog', 0] : ['cog', 'pip', 0]
    )
    assert.equal(next.phase, 'turn')
    assert.deepEqual(readSave(serialize(next)), next)
  }
})
test('revision 2 imports single Independent Skills without turning former replacements into additions', () => {
  const s = replay(7, ['zone4', 'zone2', 'allyFire'], undefined, ['cog'])
  const data = {
    ...JSON.parse(serialize(s)),
    fixed: undefined,
    commands: ['zone4', 'bring:glim', 'bring:cog', 'zone2', 'allyFire'],
  }
  assert.deepEqual(readSave(JSON.stringify({ ...data, revision: 2 })), s)
  assert.throws(() =>
    readSave(JSON.stringify({ ...data, revision: 2, commands: ['zone4', 'toggle:pip'] }))
  )
})
test('400 seeded duels cover all combinations of Independent Skills and replay exactly', () => {
  const groups: IndependentId[][] = [['pip', 'cog'], ['pip', 'glim'], ['cog', 'glim'], roster]
  for (const group of groups)
    for (let seed = 0; seed < 100; seed++) {
      let s = start(seed, undefined, group)
      if (s.turn === 1) s = step(s, ai(s))

      const trace = group.join('+') + ' seed ' + seed
      while (legal(s).length) {
        assert.ok(s.commands.length < 400, trace)
        assert.equal(new Set(legal(s)).size, legal(s).length, trace)
        s = step(s, ai(s))
        for (const id of group) {
          const u = s.party[id]!.unit
          assert.ok(u.ap >= 0 && u.ap <= 1 && u.damage >= 0 && u.damage <= threshold(u), trace)
        }
        assert.ok(
          s.actors.every((a) => a.ap >= 0),
          trace
        )
      }
      assert.ok(['won', 'survived'].includes(s.phase), trace)
      assert.deepEqual(readSave(serialize(s)), s, trace)
    }
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ai,
  controller,
  decidingUnit,
  legal,
  orders,
  pools,
  present,
  replay,
  start,
  step,
  threshold,
  type State,
} from '../src/engine.ts'
import { independents, independent, roster } from '../src/independent.ts'
import { readSave, serialize } from '../src/storage.ts'

// SRD 33, Independent Skills and Flexible Basic Package. Each child is a separate purchase.
test('Independent Total is Health and child Tags and BP are separate', () => {
  const kit = { attack: 'fire', name: 'Flare' } as const
  assert.deepEqual(
    roster.map((id) => independents[id].health),
    [50, 10, 10]
  )
  for (const id of roster) {
    const k = independents[id]
    assert.equal(k.spent, 300)
    assert.equal(k.defend.total, 80)
    assert.equal(k.attack.total, k.attackId === 'strike' ? 70 : 60)
    assert.ok(k.list.every((t) => !k.attack.list.includes(t as never)))
  }
  assert.throws(() => independent(100, 0, ['Self-Directed'], kit))
  assert.throws(() => independent(100, 1, ['Stationary', 'Anchored'], kit))
  assert.throws(() => independent(100, 1, ['Stationary', 'Stationary'], kit))
  assert.throws(() => independent(100, 1, ['Shared'] as never, kit))
  assert.throws(() => independent(100, 1, [], kit))
  assert.throws(() => independent(101, 0, [], kit))
  assert.throws(() => independent(100, 0, [], { attack: 'defend', name: 'Bad' } as never))
})

// SRD, Using an Independent Skill and Action Points & Independent Skills.
test('Pip shares the turn, rolls no Stamina and uses its own position and Rowan’s AP', () => {
  const s = replay(7, ['zone4', 'zone2', 'allyFire', 'end'], undefined, ['pip'])
  assert.equal(s.rng, replay(7, ['zone4', 'zone2', 'fire', 'end']).rng)
  assert.equal(s.party.pip!.unit.zone, 2)
  assert.deepEqual(pools(s, 'pip'), ['shared'])
  assert.ok(!legal(s).includes('shared:fire'))
  assert.throws(() => step(s, 'own:right'))
  const advanced = step(step(s, 'shared:right'), 'shared:right')
  assert.equal(advanced.turn, 0)
  assert.equal(advanced.actors[0].zone, 2)
  assert.equal(advanced.party.pip!.unit.zone, 4)
  assert.equal(advanced.actors[0].ap, s.actors[0].ap - 2)
  assert.ok(!legal(advanced).includes('strike'))
  assert.ok(!legal(advanced).includes('shared:allyStrike'))
  assert.ok(legal(advanced).includes('shared:selfStrike'))
  assert.ok(legal(advanced).includes('allyFire'))
  const hit = step(advanced, 'shared:strike')
  assert.equal(hit.pending!.attack.side, 'pip')
  assert.equal(hit.pending!.attack.payer, 0)
  assert.equal(hit.actors[0].ap, 0)
  assert.deepEqual(readSave(serialize(hit)), hit)
})
// Tag Library [Anchored], [Autonomous N], Deployment Round and Reactions.
test('Cog can be attacked before Rowan acts and cannot move independently', () => {
  const s = replay(7, ['zone4', 'zone2'], undefined, ['cog'])
  assert.equal(s.actors[0].ap, 0)
  assert.equal(s.party.cog!.unit.ap, 1)
  assert.equal(ai(s), 'allyFire')
  const react = step(s, ai(s))
  assert.equal(react.phase, 'react')
  assert.equal(decidingUnit(react), 'cog')
  assert.equal(controller(react), 0)
  assert.deepEqual(legal(react), ['own:defend', 'pass'])
  assert.deepEqual(readSave(serialize(react)), react)
  const late = step(react, 'pass')
  assert.equal(late.phase, 'late')
  const paid = step(late, 'own:defend')
  assert.equal(paid.party.cog!.unit.ap, 0)
  assert.equal(paid.party.cog!.unit.damage, late.party.cog!.unit.damage)
  const next = step(paid, 'end')
  assert.equal(next.party.cog!.unit.ap, 1)
  assert.deepEqual(pools(next, 'cog'), ['own', 'shared'])
  assert.throws(() => step(next, 'own:left'))
  assert.throws(() => step(next, 'shared:right'))
  assert.equal(step(next, 'right').party.cog!.unit.zone, 3)
})
test('shared AP never transfers roll effects, Improvement or Damage to the payer', () => {
  const s = replay(175, ['zone3', 'zone4'], undefined, ['cog'])
  const attack = step(s, 'shared:fire')
  assert.equal(attack.phase, 'critical')
  assert.equal(decidingUnit(attack), 'cog')
  assert.equal(attack.actors[0].ap, s.actors[0].ap)
  assert.equal(step(attack, 'free').actors[0].ap, s.actors[0].ap)
  const flair = step(attack, 'flair')
  assert.equal(flair.party.cog!.unit.mode, 1)
  assert.deepEqual(flair.party.cog!.unit.marks, ['Kiln Spark'])
  assert.deepEqual(flair.actors[0].marks, s.actors[0].marks)
  assert.equal(flair.actors[0].mode, 0)
  const self = step(step(s, 'own:selfFire'), 'double')
  assert.equal(self.party.cog!.unit.damage, 30)
  assert.equal(self.actors[0].damage, 0)
  assert.deepEqual(pools(self, 'cog'), [])
  assert.equal(self.phase, 'turn')
})
// SRD Skill Costs and designer ruling for unspecified Critical Failure.
test('Critical Failure charges the cost before choosing a legal pool to lose AP', () => {
  const s = replay(200, ['zone3', 'zone4'], undefined, ['cog'])
  const choose = step(s, 'shared:fire')
  assert.equal(choose.phase, 'loss')
  assert.equal(choose.actors[0].ap, 2)
  assert.deepEqual(readSave(serialize(choose)), choose)
  const own = step(choose, 'lose-own')
  assert.equal(own.party.cog!.unit.ap, 0)
  assert.equal(own.actors[0].ap, 2)
  const shared = step(choose, 'lose-shared')
  assert.equal(shared.actors[0].ap, 1)
  assert.equal(shared.party.cog!.unit.ap, 1)
  assert.equal(step(s, 'own:fire').actors[0].ap, 2)
  const directed = replay(200, ['zone3', 'zone4', 'own:fire'], undefined, ['glim'])
  assert.equal(directed.party.glim!.unit.mode, -1)
  assert.equal(directed.actors[0].ap, 3)
  assert.equal(directed.actors[0].mode, 0)
})
// Tag Library [Summon], [Stationary], [Self-Directed] and [Autonomous N].
test('withdrawal suspends targeting and effects and cannot farm Autonomous AP', () => {
  const s = replay(175, ['withdraw', 'zone3', 'zone4'], undefined, ['glim'])
  assert.equal(present(s, 'glim'), false)
  assert.equal(s.party.glim!.unit.ap, 0)
  assert.ok(!orders(s).some((o) => o.source === 'glim' || o.target === 'glim'))
  const deployed = step(s, 'summon')
  assert.equal(deployed.rng, s.rng)
  assert.deepEqual(pools(deployed, 'glim'), ['own'])
  assert.throws(() => step(deployed, 'shared:fire'))
  assert.throws(() => step(deployed, 'own:left'))
  assert.equal(step(deployed, 'left').party.glim!.unit.zone, 3)
  const casting = step(deployed, 'own:fire')
  assert.throws(() => step(casting, 'withdraw'))
  const spent = step(casting, 'flair')
  const waiting = step(spent, 'withdraw')
  assert.throws(() => step(waiting, 'allyFire'))
  const back = step(step(waiting, 'left'), 'summon')
  assert.equal(back.party.glim!.unit.zone, 2)
  assert.equal(back.party.glim!.unit.mode, 1)
  assert.equal(back.party.glim!.unit.ap, 0)
  assert.deepEqual(pools(back, 'glim'), [])
  const enemy = step(back, 'end')
  assert.throws(() => step(enemy, 'withdraw'))
  assert.equal(step(enemy, 'end').party.glim!.unit.ap, 1)
  const offstage = step(step(step(deployed, 'withdraw'), 'end'), 'end')
  assert.equal(offstage.party.glim!.unit.ap, 0)
  assert.equal(step(offstage, 'summon').party.glim!.unit.ap, 1)
})
// SRD Damage & Defeat, Recovering from Defeated. Start with the Independent Skill at threshold.
test('Independent Skill Defeat leaves Rowan’s AP intact and rolls Health at turn start', () => {
  const s = replay(175, ['zone3', 'zone4'], undefined, ['cog'])
  const defense = step(step(s, 'allyFire'), 'double')
  assert.deepEqual(legal(defense), ['own:defend', 'shared:defend', 'pass'])
  const lost = step(defense, 'pass')
  assert.equal(lost.actors[0].ap, s.actors[0].ap - 1)
  assert.equal(lost.party.cog!.unit.ap, 0)
  assert.equal(lost.phase, 'turn')
  assert.equal(lost.offer, undefined)
  for (const seed of [103, 52]) {
    const pip = replay(seed, ['zone3', 'zone4'], undefined, ['pip'])
    pip.party.pip!.unit.damage = 150
    assert.deepEqual(pools(pip, 'pip'), [])
    const next = step(step(pip, 'end'), 'end')
    assert.equal(next.party.pip!.unit.damage, seed === 103 ? 133 : 150)
    assert.equal(next.party.pip!.removed, seed === 52)
    assert.equal(legal(next).includes('allyFire'), seed === 103)
    assert.equal(legal(next).includes('shared:left'), seed === 103)
    assert.deepEqual(next.party.pip!.unit.marks, ['Pip'])
  }
})
test('revision 1 imports as solo only, preserving the original seed and choices', () => {
  const s = replay(7, ['zone4', 'zone2', 'fire', 'end', 'fire'])
  const old = { ...JSON.parse(serialize(s)), revision: 1 }
  assert.deepEqual(readSave(JSON.stringify(old)), s)
  assert.throws(() => readSave(JSON.stringify({ ...old, commands: ['zone4', 'bring:pip'] })))
  assert.throws(() => readSave(JSON.stringify({ ...old, revision: 6 })))
})
test('300 party duels finish with unique legal orders, bounded AP and exact save replay', () => {
  for (const id of roster)
    for (let seed = 0; seed < 100; seed++) {
      let s: State = start(seed, undefined, [id])
      if (s.turn === 1) s = step(s, ai(s))

      const msg = id + ' seed ' + seed
      while (legal(s).length) {
        assert.ok(s.commands.length < 350, msg)
        assert.equal(legal(s).length, new Set(legal(s)).size, msg)
        s = step(s, ai(s))
        const u = s.party[id]!.unit
        assert.ok(u.ap >= 0 && u.ap <= independents[id].autonomous, msg)
        assert.ok(u.damage >= 0 && u.damage <= threshold(u), msg)
        assert.ok(
          s.actors.every((a) => a.ap >= 0),
          msg
        )
      }
      assert.ok(['won', 'survived'].includes(s.phase), msg)
      assert.deepEqual(readSave(serialize(s)), s, msg)
    }
})

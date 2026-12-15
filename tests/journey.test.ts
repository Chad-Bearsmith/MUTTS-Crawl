import { clearBelfry } from '../scripts/belfry.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  journey,
  restore,
  encode,
  routes,
  scout,
  type Journey,
  type Act,
} from '../src/journey/journey.ts'
import { bonus, drop, inventory, item, resale, stock } from '../src/journey/goods.ts'
import { stepParty } from '../src/rules/party.ts'
import { quote } from '../src/rules/library.ts'
import { finished } from '../src/rules/combat.ts'

function run(seed: number) {
  let j = journey(seed, 0)
  const send = (a: Act) => (j = advance(j, a))
  function again() {
    const next = restore(encode(j))
    assert.deepEqual(next, { ...j, history: next.history })
    j = next
  }
  function battle(lose = false) {
    send({ type: 'depart', kind: lose ? 'Skirmish' : 'Beacon' })
    while (!finished(j.battle!.combat) && j.battle!.combat.stage !== 'defeat') {
      const {
        combat: c,
        next: { options: os },
      } = j.battle!
      const goal = c.objectives[0]
      const o =
        os.find((o) => o.cmd.type === 'deploy' && goal?.kind === 'task' && o.cmd.zone === goal.zone) ??
        os.find((o) => o.cmd.type === 'task') ??
        os.find((o) => o.cmd.type === 'pass') ??
        os.find((o) => o.cmd.type === 'end') ??
        os[0]
      assert.ok(j.battle!.picks.length < 120)
      send({ type: 'pick', index: os.indexOf(o) })
    }
  }
  return {
    send,
    again,
    clear() {
      j = clearBelfry(j)
    },
    battle,
    get state() {
      return j
    },
  }
}
test('Journey · every solo route is available before the first victory', () => {
  const fresh = journey(0, 0)
  assert.deepEqual(routes, ['Skirmish', 'Beacon', 'Watch', 'Elite', 'Boss'])
  for (const kind of routes) {
    const preview = scout(fresh, kind)
    const fight = advance(fresh, { type: 'depart', kind })
    assert.equal(Object.keys(preview.tiers).length, 1)
    assert.deepEqual(fight.battle, preview)
    assert.deepEqual(restore(encode(fight)), fight)
  }
})
test('Journey · linked solo payouts, stable scouting, uninterrupted replay', () => {
  const r = run(0)
  assert.throws(() => r.send({ type: 'depart', kind: 'Patrol' }))
  for (const amount of [10, 15, 20, 20]) {
    const before = r.state
    assert.deepEqual(scout(before, 'Beacon'), scout(before, 'Beacon'))
    r.battle()
    assert.equal(r.state.battle!.combat.stage, 'objective')
    assert.throws(() => r.send({ type: 'townRest' }))
    r.send({ type: 'finish' })
    assert.throws(() => r.send({ type: 'finish' }))
    assert.equal(r.state.party.wealth, before.party.wealth + amount)
    if (r.state.offer) r.send({ type: 'reward', accept: false })
    r.again()
  }
  r.send({ type: 'return' })
  assert.equal(r.state.streak, 0)
})
test('Journey · a Consequence preserves Damage and marks, requires Rest, and grants no Wealth', () => {
  const r = run(0)
  r.battle(true)
  r.again()
  const prior = r.state
  const flaw = prior.battle!.combat.offer!
  assert.equal(flaw.points, 55)
  r.send({ type: 'pick', index: 1 })
  r.send({ type: 'finish' })
  r.again()
  assert.equal(r.state.wins, 0)
  assert.equal(r.state.party.wealth, 100)
  assert.ok(r.state.party.field[0].defeated)
  assert.ok(r.state.party.marks.length)
  assert.throws(() => r.send({ type: 'depart', kind: 'Skirmish' }))
  const name = flaw.name
  assert.throws(() => r.send({ type: 'flaw', name, method: 'remove' }))
  r.send({ type: 'flaw', name, method: 'reduce' })
  assert.equal(item(r.state.party, { name }).magnitude, 9)
  assert.equal(r.state.party.wealth, 50)
  assert.equal(r.state.party.field[0].conditions.find((c) => c.origin === name)?.magnitude, 9)
  r.send({ type: 'flaw', name, method: 'objective' })
  assert.equal(r.state.objective?.remaining, 10)
  const s = r.state
  const paid = advance(
    { ...s, party: { ...s.party, wealth: 500 } },
    { type: 'flaw', name, method: 'remove' }
  )
  assert.equal(paid.party.wealth, 0)
  assert.equal(paid.objective, undefined)
  assert.ok(!paid.party.field[0].conditions.some((c) => c.origin === name))
  const free = advance({ ...s, relief: 1 }, { type: 'flaw', name, method: 'reward' })
  assert.equal(free.relief, 0)
  assert.equal(free.party.wealth, 50)
  r.send({ type: 'townRest' })
  assert.equal(r.state.party.phase, 'play')
  assert.equal(r.state.party.field[0].damage, 0)
  assert.equal(r.state.party.field[0].defeated, false)
  assert.ok(r.state.party.marks.length)
  assert.throws(() => r.send({ type: 'improve', skill: r.state.party.marks[0] }))
  r.send({ type: 'townRest' })
  r.again()
  assert.ok(item(r.state.party, { name }))
  const last = run(0)
  last.battle(true)
  last.send({ type: 'pick', index: 0 })
  last.again()
  last.send({ type: 'pick', index: 1 })
  last.send({ type: 'finish' })
  assert.equal(last.state.place, 'dead')
  assert.throws(() => last.send({ type: 'townRest' }))
  last.again()
})
test('Journey · transfer equipment to the sacrificed Independent and pair both purchases', () => {
  const r = run(344)
  const name = stock(344, 1)[1].skill.name
  r.battle()
  r.send({ type: 'finish' })
  r.again()
  assert.equal(r.state.offer?.type, 'awardSkill')
  r.send({ type: 'reward', accept: true })
  r.send({ type: 'return' })
  r.clear()
  r.send({ type: 'training', train: [] })
  while (r.state.party.marks.length) {
    r.send({ type: 'improve', skill: r.state.party.marks[0] })
    r.send({ type: 'upgrade' })
  }
  r.send({ type: 'buy', index: 1 })
  assert.throws(() => r.send({ type: 'buy', index: 1 }))
  const [first, second] = r.state.party.build.independent
  assert.equal(
    second.flaws.reduce((v, p) => v + p.points, 0),
    100
  )
  assert.throws(() => r.send({ type: 'flaw', method: 'reduce', name: second.flaws[0].name }))
  r.send({ type: 'transfer', name, from: 'player', to: 'player/' + second.ownerSkill })
  r.again()
  const primary = { name: first.ownerSkill },
    secondary = { name: second.ownerSkill }
  r.send({
    type: 'fuse',
    primary,
    secondary,
    pairs: [{ primary: first.skills[0].name, secondary: second.skills[0].name }],
  })
  r.again()
  assert.equal(r.state.party.wealth, 20)
  assert.equal(r.state.party.pending?.remaining?.length, 1)
  r.send({ type: 'upgrade' })
  r.send({ type: 'upgrade' })
  r.again()
  assert.equal(r.state.party.build.independent.length, 1)
  assert.equal(item(r.state.party, primary).points, 125)
  assert.equal(r.state.party.build.independent[0].skills[0].points, 125)
  assert.deepEqual(r.state.party.build.independent[0].flaws, first.flaws)
  const skill = { name, independent: primary.name }
  assert.equal(resale(r.state.party, skill).remaining, 5)
  r.send({ type: 'resell', skill })
  assert.equal(r.state.party.wealth, 25)
  r.again()
})
test('Journey · Tag Rewards cover BP, evolution is optional, and rolled additions persist', () => {
  const r = run(3)
  r.battle()
  r.send({ type: 'finish' })
  const a = r.state.offer!
  assert.ok(a.type === 'awardTag')
  const old = item(r.state.party, a.skill)
  r.send({ type: 'reward', accept: true })
  assert.equal(item(r.state.party, a.skill).points, old.points + Math.abs(quote(a.tag)))
  r.again()
  r.send({ type: 'evolve', accept: false })
  assert.equal(item(r.state.party, a.skill).displayName, undefined)
  r.again()
  for (const [seed, name, form] of [
    [53, 'Pip', 'Postmaster'],
    [129, 'Cog', 'Geode Scarab'],
    [163, 'Pip', 'Ibis Gryphon'],
  ] as const) {
    const t = run(seed)
    const skill = { name }
    t.clear()
    t.send({ type: 'training', train: [skill] })
    t.send({ type: 'improve', skill })
    t.again()
    assert.throws(() => t.send({ type: 'upgrade', add: 3 }))
    t.send({ type: 'upgrade', add: 0 })
    t.again()
    const title = t.state.evolution!.title
    t.send({ type: 'evolve', accept: true })
    assert.equal(item(t.state.party, skill).displayName, title)
    t.send({ type: 'townRest' })
    t.send({ type: 'depart', kind: 'Skirmish' })
    assert.equal(t.state.battle!.cast['player/' + name].form.name, form)
    t.again()
  }
})
test('Journey · equipment prices account for remaining Uses and cannot be injected through imports', () => {
  const r = run(0)
  r.send({ type: 'buy', index: 1 })
  const skill = { name: stock(0, 0)[1].skill.name }
  const s = r.state.party
  const p = item(s, skill)
  assert.ok(['Transferable', 'No Improvement', '5 Uses'].every((l) => p.labels.includes(l)))
  assert.throws(() => r.send({ type: 'training', train: [skill] }))
  const partial = structuredClone(s)
  partial.field[0].catalog.find((i) => i.purchase.name === skill.name)!.uses.permanent = 2
  assert.equal(resale(partial, skill).price, 8)
  const saved = JSON.parse(encode(r.state))
  saved.history[0].price = -100
  assert.equal(restore(JSON.stringify(saved)).party.wealth, 50)
  saved.history.push({ type: 'awardWealth', amount: 99999 })
  assert.throws(() => restore(JSON.stringify(saved)))
  assert.throws(() => restore(JSON.stringify({ ...saved, version: 'old' })))
})
test('Journey · seeded Reward distribution and legal funded purchases', () => {
  const tally = { Wealth: 0, Tag: 0, Skill: 0, Independent: 0 }
  const s = journey(0, 1).party
  for (let i = 0; i < 50000; i++) {
    const d = drop(123, i)
    tally[d.kind]++
    if (d.kind !== 'Wealth' && tally[d.kind] <= 45) {
      const offer = bonus(s, d)!
      const next = stepParty(s, offer)
      assert.ok(inventory(next).length >= inventory(s).length)
      if (d.kind === 'Independent')
        assert.equal(next.build.independent.length, s.build.independent.length + 1)
    }
  }
  assert.ok(tally.Independent > 190 && tally.Independent < 310, JSON.stringify(tally))
  assert.ok(tally.Tag > 9500 && tally.Tag < 10500)
  assert.ok(tally.Skill > 2000 && tally.Skill < 2500)
})
test('Journey · a completed Objective can remove the selected Flaw without touching Independent funding', () => {
  const r = run(0)
  r.battle(true)
  r.send({ type: 'pick', index: 1 })
  r.send({ type: 'finish' })
  r.send({ type: 'townRest' })
  assert.ok(r.state.party.marks.length)
  assert.throws(() => r.send({ type: 'improve', skill: r.state.party.marks[0] }))
  r.battle()
  assert.equal(r.state.battle!.combat.stage, 'objective')
  const before = { ...r.state, objective: { kind: 'Beacon', name: 'Rattled', remaining: 1 } as const }
  const after = advance(before, { type: 'finish' })
  assert.equal(after.objective, undefined)
  assert.equal(after.party.wealth, 110)
  assert.ok(!after.party.build.skills.some((p) => p.fn === 'Flaw'))
  const other = advance(
    { ...before, objective: { ...before.objective, kind: 'Watch' } },
    { type: 'finish' }
  )
  assert.equal(other.objective!.remaining, 1)
  assert.ok(other.party.build.skills.some((p) => p.fn === 'Flaw'))
})

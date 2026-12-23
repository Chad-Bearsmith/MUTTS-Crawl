import { pick } from '../scripts/policy.ts'
import { area, challenge } from '../src/world/travel.ts'
import { clearBelfry, visitSite, enterDungeon } from '../scripts/belfry.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  journey,
  restore,
  townStock,
  encode,
  type Journey,
  type Act,
} from '../src/journey/journey.ts'
import { bonus, drop, inventory, item, resale, stock } from '../src/journey/goods.ts'
import { stepParty } from '../src/rules/party.ts'
import { quote } from '../src/rules/library.ts'
import { finished } from '../src/rules/combat.ts'

function run(seed: number) {
  // Recorded 0.8.11 purchases and decisions use the original Journey generator.
  let j = journey(seed, 0, undefined, true)
  const send = (a: Act) => (j = advance(j, a))
  function again() {
    const next = restore(encode(j))
    assert.deepEqual(next, { ...j, history: next.history })
    j = next
  }
  function engage() {
    const m = area(j)
    const available = m.sites.flatMap((s, i) =>
      s.type === 'enemy' && !j.world.cleared.includes(i) ? [i] : []
    )
    const index = available.find((i) => m.sites[i].name === 'Skirmish') ?? available[0]
    const preview = challenge(j, index)
    j = visitSite(j, index)
    assert.deepEqual(j.battle, preview)
    assert.equal(Object.keys(preview.tiers).length, 1)
  }
  function battle(lose = false) {
    engage()
    while (!finished(j.battle!.combat) && j.battle!.combat.stage !== 'defeat') {
      const {
        combat: c,
        next: { options: os },
      } = j.battle!
      assert.deepEqual(c.objectives, [])
      const o = lose
        ? (os.find((o) => o.cmd.type === 'pass') ?? os.find((o) => o.cmd.type === 'end') ?? os[0])
        : pick(j.battle!)
      assert.ok(j.battle!.picks.length < 120)
      send({ type: 'pick', index: os.indexOf(o) })
    }
  }
  return {
    send,
    again,
    clear(visit = 0) {
      j = advance(j, { type: 'townRest' })
      for (let i = 0; i < visit; i++) j = advance(enterDungeon(j, true), { type: 'useSite', index: 0 })
      j = clearBelfry(enterDungeon(j, true))
      assert.ok(j.training)
    },
    engage,
    home() {
      j = visitSite(j, 0)
    },
    battle,
    get state() {
      return j
    },
  }
}
test('Journey · retired commands, malformed identities and invalid drafts fail replay', () => {
  const data = JSON.parse(encode(journey(0, 0)))
  for (const type of ['depart', 'enter', 'return', 'dress', 'walkTown'])
    assert.throws(() => restore(JSON.stringify({ ...data, history: [{ type }] })))
  for (const identity of [
    undefined,
    null,
    {},
    { name: ' ', model: 'Rowan' },
    { name: 'Fern', model: 'unknown' },
  ])
    assert.throws(() => restore(JSON.stringify({ ...data, identity })))
  assert.throws(() => restore(JSON.stringify({ ...data, choice: 3 })))
})
test('Journey · linked solo payouts, stable scouting, uninterrupted replay', () => {
  const r = run(16)
  for (const amount of [10, 15, 20]) {
    const before = r.state
    r.battle()
    assert.equal(r.state.battle!.combat.stage, 'won')
    assert.throws(() => r.send({ type: 'townRest' }))
    // Exercise the fourth payout on the same victory without requiring a
    // fresh, wounded character to win four consecutive Skirmishes.
    if (amount === 20) {
      const capped = advance({ ...r.state, streak: 3 }, { type: 'finish' })
      assert.equal(capped.party.wealth, before.party.wealth + 20)
      assert.equal(capped.streak, 4)
    }
    r.send({ type: 'finish' })
    assert.throws(() => r.send({ type: 'finish' }))
    assert.equal(r.state.party.wealth, before.party.wealth + amount)
    if (r.state.offer) r.send({ type: 'reward', accept: false })
    r.again()
  }
  r.home()
  assert.equal(r.state.streak, 0)
})
test('Journey · a Consequence preserves Damage and marks, requires Rest, and grants no Wealth', () => {
  const r = run(1)
  r.battle(true)
  r.again()
  assert.throws(() => r.send({ type: 'flee' }), /Cannot flee/)
  const confirm = advance(r.state, { type: 'pick', index: 0 })
  assert.equal(confirm.battle!.combat.stage, 'confirm')
  assert.throws(() => advance(confirm, { type: 'flee' }), /Cannot flee/)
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
  assert.throws(() => r.send({ type: 'explore' }))
  const name = flaw.name
  assert.throws(() => r.send({ type: 'flaw', name, method: 'remove' }))
  r.send({ type: 'flaw', name, method: 'reduce' })
  assert.equal(item(r.state.party, { name }).magnitude, 9)
  assert.equal(r.state.party.wealth, 50)
  assert.equal(r.state.party.field[0].conditions.find((c) => c.origin === name)?.magnitude, 9)
  const data = JSON.parse(encode(r.state))
  data.history.push({ type: 'flaw', name, method: 'objective' })
  assert.throws(() => restore(JSON.stringify(data)), /Invalid Flaw option/)
  assert.throws(() => r.send({ type: 'flaw', name, method: 'reward' }), /No relief/)
  const s = r.state
  const paid = advance(
    { ...s, party: { ...s.party, wealth: 500 } },
    { type: 'flaw', name, method: 'remove' }
  )
  assert.equal(paid.party.wealth, 0)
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
  const r = run(17122)
  r.battle()
  r.send({ type: 'finish' })
  r.again()
  assert.equal(r.state.offer?.type, 'awardSkill')
  r.send({ type: 'reward', accept: true })
  r.home()
  r.clear()
  r.send({ type: 'training', train: [] })
  while (r.state.party.marks.length) {
    r.send({ type: 'improve', skill: r.state.party.marks[0] })
    r.send({ type: 'upgrade' })
  }
  const shelf = townStock(r.state)
  const name = shelf[1].skill.name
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
  assert.deepEqual(townStock(r.state), shelf)
  assert.equal(r.state.party.wealth, 50 - shelf[1].price)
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
  const balance = r.state.party.wealth
  r.send({ type: 'resell', skill })
  assert.equal(r.state.party.wealth, balance + Math.ceil(shelf[1].price / 4))
  assert.deepEqual(townStock(r.state), shelf)
  assert.throws(() => r.send({ type: 'buy', index: 1 }), /Unavailable/)
  r.again()
})
test('Journey · Tag Rewards cover BP, evolution is optional, and rolled additions persist', () => {
  const r = run(11)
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
  for (const [seed, name, form, visit] of [
    [10005, 'Flicker', 'Postmaster', 0],
    [58, 'Flicker', 'Geode Scarab', 2],
    [74, 'Flicker', 'Ibis Gryphon', 5],
  ] as const) {
    const t = run(seed)
    const skill = { name }
    t.clear(visit)
    t.send({ type: 'training', train: [skill] })
    t.send({ type: 'improve', skill })
    t.again()
    assert.throws(() => t.send({ type: 'upgrade', add: 3 }))
    t.send({ type: 'upgrade', add: 0, remove: t.state.party.pending?.exchanges?.[0] ?? undefined })
    t.again()
    const title = t.state.evolution!.title
    t.send({ type: 'evolve', accept: true })
    assert.equal(item(t.state.party, skill).displayName, title)
    while (t.state.party.marks.length) {
      t.send({ type: 'improve', skill: t.state.party.marks[0] })
      t.send({ type: 'upgrade' })
    }
    t.send({ type: 'townRest' })
    t.engage()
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

test('Narrative Compel pays 20 BP and replay preserves the current award pool', () => {
  const start = journey(23, 0, undefined, true)
  const next = bonus(start.party, drop(275, 1))
  assert.ok(next?.type === 'awardTag')
  assert.deepEqual(next.tag, { id: 'bane.compel-x', x: 'Count Stars' })
  const original = item(start.party, next.skill)
  const after = item(stepParty(start.party, next), next.skill)
  assert.equal(after.points - original.points, 20)
  assert.equal(after.total, original.total)
  assert.ok(after.labels.includes('Compel Count Stars'))
  const saved = encode(advance(start, { type: 'explore' }))
  const resumed = restore(saved)
  assert.deepEqual(bonus(resumed.party, drop(275, 1)), next)
  const moved = advance(resumed, { type: 'stride', dir: 1 })
  assert.deepEqual(restore(encode(moved)), moved)
  for (const key of ['rewardsFrom', 'offersFrom'])
    assert.throws(() => restore(JSON.stringify({ ...JSON.parse(saved), [key]: 1 })), /Invalid Journey/)
})

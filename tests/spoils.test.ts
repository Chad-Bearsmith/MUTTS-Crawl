import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  journey,
  dungeonGenerator,
  sharedBaneGenerator,
  advance,
  restore,
  encode,
  type Journey,
} from '../src/journey/journey.ts'
import { dungeonRisk, finds, secured } from '../src/journey/spoils.ts'
import { here } from '../src/dungeon/explore.ts'
import { approach, use, visit } from '../scripts/play-route.ts'
import { clearGuard, fightGuardian } from '../scripts/belfry.ts'
import { pick } from '../scripts/policy.ts'
import { consequence } from '../src/rules/combat.ts'

function loot(j: Journey) {
  const sites = here(j.dungeon!).sites
  const key = sites.findIndex((t) => t.kind === 'key')
  if (key >= 0) j = use(j, key)
  j = use(
    j,
    sites.findIndex((t) => t.kind === 'valve')
  )
  for (const [i, t] of sites.entries()) if (t.kind === 'chest' || t.kind === 'secret') j = use(j, i)
  return j
}
function engage(j: Journey, guardian = true) {
  const index = here(j.dungeon!).spawns.findIndex((t) => !!t.guardian === guardian)
  return advance(approach(j, index, true), { type: 'engage', index })
}
const owns = (j: Journey, name: string) => j.party.build.skills.some((p) => p.name === name)
function replay(j: Journey) {
  const copy = restore(encode(j))
  assert.deepEqual(copy.party, j.party)
  assert.equal(copy.earnings, j.earnings)
  assert.deepEqual(finds(copy), finds(j))
  return copy
}

test('Review 35 · guardian victory alone does not secure combat pay, chest coins or equipment', () => {
  const taken = loot(visit(journey(0, 0), 17))
  assert.equal(taken.earnings, 5)
  const won = replay(clearGuard(taken))
  assert.deepEqual(finds(won), ['Rainfall Tonic', 'Radiant Shroud'])
  assert.equal(dungeonRisk(won), 15)
  assert.equal(secured(won), 100)
  const left = replay(use(won, 0))
  assert.equal(left.party.wealth, 100)
  assert.equal(left.market.cycle, 0)
  assert.ok(!left.training)
  for (const name of finds(won)) assert.ok(!owns(left, name))
  const done = replay(use(won, 1))
  assert.equal(done.earnings, 0)
  assert.equal(secured(done), 145)
  assert.equal(done.market.cycle, 1)
  assert.deepEqual(finds(done), [])
  const home = replay(use(done, 1))
  assert.ok(home.training)
  const fled = replay(advance(engage(done, false), { type: 'flee' }))
  for (const j of [home, fled]) {
    assert.equal(j.party.wealth, 145)
    for (const name of finds(won)) assert.ok(owns(j, name))
  }
})

test('Review 35 · a purchase uses secured funds and remains after retreat or Flee', () => {
  const j = loot(visit(journey(1, 0), 16))
  const index = here(j.dungeon!).sites.findIndex((t) => t.kind === 'merchant')
  const buy = advance(approach(j, index), { type: 'useSite', index, buy: 0 })
  assert.equal(buy.party.wealth, 13)
  assert.equal(secured(buy), 0)
  assert.throws(() => advance(buy, { type: 'useSite', index, buy: 1 }), /secured Wealth/)
  for (const back of [use(buy, 0), advance(engage(buy), { type: 'flee' })]) {
    assert.equal(replay(back).party.wealth, 0)
    assert.ok(owns(back, 'Gatekeeper Clasp'))
    for (const name of finds(j)) assert.ok(!owns(back, name))
  }
  // Old commands paid with earnings first. Continue the same visit with new rules.
  const old = JSON.parse(encode(buy))
  delete old.economyFrom
  const past = restore(JSON.stringify(old))
  assert.equal(past.earnings, 0)
  assert.equal(secured(past), 13)
  const left = replay(use(past, 0))
  assert.equal(left.party.wealth, 13)
  assert.ok(!owns(left, 'Acid Crook') && owns(left, 'Gatekeeper Clasp'))
  const archived = JSON.parse(encode(left))
  delete archived.economyFrom
  const banked = restore(JSON.stringify(archived))
  assert.ok(owns(banked, 'Acid Crook'))
  assert.deepEqual(finds(banked), [])
})

test('Review 35 · Consequence forfeits both finds and excludes gear from Rattled', () => {
  // Match the original 0.8.22 visit, including its order of acquisitions.
  const j = [2, 5, 4, 3].reduce(
    (run, i) => use(run, i),
    visit(journey(1, 0, undefined, undefined, dungeonGenerator), 16)
  )
  const pc = j.party.field[0]
  const gear = pc.catalog.filter((i) => i.purchase.unsecured)
  assert.ok(gear.length)
  const fallback = consequence({ ...pc, catalog: gear }, 42)
  assert.ok(fallback.bindings.some((b) => b.id === 'flaw-bane.hinder-initiative'))
  // Deliberately yield the fight. The default policy can win it under SRD 42.
  const left = replay(
    clearGuard(j, (run) => {
      while (run.battle!.combat.stage !== 'defeat') {
        const b = run.battle!
        assert(b.picks.length < 180)
        const options = b.next.options
        const wait =
          options.find((o) => o.cmd.type === 'pass') ??
          options.find((o) => o.cmd.type === 'end') ??
          pick(b)
        run = advance(run, { type: 'pick', index: options.indexOf(wait) })
      }
      return fightGuardian(run)
    })
  )
  assert.equal(left.party.wealth, 100)
  assert.equal(left.place, 'town')
  assert.match(left.message, /Rattled/)
  for (const name of finds(j)) assert.ok(!owns(left, name))
  const flaw = left.party.build.skills.find((p) => p.name === 'Rattled')!
  assert.ok(flaw.bindings.some((b) => b.x === 'Wash Clean'))
  // Saved after accepting in 0.8.22, the original Rattled still prevents a sale.
  const archived = JSON.parse(encode(left))
  delete archived.economyFrom
  const accepted = restore(JSON.stringify(archived))
  assert.ok(owns(accepted, 'Acid Crook'))
  assert.throws(
    () => advance(accepted, { type: 'resell', skill: { name: 'Acid Crook' } }),
    /Rattled.*Acid Crook/
  )
  // Saved before answering, the offer must point to a Skill the survivor keeps.
  archived.history.splice(-2)
  const pending = restore(JSON.stringify(archived))
  assert.equal(pending.battle!.combat.stage, 'defeat')
  assert.deepEqual(pending.battle!.combat.offer, flaw)
  const resumed = replay(fightGuardian(pending))
  assert.ok(!owns(resumed, 'Acid Crook'))
})

test('Review 35 · gear handed to an Independent in combat is still forfeited on Flee', () => {
  let j = engage(loot(visit(journey(15, 2), 17)))
  const b = j.battle!
  j = advance(j, { type: 'pick', index: b.next.options.indexOf(pick(b)) })
  const index = j.battle!.next.options.findIndex(
    ({ cmd }) => cmd.type === 'transfer' && cmd.name === 'Radiant Shroud' && cmd.to === 'player/Crest'
  )
  j = replay(advance(j, { type: 'pick', index }))
  assert.ok(finds(j).includes('Radiant Shroud'))
  const back = replay(advance(j, { type: 'flee' }))
  assert.equal(back.party.wealth, 100)
  assert.doesNotMatch(JSON.stringify(back.party), /Radiant Shroud|Bloom Pendant/)
})

test('Review 35 · a safe return still secures overworld pay, Flee forfeits it', () => {
  const out = fightGuardian(visit(journey(17, 0), 68))
  assert.equal(out.earnings, 10)
  const inside = visit(out, 16)
  const index = here(inside.dungeon!).sites.findIndex((t) => t.kind === 'merchant')
  const prior = advance(approach(inside, index), { type: 'useSite', index, buy: 1 })
  const recorded = JSON.parse(encode(prior))
  delete recorded.economyFrom
  const resumed = loot(restore(JSON.stringify(recorded)))
  assert.ok(resumed.earnings > 0)
  assert.equal(dungeonRisk(resumed), resumed.earnings)
  assert.equal(replay(use(resumed, 0)).party.wealth, 90)
  const j = loot(inside)
  assert.equal(dungeonRisk(j), j.earnings - 10)
  assert.equal(replay(use(j, 0)).party.wealth, 110)
  assert.equal(replay(advance(engage(j, false), { type: 'flee' })).party.wealth, 100)
})

test('Review 35 · a permanent combat Skill stays when the player leaves without the loot', () => {
  // Use a v14 victory and Skill award that is reachable under SRD 42.
  let j = engage(loot(visit(journey(128, 1, undefined, undefined, sharedBaneGenerator), 16)), false)
  while (j.battle!.next.options.length) {
    const b = j.battle!
    assert.ok(b.picks.length < 180)
    j = advance(j, { type: 'pick', index: b.next.options.indexOf(pick(b)) })
  }
  j = advance(j, { type: 'finish' })
  assert.ok(j.offer?.type === 'awardSkill')
  const name = j.offer.skill.name
  assert.ok(finds(j).length)
  const home = replay(use(advance(j, { type: 'reward', accept: true }), 0))
  assert.equal(home.party.wealth, 100)
  for (const item of finds(j)) assert.ok(!owns(home, item))
  assert.ok(owns(home, name))
})

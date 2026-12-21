// Crawl designer ruling · fleeing ends combat and returns to the nearest town.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { visit, approach, use } from '../scripts/play-route.ts'
import { pick } from '../scripts/policy.ts'
import { advance, encode, type Journey } from '../src/journey/journey.ts'
import { valleyJourney as journey } from '../scripts/valley-fixture.ts'
import { parseSave } from '../src/journey/saves.ts'
import { canFlee, finished } from '../src/rules/combat.ts'
import { area, nearestTown } from '../src/world/travel.ts'
import { townName } from '../src/world/region.ts'

const flee = (j: Journey) => advance(j, { type: 'flee' })
function playUntil(j: Journey, done: (j: Journey) => boolean) {
  for (let i = 0; i < 100; i++) {
    if (done(j)) return j
    const run = j.battle!
    j = advance(j, { type: 'pick', index: run.next.options.indexOf(pick(run)) })
  }
  throw Error('Expected decision never appeared')
}

test('Flee · keep wounds, leave the Enemy and travel from the closest town after reload', () => {
  const start = visit(journey(0, 0), 10)
  const j = playUntil(start, (j) => j.battle!.combat.state.field[0].damage > 0)
  const pc = j.battle!.combat.state.field[0]
  assert.equal(j.world.town, 0)
  assert.equal(nearestTown(j), 1)
  const back = flee(j)
  assert.equal(back.world.town, 1)
  assert.equal(back.place, 'town')
  assert.equal(back.battle, undefined)
  assert.equal(back.world.fighting, undefined)
  assert.deepEqual(back.world.cleared, [])
  assert.equal(back.wins, 0)
  assert.equal(back.offer, undefined)
  assert.equal(back.party.field[0].damage, pc.damage)
  assert.equal(back.party.field[0].ap, 0)
  assert.deepEqual(back.party.build.skills, j.party.build.skills)
  assert.equal(j.world.fighting, 10)
  assert.deepEqual(parseSave(encode(back)), back)
  const again = visit(back, 10)
  assert.deepEqual(again.battle!.contract, start.battle!.contract)
  assert.equal(again.battle!.combat.state.field[0].damage, pc.damage)
  assert.equal(again.battle!.combat.state.field.find((u) => !u.allied)!.damage, 0)
  assert.deepEqual(parseSave(encode(again)), again)
})

test('Flee · preserve earned marks at zero AP, never skip Critical costs or completed outcomes', () => {
  // Recorded 0.8.11 purchases and decisions use the original Journey generator.
  const j = journey(35, 0, undefined, true)
  assert.throws(() => flee(j))
  const start = visit(j, 8)
  const reaction = playUntil(start, (j) => j.battle!.next.title === 'Reaction')
  assert.equal(flee(reaction).place, 'town')
  const critical = playUntil(reaction, (j) => !!j.battle!.combat.critical)
  assert.throws(() => flee(critical), /Cannot flee/)
  const empty = playUntil(critical, (j) => !j.battle!.combat.state.field[0].ap)
  assert.ok(canFlee(empty.battle!.combat))
  const back = flee(empty)
  assert.ok(back.party.marks.length)
  assert.deepEqual(parseSave(encode(back)), back)
  assert.throws(() => flee(back))
  const won = playUntil(empty, (j) => finished(j.battle!.combat))
  assert.equal(won.battle!.combat.stage, 'won')
  assert.throws(() => flee(won), /Cannot flee/)
  const paid = advance(won, { type: 'finish' })
  const next = visit(paid.offer ? advance(paid, { type: 'reward', accept: false }) : paid, 10)
  const retreat = flee(next)
  assert.equal(next.earnings, 10)
  assert.equal(retreat.party.wealth, 100)
  assert.equal(retreat.streak, 0)
  assert.equal(retreat.wins, 1)
  assert.deepEqual(retreat.world.cleared, [8])
  assert.deepEqual(parseSave(encode(retreat)), retreat)
})

test('Flee · abandon either dungeon, lose only unbanked earnings and generate a fresh visit', () => {
  for (const entrance of [2, 3]) {
    const town = entrance === 2 ? 0 : 1
    const start = visit(journey(0, 0), entrance)
    const looted = entrance === 2 ? use(start, 5) : start
    const fight = advance(approach(looted, 0, true), { type: 'engage', index: 0 })
    assert.equal(fight.earnings, entrance === 2 ? 7 : 0)
    const back = flee(parseSave(encode(fight)))
    assert.equal(back.place, 'town')
    assert.equal(back.world.town, town)
    assert.equal(back.world.pos, area(back).sites[town].pos)
    assert.ok(back.message.includes(townName(back.seed, town)))
    assert.equal(back.party.wealth, 100)
    assert.equal(back.earnings, 0)
    assert.equal(back.dungeon, undefined)
    assert.equal(back.training, undefined)
    assert.equal(back.world.completions, 0)
    assert.deepEqual(parseSave(encode(back)), back)
    const fresh = visit(back, entrance)
    assert.notEqual(fresh.dungeon!.maps[0].seed, fight.dungeon!.maps[0].seed)
    assert.equal(fresh.visits, 2)
  }
})

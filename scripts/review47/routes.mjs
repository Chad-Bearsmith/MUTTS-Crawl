// Run synthetic high-tier parties through the real travel, combat, gear,
// forfeiture, reload and settlement commands. This is not a survival forecast.
import assert from 'node:assert/strict'
import { load } from '../review27/expanded.mjs'
import { fixture, players } from '../review27/fixtures.mjs'
import { canFlee } from '../../src/rules/combat.ts'
import { party } from '../../src/rules/party.ts'
import { journey, playAction as act, payout, townStock } from '../../src/journey/journey.ts'
import { restock } from '../../src/journey/market.ts'
import { inventory, partyLooks, resale } from '../../src/journey/goods.ts'
import { clearPay } from '../../src/journey/economy.ts'
import { decodeState, encodeState } from '../../src/journey/direct.ts'
import { finds, secured } from '../../src/journey/spoils.ts'
import { here } from '../../src/dungeon/explore.ts'
import { visit, approach, use } from '../play-route.ts'
import { choice } from '../review12.mjs'
function restore(j) {
  const copy = decodeState(encodeState(j))
  assert.deepEqual(townStock(j), townStock(copy))
  assert.equal(j.party.wealth, copy.party.wealth)
  return copy
}
async function run(i, bp) {
  const { seed, choice: card } = players[i]
  const expanded = process.argv.includes('--expanded')
  if (expanded) bp = 300
  let j = journey(seed, card)
  j.party = { ...j.party, ...party(expanded ? load(i).build : fixture(i, bp, 'innate'), j.party.rng) }
  j.looks = partyLooks(j.party, j.seed, j.looks)
  j.market = restock(j.party, 0)
  const bank = j.party.wealth
  j = restore(visit(j, i % 2 ? 16 : 17))
  let money = 0,
    wins = 0,
    dropped = 0
  const limit = j.dungeon.wealthBP
  for (let floor = 0; j.dungeon; floor++) {
    const m = here(j.dungeon)
    for (const kind of ['key', 'valve', 'chest', 'secret'])
      for (const [n, t] of m.sites.entries())
        if (t.kind === kind) {
          const before = j.party.wealth
          j = use(j, n)
          money += j.party.wealth - before
        }
    j = restore(j)
    dropped = finds(j).length
    assert.equal(secured(j), bank)
    if (!floor) {
      const back = restore(use(j, 0))
      assert.equal(back.party.wealth, bank)
      assert(!inventory(back.party).some(({ p }) => p.labels.includes('Transferable')))
      assert.equal(back.market.cycle, 0)
    }
    const guard = m.spawns.findIndex((s) => s.guardian)
    if (guard >= 0) {
      while (j.dungeon.scenes < 3 && j.party.field.some((u) => u.damage > 0)) {
        j = act(j, { type: 'beginCamp' })
        for (const u of j.party.field)
          if (u.damage && !j.camp.offer) j = act(j, { type: 'activity', actor: u.id })
        j = act(j, j.camp.offer ? { type: 'campDefeat', choice: 'consequence' } : { type: 'endCamp' })
        if (!j.dungeon) break
      }
      if (!j.dungeon) break
      j = restore(act(approach(j, guard, true), { type: 'engage', index: guard }))
      const fee = payout(j),
        used = {}
      while (j.battle.next.options.length) {
        const b = j.battle
        if (b.picks.length >= 500 && canFlee(b.combat)) {
          j = restore(act(j, { type: 'flee' }))
          assert.equal(j.party.wealth, bank)
          assert.equal(j.market.cycle, 0)
          assert(!inventory(j.party).some(({ p }) => p.labels.includes('Transferable')))
          return { i, bp, limit, wins, cleared: false, fled: true, forfeited: money, dropped }
        }
        assert(b.picks.length < 550)
        const selected = choice(b.combat, b.next, used)
        j = act(j, { type: 'pick', index: b.next.options.indexOf(selected) })
      }
      const won = j.battle.combat.stage === 'won'
      j = act(j, { type: 'finish' })
      if (!won) break
      money += fee
      wins++
      assert.equal(j.party.wealth, bank + money)
      if (j.offer) j = act(j, { type: 'reward', accept: false })
    }
    j = use(j, 1)
    if (j.dungeon.complete) {
      money += clearPay(limit)
      j = restore(j)
      assert.equal(j.party.wealth, bank + money)
      assert.equal(secured(j), bank + money)
      assert.equal(j.market.cycle, 1)
      j = restore(use(j, 1))
      assert(j.training)
      let sales = 0
      j = act(j, { type: 'training', train: [] })
      while (j.party.pending || j.party.phase === 'improve') {
        j = act(j, j.party.pending ? { type: 'upgrade' } : { type: 'improve', skill: j.party.marks[0] })
      }
      for (const { ref, p } of inventory(j.party))
        if (p.labels.includes('Transferable')) {
          const price = resale(j.party, ref).price
          j = act(j, { type: 'resell', skill: ref })
          sales += price
        }
      assert.equal(restore(j).party.wealth, bank + money + sales)
      return { i, bp, limit, wins, cleared: true, money, sales }
    }
  }
  assert.equal(j.party.wealth, bank)
  assert.equal(j.market.cycle, 0)
  assert(!inventory(j.party).some(({ p }) => p.labels.includes('Transferable')))
  return { i, bp, limit, wins, cleared: false, forfeited: money, dropped }
}
for (let i = Number(process.argv[2] ?? 0); i < Number(process.argv[3] ?? 16); i++) {
  console.log(JSON.stringify(await run(i, [200, 225, 250, 275, 300][i % 5])))
}

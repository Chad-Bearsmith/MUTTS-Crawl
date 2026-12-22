import assert from 'node:assert/strict'
import test from 'node:test'
import { combatPay, clearPay, treasurePay, unitPay, price } from '../src/journey/economy.ts'
import { budget, enemyPackages } from '../src/rules/creation.ts'
import { journey, playAction, restore, encode, townStock, payout } from '../src/journey/journey.ts'
import { decodeState, encodeState } from '../src/journey/direct.ts'
import { stock, inventory, item, resale } from '../src/journey/goods.ts'
import { dungeonStock } from '../src/dungeon/expedition.ts'
import { visit } from '../scripts/play-route.ts'
import { fixedCompanion, restock, townOffers } from '../src/journey/market.ts'
import { linkedTool } from '../src/journey/merchandise.ts'
import { stepParty, trainingFee, type Party } from '../src/rules/party.ts'
import { equipmentFusionFee, fusionKind, fusionQuote } from '../src/rules/progression.ts'
import { powerValue } from '../src/encounters/scaling.ts'
import { training } from '../src/rules/advancement.ts'

test('47 · scale only Wealth. Count the original roster once and preserve starting values', () => {
  const prices = [200, 450, 700, 1950, 3200, 9450, 15700, 46950, 78200]
  const pay = [10, 16, 23, 54, 85, 241, 398, 1179, 1960]
  for (const tier of enemyPackages) {
    const bp = budget(tier).limit,
      n = (bp - 100) / 25
    assert.equal(price(bp), prices[n])
    assert.equal(combatPay(0, [tier]), pay[n])
    assert.equal(combatPay(1, [tier]), Math.round(pay[n] * 1.5))
    assert.equal(combatPay(8, [tier]), 2 * pay[n])
    assert.equal(clearPay(bp), 3 * pay[n])
    assert.equal(treasurePay(0, bp), Math.round(pay[n] / 2))
    assert.equal(treasurePay(10, bp), Math.round(pay[n] * 1.5))
  }
  assert.equal(combatPay(0, ['Heroic Foe', 'Basic Foe']), 33)
  assert.equal(combatPay(1, ['Mythic Elite', 'Mythic Foe']), 2366)
  const j = journey(12, 0)
  assert.equal(payout(j, { enemy0: 'Basic Foe', enemy1: 'Basic Foe' }), 20)
  assert.equal(payout(j, { enemy0: 'Basic Foe', enemy1: 'Basic Foe' }, false), 10)
  assert.equal(unitPay(100), 10)
})

test('47 · 300 BP Markets and dungeon stock retain cheap options, fixed prices and frozen shelves', () => {
  const j = journey(12, 0)
  // Only the point budgets matter for the frozen Market snapshot.
  const s = structuredClone(j.party)
  for (const p of s.build.skills) p.points = 300
  const m = restock(s, 5)
  assert.equal(m.limit, 300)
  const seen = new Set<string>()
  for (let seed = 0; seed < 160; seed++) {
    const offers = townOffers(seed, false, m, true)
    assert(offers.some((o) => o.price <= 200))
    for (const [n, w] of offers.entries()) {
      assert.equal(
        w.price,
        [w.skill, ...(w.attachments ?? [])].reduce((t, p) => t + price(p.points), 0)
      )
      if (w.skill.points === 300) seen.add(w.independent ? 'independent' : String(n))
      if (w.attachments) assert(w.skill.points + w.attachments[0].points <= 300)
    }
    if (stock(seed, 0, false, s, false, 300).some((o) => o.skill.points === 300)) seen.add('trader')
    if (stock(seed, 0, false, s, false, 300, true).some((o) => o.skill.points === 300)) seen.add('loot')
  }
  assert.deepEqual(seen, new Set(['0', '1', '2', 'independent', 'trader', 'loot']))
  j.market = m
  const before = townStock(j)
  j.party.wealth = 999999
  assert.deepEqual(townStock(decodeState(encodeState(j))), before)
  const old = restock(s, 5, false, false)
  assert.equal(old.limit, undefined)
  assert(townOffers(1, true, old, true).every((o) => o.skill.points <= 150))
})

test('47 · current and previous dungeon visits retain their own trader, payout and objective through reload', () => {
  const j = visit(journey(0, 0), 17)
  const d = j.dungeon!
  assert.equal(d.wealthBP, 100)
  const old = JSON.parse(encode(j))
  delete old.scalingFrom
  const prior = restore(JSON.stringify(old))
  assert.equal(prior.dungeon!.wealthBP, undefined)
  assert.equal(payout(prior, { enemy0: 'Mythic Boss' }), 10)
  assert.equal(payout(j, { enemy0: 'Mythic Boss' }), 1960)
  assert.deepEqual(restore(encode(j)).dungeon, d)
  const next = decodeState(encodeState(j))
  assert.deepEqual(dungeonStock(d, 123, j.party), dungeonStock(next.dungeon!, 123, journey(21, 0).party))
  assert.equal(decodeState(encodeState(prior)).dungeon!.wealthBP, undefined)
  const invalid = structuredClone(j)
  invalid.dungeon!.wealthBP = 300
  assert.throws(() => decodeState(encodeState(invalid)))
})

const lens = linkedTool(1, false),
  guard = linkedTool(0, true, 175)
const primary = { name: lens.skill.name },
  secondary = { name: guard.skill.name }
const fuse = { type: 'fuse', primary, secondary } as const
function kit(seed = 12) {
  const j = journey(seed, 0)
  j.party.wealth = 3000
  for (const o of [lens, guard]) j.party = stepParty(j.party, { type: 'buyEquipment', ...o })
  return j
}
test('47 · Fuse two linked items. Only the primary main Skill gains BP, linked school and ownership stay fixed', () => {
  const j = kit()
  const power = powerValue(j.party.build)
  const quote = fusionQuote(j.party.build, primary, secondary)
  assert.deepEqual(quote.attached, ['Frost Grip'])
  assert.deepEqual(quote.lost, ['Return Heat'])
  assert.equal(quote.main.points, 130)
  assert.equal(quote.cost, 10)
  const preview = playAction(j, fuse)
  const after = decodeState(encodeState(preview))
  assert.equal(after.party.wealth, j.party.wealth - quote.cost)
  assert.equal(after.party.pending!.choices.length, 3)
  assert.deepEqual(after.party.pending, preview.party.pending)
  const keep = item(after.party, primary)
  for (const id of ['reward-unique.transferable', 'reward-restriction.no-improvement', 'damage.cold']) {
    const remove = keep.bindings.findIndex((t) => t.id === id)
    assert(remove > 0)
    assert.throws(() => playAction(after, { type: 'upgrade', remove }))
  }
  for (const add of [undefined, 0, 1, 2]) {
    const remove = add === undefined ? undefined : (after.party.pending!.exchanges?.[add] ?? undefined)
    const result = decodeState(encodeState(playAction(after, { type: 'upgrade', add, remove })))
    const s = result.party
    assert.equal(s.wealth, after.party.wealth)
    assert.equal(powerValue(s.build), power)
    assert.equal(item(s, primary).points, 130)
    assert(item(s, primary).labels.includes('No Improvement'))
    assert(item(s, primary).labels.includes('Transferable'))
    assert.equal(item(s, { name: 'Frost Grip' }).points, 25)
    assert.throws(() => item(s, { name: 'Return Heat' }))
    assert.throws(() => item(s, secondary))
    assert.throws(() => trainingFee(s, primary))
    assert.throws(() => stepParty(s, { type: 'awardTag', skill: primary, tag: { id: 'unique.lucky' } }))
    assert.equal(resale(s, primary).price, Math.ceil((price(130) + price(25)) / 4))
  }
})

test('47 · no mixed Fusion, finite Uses, fixed bodies, unbanked finds, split sets or overdrafts', () => {
  let s = kit().party
  const tonic = stock(11, 0)[1],
    fixed = fixedCompanion(8, 150, false, s.build.skills)
  for (const o of [tonic, fixed]) s = stepParty(s, { type: 'buyEquipment', ...o })
  for (const name of [tonic.skill.name, fixed.skill.name, 'Frost Grip', s.build.skills[0].name]) {
    for (const pair of [
      [primary, { name }],
      [{ name }, primary],
    ])
      assert.throws(() => fusionQuote(s.build, pair[0], pair[1]))
  }
  const found = structuredClone(s)
  item(found, secondary).unsecured = true
  assert.throws(() => stepParty(found, fuse))
  const empty = { ...s, wealth: 9 }
  assert.throws(() => stepParty(empty, fuse), /Wealth/)
  assert.equal(empty.wealth, 9)
  assert.equal(
    inventory(empty).filter((i) => fusionKind(empty.build, i.ref, i.p) === 'Equipment').length,
    2
  )
  assert.throws(() => stepParty(s, { ...fuse, pairs: [] }))
})

test('47 · transferred equipment belongs to one owner and retains its attachments on resale', () => {
  let s = kit(106).party
  const [a, b] = s.field,
    independent = b.body!.name
  const give = (s: Party, name: string) => stepParty(s, { type: 'transfer', from: a.id, to: b.id, name })
  s = give(s, primary.name)
  const ref = { ...primary, independent }
  assert.throws(() => stepParty(s, { ...fuse, primary: ref }))
  s = give(s, secondary.name)
  const start = powerValue(s.build)
  s = stepParty(s, { type: 'fuse', primary: ref, secondary: { ...secondary, independent } })
  s = stepParty(s, { type: 'upgrade', add: 0, remove: s.pending!.exchanges?.[0] ?? undefined })
  assert.equal(powerValue(s.build), start)
  const result = stepParty(s, { type: 'sell', skill: ref, price: resale(s, ref).price })
  assert.equal(result.wealth, s.wealth + resale(s, ref).price)
  assert(!inventory(result).some((i) => i.p.name === 'Frost Grip'))
})

test('47 · crossing a price step cannot turn Fusion into extra sale income', () => {
  const sale = (n: number) => Math.ceil(price(n) / 4)
  for (let a = 50; a <= 325; a++)
    for (let b = 50; b <= 325; b++) {
      const c = Math.ceil((a + b) / 2) + 25
      if (c <= a) continue
      const cost = equipmentFusionFee(a, b, c)
      assert(cost >= 5 * training(a))
      assert(sale(c) - cost <= sale(a) + sale(b))
    }
  assert.equal(equipmentFusionFee(275, 300, 313), 8575)
  assert.equal(equipmentFusionFee(300, 300, 325), 31250)
})

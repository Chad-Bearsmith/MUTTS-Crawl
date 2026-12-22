// Exercise player commands, including declining an Upgrade, on actual Market combinations.
import assert from 'node:assert/strict'
import { journey } from '../../src/journey/journey.ts'
import { item, resale } from '../../src/journey/goods.ts'
import { restock, townOffers } from '../../src/journey/market.ts'
import { durable } from '../../src/rules/equipment.ts'
import { stepParty } from '../../src/rules/party.ts'
import { fusionQuote } from '../../src/rules/progression.ts'
import { powerValue } from '../../src/encounters/scaling.ts'
const stats = { pairs: 0, linked: 0, above300: 0, outcomes: 0, choices: [0, 0, 0, 0], effects: {} }
for (let i = 0; i < 8; i++) {
  const base = journey(12 + i, 0).party
  const snapshot = restock(base, i)
  const bp = 100 + 25 * (i + 1)
  if (bp > 150) snapshot.limit = bp
  const stock = []
  for (let n = 0; n < 70; n++)
    for (const w of townOffers(i * 100 + n, !!(n % 2), snapshot, true)) {
      if (durable([w.skill, ...(w.attachments ?? [])], w.skill)) stock.push(w)
    }
  const buy = (s, w) => stepParty(s, { type: 'buyEquipment', ...w })
  for (const [index, a] of stock.slice(0, Number(process.argv[2] ?? 40)).entries()) {
    const b = stock
      .slice(index + 1)
      .find((w) => w.skill.name !== a.skill.name && w.skill.points > a.skill.points - 50)
    if (!b) continue
    const primary = { name: a.skill.name },
      secondary = { name: b.skill.name }
    let before
    try {
      before = buy(buy({ ...base, wealth: 500000 }, a), b)
    } catch (e) {
      if (/duplicate|already|owned/i.test(e.message)) continue
      throw e
    }
    const plan = fusionQuote(before.build, primary, secondary)
    const power = powerValue(before.build)
    const value = before.wealth + resale(before, primary).price + resale(before, secondary).price
    const fused = stepParty(before, { type: 'fuse', primary, secondary })
    const { choices, exchanges } = fused.pending
    stats.choices[choices.length]++
    stats.pairs++
    if (a.attachments || b.attachments) stats.linked++
    if (plan.main.points > 300) stats.above300++
    stats.effects[a.skill.fn] = (stats.effects[a.skill.fn] ?? 0) + 1
    for (const add of [undefined, ...choices.keys()]) {
      const result = stepParty(fused, {
        type: 'upgrade',
        add,
        remove: add === undefined ? undefined : (exchanges?.[add] ?? undefined),
      })
      const p = item(result, primary)
      assert.equal(p.points, plan.main.points)
      assert(durable(result.build.skills, p))
      assert.equal(powerValue(result.build), power)
      assert.equal(result.wealth, before.wealth - plan.cost)
      for (const name of plan.attached) assert.deepEqual(item(result, { name }), item(before, { name }))
      for (const name of [secondary.name, ...plan.lost]) assert.throws(() => item(result, { name }))
      const sale = resale(result, primary).price
      assert(result.wealth + sale <= value)
      const sold = stepParty(result, { type: 'sell', skill: primary, price: sale })
      assert.equal(sold.wealth, result.wealth + sale)
      for (const name of [primary.name, ...plan.attached]) assert.throws(() => item(sold, { name }))
      stats.outcomes++
    }
  }
  console.log(JSON.stringify({ bp, ...stats }))
}

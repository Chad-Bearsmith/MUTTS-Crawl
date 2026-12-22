// Price & shelf enumeration. Restock indices after 0 are synthetic projections
// with build held fixed. Fusion actions use unmodified opening Journeys.
import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync } from 'node:fs'
import { journey, advance, townStock, encode, restore, removal } from '../../src/journey/journey.ts'
import { inventory, price, resale } from '../../src/journey/goods.ts'
import { training } from '../../src/rules/advancement.ts'
import { trainingFee } from '../../src/rules/party.ts'
import { rewardTagged, fusionQuote } from '../../src/rules/progression.ts'
import { powerValue } from '../../src/encounters/scaling.ts'
import { players } from '../review27/fixtures.mjs'
const dir = '.artifacts/review35/'
mkdirSync(dir, { recursive: true })
const shelves = [],
  drafts = [],
  pairs = [],
  buys = []
const errors = {}
const attack = (b) =>
  [...b.skills, ...b.independent.flatMap((s) => s.skills)].some((p) => p.labels.includes('Attack'))
const role = (p) =>
  ['Attack', 'Defend', 'Recover', 'Move', 'Support', 'Remove'].find((l) => p.labels.includes(l)) || p.fn
function verify(j) {
  assert.equal(encode(restore(encode(j))), encode(j))
}
for (const [i, { seed, choice, plan }] of players.entries()) {
  const j = journey(seed, choice),
    s = j.party
  assert.equal(s.wealth, 100)
  const kit = inventory(s).filter(({ p }) => !['Flaw', 'Universal'].includes(p.fn) && !rewardTagged(p))
  const upkeep = kit.reduce((a, { ref }) => a + trainingFee(s, ref), trainingFee(s, { name: 'Health' }))
  drafts.push({
    i,
    seed,
    choice,
    plan,
    upkeep,
    skills: kit.length,
    power: powerValue(s.build),
    hasAttack: attack(s.build),
  })
  for (const a of kit)
    for (const b of kit) {
      if (
        a === b ||
        a.ref.independent !== b.ref.independent ||
        (a.p.fn === 'Independent') !== (b.p.fn === 'Independent')
      )
        continue
      const action = {
        type: 'fuse',
        primary: a.ref,
        secondary: b.ref,
        ...(a.p.fn === 'Independent' ? { pairs: [] } : {}),
      }
      let q, mid, after
      try {
        q = fusionQuote(s.build, a.ref, b.ref, action.pairs)
        mid = advance(j, action)
        after = advance(mid, { type: 'upgrade' })
      } catch (e) {
        errors[e.message] = (errors[e.message] || 0) + 1
        continue
      }
      assert.equal(q.cost, 5 * trainingFee(s, a.ref))
      assert.equal(after.party.wealth, 100 - q.cost)
      assert.equal(q.main.points, Math.ceil((a.p.points + b.p.points) / 2) + 25)
      const items = inventory(after.party)
      for (const [ref, pts] of [
        [a.ref, q.main.points],
        [b.ref, undefined],
      ])
        assert.equal(
          items.find((k) => k.ref.name === ref.name && k.ref.independent === ref.independent)?.p.points,
          pts
        )
      assert(!after.party.pending)
      assert.deepEqual(townStock(after), townStock(j))
      pairs.push({
        i,
        owner: a.ref.independent || 'Player',
        primary: a.p.name,
        secondary: b.p.name,
        old: a.p.points,
        spent: b.p.points,
        new: q.main.points,
        cost: q.cost,
        options: mid.party.pending.choices.length,
        power: powerValue(after.party.build),
        lostAttack: attack(s.build) && !attack(after.party.build),
      })
      if (i % 8 === 0 && pairs.filter((p) => p.i === i).length === 1) verify(after)
    }
  for (let town = 0; town < 16; town++) {
    let prev
    for (let cycle = 0; cycle < 8; cycle++) {
      const view = { ...j, world: { ...j.world, town }, market: { ...j.market, cycle } }
      const stock = townStock(view)
      assert.equal(stock.length, 3)
      const offer = stock.map(({ skill: p, price: cost }, slot) => {
        assert(p.labels.includes('No Improvement') && p.labels.includes('Transferable'))
        assert.equal(cost, price(p.points))
        return [
          p.name,
          p.points,
          cost,
          role(p),
          prev?.[slot].skill.name === p.name,
          JSON.stringify(prev?.[slot]) === JSON.stringify(stock[slot]),
        ]
      })
      shelves.push({ i, town, cycle, offer })
      prev = stock
    }
  }
  for (const [index, w] of townStock(j).entries()) {
    const can = w.price <= s.wealth
    if (!can) {
      assert.throws(() => advance(j, { type: 'buy', index }), /Wealth/)
      continue
    }
    const next = advance(j, { type: 'buy', index })
    const skill = { name: w.skill.name }
    const sell = resale(next.party, skill)
    assert.equal(sell.price, Math.ceil(w.price / 4))
    assert.throws(() => advance(next, { type: 'buy', index }), /Unavailable/)
    assert.throws(
      () => advance(next, { type: 'fuse', primary: skill, secondary: kit[0].ref }),
      /fusion|owner|pending/i
    )
    const sold = advance(next, { type: 'resell', skill })
    assert.throws(() => advance(sold, { type: 'resell', skill }))
    assert.throws(() => advance(sold, { type: 'buy', index }), /Unavailable/)
    assert.equal(sold.party.wealth, 100 - w.price + sell.price)
    buys.push({ i, index, cost: w.price, sale: sell.price })
    if (i % 16 === 0) verify(sold)
  }
  if (i % 8 === 7) console.log(i, pairs.length, shelves.length)
}
const ladder = [10, 25, 50, 75, 99, 100, 125, 149, 150, 175, 199, 200, 225, 250, 275, 300].map((bp) => ({
  bp,
  train: training(bp),
  fusion: 5 * training(bp),
  equipment: price(bp),
  sell: Math.ceil(price(bp) / 4),
  removal: removal(bp),
}))
console.log({ errors, buys: buys.length })
writeFileSync(dir + 'audit.json', JSON.stringify({ ladder, drafts, pairs, errors, shelves, buys }))

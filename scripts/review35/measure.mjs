// Reprice only items actually sold. No assumed victory or use of an
// unsold object. For campaigns, replay Training debits before those sales.
import { writeFileSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { price } from '../../src/journey/goods.ts'
const path = '.artifacts/review35/'
const read = (n) => JSON.parse(readFileSync(path + n + '.json'))
const sum = (list, f = (x) => x) => list.reduce((s, r) => s + Number(f(r)), 0)
const median = (a) => {
  const b = a.toSorted((x, y) => x - y)
  return (b[Math.floor(b.length / 2)] + b[Math.floor((b.length - 1) / 2)]) / 2
}
const groups = (a, f) => Object.values(Object.groupBy(a, f))
const raw = (type) => [0, 16, 32, 48].flatMap((i) => read(type + '-' + i))
const trials = raw('routes'),
  campaign = raw('campaign'),
  audit = read('audit'),
  probes = read('probes')
const split = Object.groupBy(trials, (r) => r.mode)
const returns = groups(split.return, (r) => r.i * 100 + r.index)
const active = groups(campaign, (r) => r.i)
assert.equal(returns.length, 128)
assert(
  returns.every(
    (a) =>
      a.length === 5 && a.at(-1).balance === 100 + sum(a, (r) => r.coins + sum(r.sales, (x) => x[1]))
  )
)
assert.equal(active.length, 64)
assert(active.every((a) => a.length === 5))
for (const r of campaign) {
  assert.equal(r.before + (r.clear ? r.coins + r.paid + 30 : 0), r.cash)
  assert.equal(r.cash - (r.spent || 0) + sum(r.sales, (x) => x[1]), r.end)
}
const battles = Object.entries(split)
  .filter(([m]) => m !== 'return')
  .map(([mode, v]) => {
    const clears = v.filter((r) => r.clear),
      f = v.filter((r) => !r.clear)
    assert.equal(v.length, 128)
    assert(v.every((r, i) => r.index === split.direct[i].index && r.i === split.direct[i].i))
    const cash = clears.map((r) => r.cash)
    return {
      mode,
      n: v.length,
      clears: clears.length,
      gained: sum(v, (r) => r.clear && !split.direct[v.indexOf(r)].clear),
      lost: sum(v, (r) => !r.clear && split.direct[v.indexOf(r)].clear),
      beforeTraining: median(cash),
      training: median(clears.map((r) => r.train)),
      canTrainAll: sum(clears, (r) => r.cash >= r.train),
      fights: sum(v, (r) => r.fights),
      timeouts: sum(v, (r) => !!r.timeout),
      sold: sum(v, (r) => r.sales.length),
      blocked: sum(v, (r) => r.blocked?.length || 0),
      used: sum(v, (r) => r.used > 0),
      cost: sum(v, (r) => r.cost || 0),
      failedSales: median(f.map((r) => sum(r.sales, (x) => x[1]))),
      flaws: sum(v, (r) => r.flaws.length),
      seconds: median(v.map((r) => (r.steps * 8) / 360)),
    }
  })
const values = (v) => ({
  median: median(v),
  min: Math.min(...v),
  max: Math.max(...v),
  mean: +(sum(v) / v.length).toFixed(1),
  tool: sum(v, (x) => x >= 100),
  highTool: sum(v, (x) => x >= 600),
  cure: sum(v, (x) => x >= 450),
})
const residual =
  (base) =>
  ([bp, , left]) =>
    Math.ceil(base(bp) * (left === null ? 1 : left / 5))
const cap = (n) => residual((bp) => Math.min(n, price(bp) / 4))
const saleRules = {
  current: ([, s]) => s,
  cap50: cap(50),
  cap25: cap(25),
  cap20: cap(20),
  cap15: cap(15),
  cap10: cap(10),
  tenthPrice: residual((bp) => price(bp) / 10),
  quarterBP: residual((bp) => bp / 4),
  fifthBP: residual((bp) => bp / 5),
  sixthBP: residual((bp) => bp / 6),
  tenthBP: ([bp, , left]) => Math.ceil((bp / 10) * (left === null ? 1 : left / 5)),
  noSale: () => 0,
}
const saleModels = Object.entries(saleRules).map(([key, fn]) => {
  const earned = (r) => sum(r.sales, fn)
  const early = returns.map((a) => sum(a, (r) => r.coins + earned(r)))
  const full = split.loot.filter((r) => r.clear).map((r) => r.cash - 100 + earned(r))
  let missed = 0,
    short = 0,
    trained = 0
  const journey = active.map((list) => {
    let cash = 100,
      under = false
    for (const r of list) {
      cash += r.cash - r.before
      const want = r.spent || 0
      if (want > cash) {
        short++
        under = true
      }
      const spent = Math.min(want, cash)
      trained += spent
      cash += earned(r) - spent
    }
    if (under) missed++
    return cash - 100
  })
  const successful = split.loot.filter((r) => r.clear)
  const same = successful.map((r) => [
    r,
    returns.find((v) => v[0].i === r.i && v[0].index === r.index)[0],
  ])
  return {
    key,
    missed,
    short,
    trained,
    pairedGain: median(same.map(([r, s]) => r.cash - 100 + earned(r) - s.coins - earned(s))),
    earnedLoot: sum(split.return, earned),
    first: values(split.return.filter((r) => r.trip === 1).map((r) => r.coins + earned(r))),
    perSeed: median(
      groups(returns, (v) => v[0].seed).map((a) =>
        median(a.map((v) => sum(v, (r) => r.coins + earned(r))))
      )
    ),
    below: sum(early, (v) => v < 200),
    failure: median(split.loot.filter((r) => !r.clear).map(earned)),
    over: sum(journey, (v) => v >= 100),
    canBuy: sum(journey, (v) => v >= 350),
    early,
    full,
    journey,
  }
})
const { drafts, pairs, shelves, buys, ladder, errors } = audit
const restocks = shelves.filter((s) => s.cycle > 0)
const items = (slot) => shelves.map((s) => s.offer[slot])
const initial = shelves.filter((s) => !s.cycle)
const overview = {
  sample: {
    drafts: drafts.length,
    seeds: new Set(drafts.map((t) => t.seed)).size,
    campaign: campaign.length,
    all: trials.length,
    clears: sum(campaign, (r) => r.clear),
    activeTraining: sum(campaign, (r) => r.spent || 0),
    fights: sum(trials, (r) => r.fights || 0),
    otherFights: sum(campaign, (r) => r.fights),
    timeouts: sum(campaign, (r) => !!r.timeout),
  },
  early: {
    coins: sum(split.return, (r) => r.coins),
    sales: sum(split.return, (r) => sum(r.sales, (t) => t[1])),
    items: sum(split.return, (r) => r.sales.length),
    premium: sum(split.return, (r) => sum(r.sales, (t) => (t[0] >= 125 ? t[1] : 0))),
    premiumCount: sum(split.return, (r) => sum(r.sales, (t) => t[0] >= 125)),
    seconds: median(returns.map((v) => (sum(v, (r) => r.steps) * 8) / 360)),
  },
  market: {
    n: shelves.length,
    restocks: restocks.length,
    affordable: [0, 1, 2].map((slot) => sum(initial, (s) => s.offer[slot][2] <= 100)),
    start: initial.length,
    home: buys.length,
    repeatSlot: [0, 1, 2].map((slot) => sum(restocks, (s) => s.offer[slot][4])),
    repeatAll: sum(restocks, (s) => s.offer.every((t) => t[4])),
    sameAll: sum(restocks, (s) => s.offer.every((t) => t[5])),
    someRepeat: sum(restocks, (s) => s.offer.some((t) => t[4])),
    distinct: [0, 1, 2].map((slot) => new Set(items(slot).map((t) => t[0])).size),
    amounts: [0, 1, 2].map((slot) =>
      Object.fromEntries(
        Object.entries(Object.groupBy(items(slot), (x) => x[2])).map(([k, v]) => [k, v.length])
      )
    ),
    starterTonic: sum(initial, (s) => s.offer[1][2] === 100),
    sellBlocked: split.loot.filter((r) => r.blocked).length,
  },
  fusion: {
    legal: pairs.length,
    excluded: sum(Object.values(errors)),
    cost: [...new Set(pairs.map((p) => p.cost))],
    points: [...new Set(pairs.map((p) => p.new))],
    power: [...new Set(pairs.map((p) => p.power))],
    loseAttack: sum(pairs, (p) => p.lostAttack),
    atRisk: new Set(pairs.filter((p) => p.lostAttack).map((t) => t.i)).size,
    example: pairs.find((p) => p.lostAttack),
    fees: Object.fromEntries(
      Object.entries(Object.groupBy(drafts, (d) => d.upkeep)).map(([k, v]) => [k, v.length])
    ),
  },
  battle: battles,
  scenarios: saleModels.map(({ early, full, journey, ...r }) => ({
    ...r,
    early: values(early),
    full: values(full),
    journey: values(journey),
  })),
}
// Validate the price-only simulation against the independent ledger before
// assessing durable Flaw targets. Compare every decision's resulting balance.
const replays = [campaign, raw('salvage/campaign'), raw('both/campaign')]
const expected = saleModels.find((r) => r.key === 'fifthBP').journey
overview.replay = replays.map((sample, n) => {
  assert.equal(sample.length, 320)
  const final = groups(sample, (r) => r.i).map((a) => a.at(-1).end - 100)
  if (n === 1) assert.deepEqual(final, expected)
  let gain = 0,
    loss = 0,
    blocked = 0,
    trains = 0,
    short = 0
  for (const [i, r] of sample.entries()) {
    const base = campaign[i]
    assert.equal(r.i, base.i)
    assert.equal(r.trip, base.trip)
    if (n === 1) {
      for (const k of ['clear', 'spent', 'flaws', 'used', 'fights', 'coins', 'steps'])
        assert.deepEqual(r[k], base[k])
    }
    if (n) for (const sale of r.sales) assert.equal(sale[1], saleRules.fifthBP(sale))
    if (r.clear && !base.clear) gain++
    if (!r.clear && base.clear) loss++
    if (r.blocked) blocked += r.blocked.length
    if (r.clear && r.spent !== r.train) short++
    trains += r.spent || 0
  }
  return {
    runs: sample.length,
    clears: sum(sample, (r) => r.clear),
    gain,
    loss,
    blocked,
    trains,
    short,
    final: values(final),
  }
})
const ten = raw('ten/both/campaign'),
  long = groups(ten, (r) => r.i)
assert.equal(ten.length, 640)
assert.deepEqual(
  ten.filter((t) => t.trip <= 5),
  replays[2]
)
overview.ten = {
  clears: sum(ten, (r) => r.clear),
  short: sum(ten, (r) => r.clear && r.spent !== r.train),
  blocked: sum(ten, (r) => r.blocked?.length || 0),
  timeout: sum(ten, (r) => !!r.timeout),
  earned: values(long.map((a) => a[9].end - 100)),
  cadence: Array.from({ length: 10 }, (_, i) => {
    const funds = long.map((a) => a[i].end)
    return {
      visit: i + 1,
      median: median(funds),
      held: [200, 450, 550, 700].map((amt) => sum(funds, (n) => n >= amt)),
    }
  }),
}
console.log(JSON.stringify(overview))
writeFileSync(
  path + 'summary.json',
  JSON.stringify({
    overview,
    examples: Object.fromEntries(
      Object.entries(saleRules).map(([key, fn]) => [key, fn([150, 175, null])])
    ),
    ladder,
    probes,
    saleModels,
    drafts,
    returns: returns.map((a) => [a[0].i, a[0].index]),
    battles: trials.filter((t) => t.mode !== 'return'),
  })
)

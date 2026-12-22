// Optional matched-shelf replay, using checkpoints from Review 45.
// Hold each actual visit's inventory, location and wallet constant.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { decodeState, encodeState } from '../../src/journey/direct.ts'
import { townStock, playAction } from '../../src/journey/journey.ts'
import { restock } from '../../src/journey/market.ts'
import { powerValue, powerBand } from '../../src/encounters/scaling.ts'
import { party } from '../../src/rules/party.ts'
import { generateBuild } from '../../src/rules/starters.ts'
const [path = '.artifacts/review45', dir = '.artifacts/review46'] = process.argv.slice(2)
const run = { legacy: 0, buys: 0, companions: 0, linked: 0 }
for (const arm of ['treasure', 'direct']) {
  const stats = (run[arm] = {
    prior: 0,
    after: 0,
    choices: 0,
    unaffordable: 0,
    blocked: 0,
    lost: 0,
    priorBands: {},
    bands: {},
    moved: 0,
  })
  for (let i = 0; i < 64; i++) {
    const file = path + '/' + i + '-' + arm
    const rows = JSON.parse(readFileSync(file + '.json'))
    const { seed, choice } = rows[0]
    let market = restock(party(generateBuild(seed, choice), seed), 0)
    for (const row of rows) {
      const j = decodeState(readFileSync(file + '-' + row.n + '.v18', 'utf8'))
      const old = townStock(j)
      const p = j.party,
        b = p.build
      assert.equal(j.market.cycle, row.cycle)
      assert.equal(j.market.owned, undefined)
      assert.deepEqual(townStock(decodeState(encodeState(j))), old)
      run.legacy++
      if (market.cycle !== row.cycle) market = restock(p, row.cycle)
      const next = { ...j, market }
      const fresh = townStock(next)
      assert.deepEqual(
        fresh.map((w) => w.price),
        old.map((w) => w.price)
      )
      const held = new Set(b.skills.map((s) => s.name))
      const ok = (w) =>
        !held.has(w.skill.name) && !w.attachments?.some((t) => held.has(t.name)) && w.price <= p.wealth
      const had = old.some(ok)
      if (had) stats.prior++
      if (!fresh.some((w) => w.price <= p.wealth)) stats.unaffordable++
      if (fresh.some(ok)) stats.after++
      else if (had) stats.lost++
      for (const [index, w] of fresh.entries()) {
        if (!ok(w)) continue
        stats.choices++
        const bought = playAction(next, { type: 'buy', index })
        assert.equal(powerValue(bought.party.build), powerValue(b))
        assert.deepEqual(townStock(bought), fresh)
        const resumed = decodeState(encodeState(bought))
        assert.deepEqual(townStock(resumed), fresh)
        const sold = playAction(resumed, { type: 'resell', skill: { name: w.skill.name } })
        assert.equal(powerValue(sold.party.build), powerValue(b))
        assert.deepEqual(sold.party.build, b)
        assert.deepEqual(townStock(sold), fresh)
        run.buys++
        if (w.independent) run.companions++
        if (w.attachments) run.linked++
      }
      if (row.n === 8) {
        const prior = powerBand(b, true),
          now = powerBand(b)
        stats.priorBands[prior] = (stats.priorBands[prior] ?? 0) + 1
        stats.bands[now] = (stats.bands[now] ?? 0) + 1
        if (now !== prior) stats.moved++
      }
    }
  }
  stats.blocked = 512 - stats.unaffordable - stats.after
}
writeFileSync(dir + '/returns.json', JSON.stringify(run, null, 2))
console.log(run)

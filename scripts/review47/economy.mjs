// Deterministic conditional-on-clear ledger. Each visit starts in town with
// a permanent kit, no gear and no streak. No simulated win rates or hours.
import assert from 'node:assert/strict'
import { fixture } from '../review27/fixtures.mjs'
import { stream } from '../../src/rules/construction.ts'
import { budget } from '../../src/rules/creation.ts'
import { training } from '../../src/rules/advancement.ts'
import { equipment } from '../../src/rules/equipment.ts'
import { discover } from '../../src/dungeon/explore.ts'
import { derive } from '../../src/dungeon/layout.ts'
import { placeDungeonGroup } from '../../src/encounters/groups.ts'
import { specialist } from '../../src/encounters/generate.ts'
import { stock } from '../../src/journey/goods.ts'
import { combatPay, clearPay, treasurePay, price } from '../../src/journey/economy.ts'
import { townOffers, restock } from '../../src/journey/market.ts'

const random = stream(20262946)
const runs = Number(process.argv[2] ?? 16)
const all = []
function evaluate(d, build, limit, old) {
  const owned = new Set(build.skills.map((p) => p.name))
  let coins = 0,
    sales = 0,
    gear = 0
  for (const site of d.maps.flatMap((m) => m.sites)) {
    if (!['chest', 'secret'].includes(site.kind)) continue
    const s = site.seed
    if (site.kind === 'secret' || derive(s, 'item') % 3 === 0) {
      const { skill, price: cost } = stock(s, 0, false, { build }, false, old ? 100 : limit, true)[
        derive(s, 'gear') % 3
      ]
      if (!owned.has(skill.name)) {
        owned.add(skill.name)
        sales += Math.ceil(cost / 4)
        gear = Math.max(gear, skill.points)
        continue
      }
    }
    coins += treasurePay(derive(s, 'coins'), old ? 100 : limit)
  }
  const enemies = d.maps.flatMap((m) => m.spawns)
  function earned(guards) {
    return enemies
      .filter((e) => !guards || e.guardian)
      .reduce(
        (a, e, i) => a + (old ? Math.min(20, 10 + 5 * i) : combatPay(i, e.group ?? [e.tier])),
        clearPay(old ? 100 : limit)
      )
  }
  const direct = earned(true),
    full = earned(false)
  return {
    direct,
    coins,
    sales,
    gear,
    search: direct + coins,
    liquid: direct + coins + sales,
    clear: full + coins,
    all: full + coins + sales,
  }
}
function summarize(rows, k) {
  const vals = rows.map((v) => v[k]).sort((a, b) => a - b)
  return [
    ...[0.1, 0.5, 0.9].map((q) => vals[Math.floor(vals.length * q)]),
    Math.round(vals.reduce((n, p) => n + p, 0) / vals.length),
  ]
}
for (const bp of [100, 125, 150, 175, 200, 225, 250, 275, 300]) {
  const results = []
  for (let i = 0; i < 64; i++) {
    const build = fixture(i, bp, 'innate')
    for (let k = 0; k < runs; k++) {
      const kiln = !!(k % 2),
        seed = derive(random.draw(2 ** 32), 'entrance/' + (kiln ? 17 : 16)),
        cycle = 20 + random.draw(200)
      const d = discover(
        seed,
        cycle,
        !kiln && derive(seed, 'moon/' + cycle) % 4 === 0,
        bp,
        kiln ? 'kiln' : 'belfry'
      )
      const limit = budget(d.maps.at(-1).spawns.find((e) => e.guardian).tier).limit
      const opponents = d.maps.flatMap((m) => m.spawns)
      for (const e of opponents) e.rival = specialist(e.seed, e.tier, build, undefined, false)
      placeDungeonGroup(opponents, bp, d.maps[0].seed)
      const prior = evaluate(d, build, limit, true)
      const next = evaluate(d, build, limit, false)
      if (bp === 100) assert.deepEqual(prior, next)
      const snapshot = restock({ build }, cycle)
      const offers = townOffers(seed, kiln, snapshot, true)
      for (const w of offers) {
        assert.equal(
          w.price,
          [w.skill, ...(w.attachments ?? [])].reduce((n, p) => n + price(p.points), 0)
        )
        assert(w.skill.points <= Math.max(150, bp))
        assert(equipment(w.skill))
        if (w.independent) assert.equal(w.independent.skills[0].points, w.skill.points)
      }
      assert(offers.some((w) => w.price <= 200))
      results.push({
        ...next,
        bp,
        limit,
        prior: prior.liquid,
        featured: +offers.some((w) => w.skill.points === bp),
        ind: +!!offers[2].independent,
        pair: +!!offers[2].attachments,
        top: +(next.gear === bp),
      })
    }
  }
  const cols = ['direct', 'search', 'liquid', 'clear', 'all', 'prior']
  const outcome = Object.fromEntries(cols.map((k) => [k, summarize(results, k)]))
  console.log(
    JSON.stringify({
      bp,
      n: results.length,
      fee: training(bp),
      cost: price(bp),
      ...outcome,
      ...Object.fromEntries(
        ['featured', 'top', 'ind', 'pair'].map((k) => [k, results.reduce((n, p) => n + p[k], 0)])
      ),
    })
  )
  all.push(...results)
}
const high = all.filter((d) => d.bp >= 200)
console.log(
  JSON.stringify(
    Object.fromEntries(
      ['direct', 'search', 'liquid', 'clear', 'all', 'prior'].map((k) => [k, summarize(high, k)])
    )
  )
)

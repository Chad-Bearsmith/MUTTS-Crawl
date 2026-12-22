// Re-run the five-retreat strategy at the approved 25% sale price.
// Every move uses a real new Journey and the same eligible starting drafts.
import assert from 'node:assert/strict'
import { players } from '../review27/fixtures.mjs'
import { advance, encode, restore, journey } from '../../src/journey/journey.ts'
import { finds, secured } from '../../src/journey/spoils.ts'
import { visit, use } from '../play-route.ts'
import { here } from '../../src/dungeon/explore.ts'
const first = Number(process.argv[2] ?? 0),
  end = Number(process.argv[3] ?? players.length)
let trips = 0,
  gear = 0,
  coins = 0,
  replays = 0
for (const { seed, choice } of players.slice(first, end)) {
  for (const entrance of [16, 17]) {
    let j = journey(seed, choice)
    const names = () => j.party.build.skills.map((p) => p.name)
    const original = names()
    for (let n = 0; n < 5; n++) {
      j = visit(j, entrance)
      const sites = here(j.dungeon).sites
      j = use(
        j,
        sites.findIndex((t) => t.kind === 'valve')
      )
      for (const [i, t] of sites.entries()) if (t.kind === 'secret' || t.kind === 'chest') j = use(j, i)
      const cash = j.party.wealth - 100,
        items = finds(j)
      assert.equal(cash, j.earnings)
      assert.equal(100, secured(j))
      assert.equal(items.length, names().length - original.length)
      j = use(j, 0)
      assert.deepEqual(names(), original)
      assert.equal(j.party.wealth, 100)
      assert(!j.dungeon && !j.training && !j.market.cycle && !j.earnings)
      if (items.length) assert.throws(() => advance(j, { type: 'resell', skill: { name: items[0] } }))
      coins += cash
      gear += items.length
      trips++
    }
    if (seed % 7 === 0) {
      const raw = encode(j)
      assert.equal(encode(restore(raw)), raw)
      replays++
    }
  }
}
console.log({ first, end, trips, gear, coins, replays, profit: 0 })

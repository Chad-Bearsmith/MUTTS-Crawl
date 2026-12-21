// Test repeat departures with the original rules. No starting cash added.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { journey, advance, encode } from '../../src/journey/journey.ts'
import { parseSave } from '../../src/journey/saves.ts'
import { here } from '../../src/dungeon/explore.ts'
import { stock } from '../../src/journey/goods.ts'
import { visit, use, approach } from '../play-route.ts'
import { players } from '../review27/fixtures.mjs'
const dir = '.artifacts/review34/'
mkdirSync(dir, { recursive: true })
const mode = process.argv[2] || 'all'
let shelves = 0,
  dupes = 0,
  checked = 0
const rows = []
const equipment = (j) => j.party.build.skills.filter((p) => p.labels.includes('Transferable'))
for (let i = 0; i < 32; i++) {
  const { seed, choice } = players[2 * i]
  const entrance = 16 + (i % 2)
  let j = journey(seed, choice)
  const generation = j.market.cycle
  for (let trip = 1; trip <= 5; trip++) {
    const start = j.party.wealth
    j = visit(j, entrance)
    const sites = here(j.dungeon).sites
    const trader = sites.findIndex((s) => s.kind === 'merchant')
    j = use(j, 3)
    for (const [slot, t] of sites.entries())
      if (
        mode === 'vault'
          ? slot === 4
          : mode === 'chests'
            ? t.kind === 'chest'
            : ['secret', 'chest'].includes(t.kind)
      )
        j = use(j, slot)
    if (trader >= 0) {
      shelves++
      const items = stock(sites[trader].seed, 0, false, j.party)
      const buy = items.findIndex(
        (w) => w.price <= j.party.wealth && equipment(j).some((p) => p.name === w.skill.name)
      )
      if (buy >= 0) {
        dupes++
        const beside = approach(j, trader)
        assert.throws(() => advance(beside, { type: 'useSite', index: trader, buy }), /Duplicate Reward/)
        if (mode === 'all' && dupes === 1) {
          console.log(
            'duplicate',
            seed,
            choice,
            entrance,
            trip,
            buy,
            items[buy].skill.name,
            items[buy].price
          )
          writeFileSync(dir + 'duplicate.json', encode(beside))
        }
      }
    }
    j = use(j, 0)
    assert.equal(j.market.cycle, generation)
    assert(!j.training && !j.world.completions && !j.wins && !j.dungeon && !j.earnings)
    const coins = j.party.wealth - start,
      gear = equipment(j)
    for (const p of gear) j = advance(j, { type: 'resell', skill: { name: p.name } })
    assert.equal(equipment(j).length, 0)
    const walks = (type) => j.history.reduce((n, a) => n + (a.type === type ? (a.count ?? 1) : 0), 0)
    rows.push({
      i,
      seed,
      choice,
      entrance,
      trip,
      coins,
      items: gear.length,
      resale: j.party.wealth - start - coins,
      wealth: j.party.wealth,
      world: walks('stride'),
      steps: walks('walk'),
    })
  }
  assert.equal(encode(parseSave(encode(j))), encode(j))
  checked++
  if (i % 8 === 7) console.log(checked)
}
console.log({ shelves, dupes, checked })
writeFileSync(
  dir + 'returns' + (mode === 'all' ? '' : '-' + mode) + '.json',
  JSON.stringify({ shelves, dupes, checked, rows })
)

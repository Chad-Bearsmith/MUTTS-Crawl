// Compare the shipping code to the independently reviewed Review 20 sampler.
import assert from 'node:assert/strict'
import { enemyPackages } from '../../src/rules/creation.ts'
import { offers, dungeonOffer } from '../review20/policy.mjs'
import { worldGroup, placeDungeonGroup } from '../../src/encounters/groups.ts'
let checks = 0,
  visits = 0
for (let i = 0; i < 2048; i++) {
  for (const power of [
    100, 124.99, 125, 137.49, 137.5, 150, 175, 187.49, 187.5, 200, 225, 237.49, 237.5, 250, 275, 287.49,
    287.5, 300,
  ]) {
    const sites = enemyPackages.map((tier, n) => ({
      tier,
      seed: i * 12 + n,
      guardian: (i + n) % 13 === 0,
      rival: (i + n) % 17 === 0,
    }))
    for (const site of sites) {
      assert.deepEqual(
        worldGroup(site, power),
        offers([site], power, 20, 1, true)[0]?.formation.packages
      )
      checks++
    }
    const expected = dungeonOffer(sites, power, i, true).map((t) => [t.seed, t.formation.packages])
    placeDungeonGroup(sites, power, i)
    assert.deepEqual(
      sites.filter((s) => s.group).map((s) => [s.seed, s.group]),
      expected
    )
    visits++
  }
}
console.log({ checks, visits })

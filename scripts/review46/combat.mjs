// Smoke exercises for purchased companions and limited Recovery. Synthetic
// wallets and wounds isolate legality. This is not a difficulty measurement.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { fight } from '../review41/fights.mjs'
import starters from './starters.json' with { type: 'json' }
import { fixedCompanion } from '../../src/journey/market.ts'
import { designs } from '../../src/journey/merchandise.ts'
import { resale } from '../../src/journey/goods.ts'
import { generateBuild } from '../../src/rules/starters.ts'
import { generateEnemy } from '../../src/rules/enemy.ts'
import { party, stepParty } from '../../src/rules/party.ts'
import { options, downtime } from '../../src/dungeon/downtime.ts'
const dir = process.argv[2] ?? '.artifacts/review46'
const tonics = {},
  results = []
for (const [i, { plan, seed, choice }] of starters.entries()) {
  const b = generateBuild(seed, choice)
  const s = party(b, seed, 1000)
  for (const bp of [10, 25, 50]) {
    for (const w of designs(seed, 1, bp, false, b.skills)) {
      const name = w.skill.name
      const trial = {
        place: 'belfry',
        dungeon: { scenes: 0 },
        party: stepParty(s, { type: 'buyEquipment', ...w }),
      }
      assert.deepEqual(options(trial.party, 'player', name), [])
      trial.party.field[0].damage = trial.party.field[0].threshold - 1
      downtime(trial, { type: 'beginCamp' })
      const choices = options(trial.party, 'player', name)
      assert(
        choices.some((t) => t.length === 1 && t[0] === 'player'),
        name
      )
      downtime(trial, { type: 'activity', actor: 'player', skill: name, targets: ['player'] })
      if (trial.camp.critical) downtime(trial, { type: 'campCritical', choice: 'flair' })
      const quote = resale(trial.party, { name })
      assert.equal(quote.remaining, 4)
      assert.equal(quote.price, Math.ceil(w.price / 5))
      tonics[name] = (tonics[name] ?? 0) + 1
    }
  }
  const w = fixedCompanion((seed ^ 0xbeef) >>> 0, [100, 125, 150][i % 3], i % 2 === 1, b.skills)
  const next = stepParty(s, { type: 'buyEquipment', ...w })
  const foe = generateEnemy((seed ^ 888) >>> 0, 'Basic Foe', undefined, false, true)
  const result = fight(next.build, foe, seed)
  const followup = []
  // Only retry previously idle signatures. Change the foe and opening
  // positions to exercise conditional Reactions, never rewrite their rolls.
  for (let n = 1; !result.used && !followup.some((r) => r.used) && n <= 4; n++) {
    const retry = generateEnemy((seed ^ Math.imul(7919, n)) >>> 0, 'Basic Foe', undefined, false, true)
    followup.push(fight(next.build, retry, (seed + n) >>> 0, false, n % 2 === 0))
  }
  results.push({ plan, body: w.skill.name, ...result, followup })
}
const summary = {
  tonics,
  fights: results.length,
  used: results.filter((r) => r.used).length,
  helped: results.filter((r) => r.helped).length,
  actions: results.filter((r) => r.own).length,
  retries: results.flatMap((r) => r.followup).length,
  ever: results.filter((r) => r.used || r.followup.some((x) => x.used)).length,
  stillIdle: results.filter((r) => !r.used && !r.followup.some((x) => x.used)).map((r) => r.role),
}
console.log(summary)
writeFileSync(dir + '/combat.json', JSON.stringify({ summary, results }, null, 2))

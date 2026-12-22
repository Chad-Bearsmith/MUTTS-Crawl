// Use an actual dungeon and generated Rattle. Control the wound and the
// next roll to exercise the critical window without a preceding fight.
import { journey, advance } from '../../src/journey/journey.ts'
import { visit } from '../play-route.ts'
import { options } from '../../src/dungeon/downtime.ts'
import { area } from '../../src/world/travel.ts'
import assert from 'node:assert/strict'
const start = journey(3098215656, 0)
const run = visit(
  start,
  area(start).sites.findIndex((q) => q.type === 'dungeon')
)
let j = advance(run, { type: 'beginCamp' })
const u = j.party.field[1],
  key = 'Field Dressing'
assert.deepEqual(options(j.party, u.id, key), [])
j.party.field[0].damage = 25
assert.deepEqual(options(j.party, u.id, key), [['player']])
j.party.rng = 65
let k = advance(j, { type: 'activity', actor: u.id, skill: key, targets: ['player'] })
assert.equal(k.camp.critical.die, 11)
k = advance(k, { type: 'campCritical', choice: 'flair' })
assert.deepEqual(
  k.party.field.map((a) => a.ap),
  [0, 0]
)
assert.deepEqual(k.party.marks, [{ name: key, independent: 'Rattle' }])
assert.equal(k.party.field[1].catalog.find((i) => i.purchase.name === key).uses.permanent, 1)
assert.deepEqual(options(k.party, u.id, key), [])
assert.equal(k.party.field[0].damage, 0)
console.log(k.camp.log)

// Optional regression pass with the local Review 45 checkpoint archive.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { townStock } from '../../src/journey/journey.ts'
import { decodeState, encodeState } from '../../src/journey/direct.ts'
import { restock } from '../../src/journey/market.ts'
const dir = process.argv[2] ?? '.artifacts/review45'
const files = readdirSync(dir).filter((f) => f.endsWith('.v18'))
assert(files.length > 0)
let checked = 0
for (const path of files) {
  const j = decodeState(readFileSync(join(dir, path), 'utf8'))
  assert.equal(j.market.limit, undefined)
  const stock = townStock(j)
  assert(stock.every((w) => w.skill.points <= 150))
  const copy = decodeState(encodeState(j))
  assert.deepEqual(townStock(copy), stock)
  assert.deepEqual(j.sold, copy.sold)
  assert.equal(j.party.wealth, copy.party.wealth)
  // Also reproduce the frozen Review 46 shelf, with the old band rule.
  copy.market = restock(copy.party, j.market.cycle, false, false)
  const before = townStock(copy)
  assert(before.every((w) => w.skill.points <= 150))
  assert.deepEqual(townStock(decodeState(encodeState(copy))), before)
  if (++checked % 128 === 0) console.log(checked, 'checkpoints and frozen shelves passed')
}
assert.equal(checked, files.length)

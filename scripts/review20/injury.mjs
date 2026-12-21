// Challenge the mixed pair a second time after a real wound. A fixed
// rotation gives the same party a different lineup already tested fresh.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { schedule, fight } from '../review19/play.mjs'
import { settleFight } from '../../src/rules/party.ts'
import { trial, town } from './study.mjs'
import { rest } from './routes.mjs'
import { scenes } from '../../src/dungeon/downtime.ts'
const [root, rankString = '0'] = process.argv.slice(2)
const rank = +rankString,
  deck = schedule(201)
const dir = join(root, 'injury-' + rank)
mkdirSync(dir, { recursive: true })
const read = (i) => JSON.parse(readFileSync(join(root, 'mid-' + rank + '-take', i + '.json')))
for (let i = 0; i < 64; i++) {
  const path = join(dir, i + '.json')
  if (existsSync(path)) continue
  const r = read(i)
  const win = ['fff', 'ff', 'e']
    .map((code) => r.find((x) => x.code === code))
    .find((x) => x.won && x.damage > 0)
  if (!win) continue
  const j = town(root, win.seed, win.target)
  const next = (i + 8) % 64,
    baseline = read(next).find((x) => x.code === 'ef')
  assert.equal(baseline.seed, j.seed)
  assert.notEqual(baseline.draw, win.draw)
  const state = { dungeon: { scenes: 0 }, place: 'belfry' }
  const starter = fight(j, deck[i], win.form, {
    audit: (spec, commands, c) => {
      state.party = settleFight(j.party, c).party
    },
  })
  for (const [key, value] of Object.entries(starter)) assert.deepEqual(value, win[key])
  assert.equal(state.party.field[0].damage, win.damage)
  const outcomes = []
  let loss = false
  for (const max of [0, 1, scenes]) {
    while (state.dungeon.scenes < max && state.party.field.some((u) => u.damage)) {
      if (!rest(state)) {
        loss = true
        break
      }
    }
    const used = state.dungeon.scenes,
      before = state.party.field[0].damage
    const prev = outcomes.at(-1)
    const cached = !!prev && prev.used === used
    const result = loss
      ? { won: 0, steps: 0, replay: 0 }
      : cached
        ? prev.result
        : trial({ ...j, party: state.party }, deck[next], rank, 'ef', i % 19 === 0)
    if (!loss) assert.equal(result.die, baseline.die)
    outcomes.push({ max, used, before, loss, cached, result })
    if (loss) break
  }
  while (outcomes.length < 3) outcomes.push({ ...outcomes.at(-1), cached: true })
  const row = {
    rank,
    index: i,
    seed: win.seed,
    prior: win.code,
    draw: win.draw,
    hp: win.hp,
    wound: win.damage,
    next,
    second: baseline.draw,
    fresh: baseline.won,
    outcomes,
  }
  writeFileSync(path, JSON.stringify(row))
  console.log(i, win.damage, outcomes.map((x) => [x.used, x.before, x.result.won].join('/')).join(' '))
}

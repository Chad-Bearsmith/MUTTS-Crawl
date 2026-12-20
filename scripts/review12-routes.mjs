// Fork ordinary visits at the entrance. Fight every required guardian and
// compare with a rested fight against that same final guardian, even on losses.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { advance, encode } from '../src/journey/journey.ts'
import { here, gate } from '../src/dungeon/explore.ts'
import { camp } from './review11-play.mjs'
import { approach, use } from './play-route.ts'
import { checkpoints, readCheckpoint, choice, duel } from './review12.mjs'

function run(entry, guards, info, sample) {
  const final = guards.at(-1)
  const fresh = duel(entry, final.seed, final.tier)
  let j = entry
  const count = guards.length
  const r = {
    seed: j.seed,
    band: info.band,
    visit: j.visits,
    location: j.dungeon.kiln ? 'Sunken Kiln' : 'Flooded Belfry',
    floors: j.dungeon.depth,
    count,
    first: guards[0].tier,
    second: count === 3 ? guards[1].tier : '',
    tier: final.tier,
    draw: final.seed,
    plan: fresh.plan,
    fresh: fresh.won,
    stairsWon: 0,
    camps: 0,
    reached: 0,
    damage: '',
    won: 0,
    failed: '',
  }
  while (!j.dungeon.complete) {
    const m = here(j.dungeon)
    j = use(use(j, 2), 3)
    const i = m.spawns.findIndex((e) => e.guardian)
    if (i !== -1) {
      const last = m.spawns[i] === final
      assert.match(gate(j.dungeon), /guardian/)
      j = approach(j, i, true)
      if (last) {
        r.reached = 1
        r.damage = j.party.field[0].damage
        assert.equal(r.stairsWon, count - 1)
      }
      sample(j, r, last)
      j = advance(j, { type: 'engage', index: i })
      assert(!j.battle.belfry.mist)
      const used = {}
      while (j.battle.next.options.length) {
        const { combat: c, next, picks } = j.battle
        assert(picks.length < 700)
        const pick = choice(c, next, used)
        j = advance(j, { type: 'pick', index: next.options.indexOf(pick) })
      }
      const won = j.battle.combat.stage === 'won'
      j = advance(j, { type: 'finish' })
      if (j.offer) j = advance(j, { type: 'reward', accept: false })
      if (!won) {
        r.failed = last ? 'final' : 'stair ' + (r.stairsWon + 1)
        return r
      }
      if (!last) {
        r.stairsWon++
        j = camp(j)
        if (!j.dungeon) {
          r.failed = 'camp'
          return r
        }
        r.camps = j.dungeon.scenes
      }
    }
    assert.equal(gate(j.dungeon), '')
    j = use(j, 1)
  }
  j = use(j, 1)
  assert(j.training)
  assert.equal(j.world.completions, entry.world.completions + 1)
  r.won = 1
  return r
}

function routes(info, j, n, out) {
  const rows = []
  const sample = (state, r, last) => {
    if (
      r.count !== 3 ||
      info.band !== 200 ||
      ![9, 20, 34].includes(info.seed) ||
      r.tier !== 'Heroic Boss'
    )
      return
    const path = join(out, 'sample-' + info.key + '-' + (last ? 'final' : 'begin') + '.gz')
    if (!existsSync(path) && (last || r.stairsWon === 0)) writeFileSync(path, gzipSync(encode(state)))
  }
  for (const index of [2, 3]) {
    let town = j
    const path = approach(advance(j, { type: 'explore', native: true }), index).history.slice(
      j.history.length
    )
    const seen = { 2: 0, 3: 0 }
    for (let k = 0; seen[2] < n || seen[3] < n; k++) {
      assert(k < 1000)
      const entry = advance(path.reduce(advance, town), { type: 'interact', index })
      assert.equal(!!entry.dungeon.kiln, index === 3)
      const guards = entry.dungeon.maps.flatMap((m) => m.spawns.filter((e) => e.guardian))
      if (seen[guards.length] < n) {
        seen[guards.length]++
        rows.push(run(entry, guards, info, sample))
      }
      town = use(entry, 0)
      assert.equal(town.world.completions, j.world.completions)
      assert.equal(town.party, j.party)
    }
  }
  return rows
}

const [source, out, start = '0', stride = '1', each = '4'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const samples = checkpoints(source)
for (let idx = +start; idx < samples.length; idx += +stride) {
  const info = samples[idx],
    file = join(out, info.key + '.json.gz')
  if (existsSync(file)) continue
  const rows = routes(info, readCheckpoint(info), +each, out)
  writeFileSync(file, gzipSync(JSON.stringify(rows)))
  console.log(
    info.key,
    rows.length,
    rows.filter((r) => r.reached).length,
    rows.filter((r) => r.won).length
  )
}

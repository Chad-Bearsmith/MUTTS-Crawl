// Review 17. Fork before each proposed intervention, using earned town
// checkpoints. Only the tier, and therefore its package, can change.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { load } from '../review13.mjs'
import { seeds } from '../review15-earn.mjs'
import { entries, original } from '../review16.mjs'
import { camp } from '../review11-play.mjs'
import { choice } from '../review12.mjs'
import { approach, use } from '../play-route.ts'
import { advance } from '../../src/journey/journey.ts'
import { gate, here } from '../../src/dungeon/explore.ts'
import { encounterKind, opponentTier } from '../../src/encounters/scaling.ts'
import { specialist } from '../../src/encounters/generate.ts'
import { mist } from '../../src/dungeon/explore.ts'
import { stream } from '../../src/rules/construction.ts'

function resolve(j, i, tier) {
  const d = structuredClone(j.dungeon)
  const e = here(d).spawns[i]
  assert(e.guardian)
  if (tier !== e.tier) {
    e.kind = encounterKind(tier)
    e.tier = tier
    e.rival = specialist(e.seed, tier, j.party.build, mist(d, e))
  }
  const r = {
    tier,
    draw: e.seed,
    plan: e.rival ? 'situational' : original(e),
    acted: 0,
    injury: j.party.field[0].damage,
  }
  j = advance({ ...j, dungeon: d }, { type: 'engage', index: i })
  assert.equal(j.battle.contract.seed, e.seed)
  assert.equal(j.battle.tiers.enemy0, tier)
  r.first = j.battle.combat.order[0].id
  const used = {}
  while (j.battle.next.options.length) {
    const { combat: c, next, picks } = j.battle
    assert(picks.length < 1000, 'long fight ' + e.seed)
    const o = choice(c, next, used)
    if (next.title === 'Your Turn' && o.cmd.type !== 'end') r.acted = 1
    j = advance(j, { type: 'pick', index: next.options.indexOf(o) })
  }
  r.won = +(j.battle.combat.stage === 'won')
  r.rounds = j.battle.combat.state.time.round - 2
  j = advance(j, { type: 'finish' })
  if (j.offer) j = advance(j, { type: 'reward', accept: false })
  if (r.won && d.level === d.depth - 1) {
    assert.equal(gate(j.dungeon), '')
    const town = use(use(j, 1), 1)
    assert(town.training && town.place === 'town')
    assert.equal(town.world.completions, j.world.completions + 1)
  }
  return { j, r }
}
export function branch({ entry, meta, guards }, lower, final) {
  const out = { stairs: [] }
  let j = entry
  for (let level = 0; level < meta.depth; level++) {
    const m = here(j.dungeon)
    j = use(use(j, 2), 3)
    const i = m.spawns.findIndex((e) => e.guardian)
    if (i >= 0) {
      assert.match(gate(j.dungeon), /guardian/)
      const e = m.spawns[i]
      assert.equal(e.seed, guards[out.stairs.length].seed)
      j = approach(j, i, true)
      if (level === meta.depth - 1) {
        assert.equal(out.stairs.length, meta.count - 1)
        if (final) return final(j, i, resolve, out)
        out.current = resolve(j, i, e.tier).r
        if (e.tier === 'Heroic Boss') out.elite = resolve(j, i, 'Heroic Elite').r
        return out
      }
      if (lower) assert.equal(meta.count, 2)
      const fight = resolve(j, i, lower ? opponentTier(e.seed, 200, 'guard', 2) : e.tier)
      out.stairs.push(fight.r)
      if (!fight.r.won) return out
      j = camp(fight.j)
      if (!j.dungeon) return out
    }
    assert.equal(gate(j.dungeon), '')
    j = use(j, 1)
  }
  throw Error('missing final')
}
export function study(j, n) {
  return Array.from(entries(j, n), (e) => {
    const { seed, visit, index, k, draw, tier, count, a } = e.meta
    const r = stream((draw ^ 0x41acd8b2) >>> 0)
    const group = r.draw(3) * 2 + r.draw(2)
    assert.equal(group < 4, tier === 'Heroic Boss')
    const current = branch(e, false)
    const lower = count === 2 ? branch(e, true) : undefined
    return { seed, visit, index, k, draw, tier, count, a, group, current, lower }
  })
}
if (import.meta.main) {
  const [input, out, visits = '16', start = '0', stride = '1'] = process.argv.slice(2)
  mkdirSync(out, { recursive: true })
  for (const [i, seed] of seeds.entries()) {
    if (i % Number(stride) !== Number(start)) continue
    const path = join(out, seed + '.json')
    if (existsSync(path)) continue
    const { j, row } = load(join(input, seed + '-take.replay.gz'))
    if (row.band !== 200) continue
    const rows = study(j, +visits)
    writeFileSync(path, JSON.stringify(rows))
    console.log(seed, row.plan, rows.length, rows.filter((r) => r.current.current?.won).length)
  }
}

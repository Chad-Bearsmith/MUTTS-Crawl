// Use real Expedition commands on a separate copy of each entrance. Branch
// once at the last guardian, after any earlier fights and Downtime Scenes.
import assert from 'node:assert/strict'
import { advance } from '../src/journey/journey.ts'
import { here, gate } from '../src/dungeon/explore.ts'
import { generateEnemy } from '../src/rules/enemy.ts'
import { choice } from './review12.mjs'
import { camp } from './review11-play.mjs'
import { approach, use } from './play-route.ts'
import { batch, entries, boss, fight } from './review16.mjs'

function resolve(state, index, buildSeed) {
  const e = here(state.dungeon).spawns[index]
  const prior = state.party
  if (buildSeed !== undefined) {
    assert.equal(e.tier, boss)
    const dungeon = structuredClone(state.dungeon)
    here(dungeon).spawns[index].rival = generateEnemy(buildSeed, boss)
    state = { ...state, dungeon }
  }
  let j = advance(state, { type: 'engage', index })
  assert.equal(j.battle.contract.seed, e.seed)
  assert.equal(j.battle.tiers.enemy0, e.tier)
  assert(!j.battle.belfry.mist)
  const used = {}
  while (j.battle.next.options.length) {
    const { combat, next, picks } = j.battle
    assert(picks.length < 700, 'Long encounter ' + e.seed)
    const selected = choice(combat, next, used)
    j = advance(j, { type: 'pick', index: next.options.indexOf(selected) })
  }
  const won = +(j.battle.combat.stage === 'won')
  let audit
  if (e.tier === boss) {
    const { r, picks } = fight(prior, state.choice, e, buildSeed)
    assert.deepEqual(j.battle.picks, picks)
    assert.equal(r.won, won)
    assert.equal(r.first, j.battle.combat.order[0].id)
    audit = r
  }
  j = advance(j, { type: 'finish' })
  if (j.offer) j = advance(j, { type: 'reward', accept: false })
  return { j, won, audit }
}

function finish(state, index, seed) {
  const { j, won, audit } = resolve(state, index, seed)
  if (won) {
    assert.equal(gate(j.dungeon), '')
    const town = use(use(j, 1), 1)
    assert.equal(town.place, 'town')
    assert(town.training)
    assert.equal(town.world.completions, state.world.completions + 1)
  }
  return { won, audit }
}
function route({ entry, meta, alt, guards }) {
  const record = { ...meta, stairsWon: 0, reached: 0, clearA: 0, clearB: 0 }
  let j = entry
  while (!j.dungeon.complete) {
    const m = here(j.dungeon)
    j = use(use(j, 2), 3)
    const i = m.spawns.findIndex((e) => e.guardian)
    if (i !== -1) {
      assert.match(gate(j.dungeon), /guardian/)
      assert.equal(m.spawns[i].seed, guards[record.stairsWon].seed)
      j = approach(j, i, true)
      if (j.dungeon.level === j.dungeon.depth - 1) {
        assert.equal(record.stairsWon, meta.count - 1)
        record.reached = 1
        record.injury = j.party.field[0].damage
        const a = finish(j, i)
        const b = alt.size ? finish(j, i, alt.values().next().value) : a
        const result = { ...record, clearA: a.won, clearB: b.won }
        if (a.audit) Object.assign(result, { actualA: a.audit, actualB: b.audit })
        return result
      }
      const stair = resolve(j, i)
      if (!stair.won) return record
      record.stairsWon++
      j = camp(stair.j)
      if (!j.dungeon) return record
    }
    assert.equal(gate(j.dungeon), '')
    j = use(j, 1)
  }
  throw Error('No final guardian')
}
export function routes(j, n) {
  return Array.from(entries(j, n), route)
}
if (import.meta.main) batch(routes, 'routes')

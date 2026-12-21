// Matched fresh Journeys. Use real movement and replayable player choices.
// Compare three routes to the lift and a loot-only retreat, never assign wins.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { journey, advance, encode } from '../../src/journey/journey.ts'
import { parseSave } from '../../src/journey/saves.ts'
import { here, progress, gate } from '../../src/dungeon/explore.ts'
import { options, recovery, limited } from '../../src/dungeon/downtime.ts'
import { center, px, py } from '../../src/exploration/navigation.ts'
import { stock } from '../../src/journey/goods.ts'
import { pick } from '../policy.ts'
import { players } from '../review27/fixtures.mjs'
import { visit, approach, use } from '../play-route.ts'
import { choice } from '../review12.mjs'
const path = '.artifacts/review34/'
mkdirSync(path, { recursive: true })
const sample = Number(process.argv[2] || 64),
  first = Number(process.argv[3] || 0)
const rows = []
const limits = process.argv.includes('--limits')
const follow = process.argv.includes('--follow')
const investigate = process.argv.includes('--probe')
function run(entry, mode, plan, replay) {
  let j = entry
  const start = j.party.wealth
  const row = {
    seed: j.seed,
    choice: j.choice,
    plan,
    mode,
    kiln: !!j.dungeon.kiln,
    depth: j.dungeon.depth,
    goal: j.dungeon.goal,
    fights: 0,
    wins: 0,
    scenes: 0,
    recovery: 0,
    rest: 0,
    healed: 0,
    offers: 0,
    coins: 0,
    gear: 0,
    wealth: 0,
    cleared: 0,
    merchant: 0,
    affordable: 0,
    slots: 0,
    guard: 0,
    hurt: 0,
    spent: 0,
    longest: 0,
    marks: 0,
    loan: 0,
  }
  const send = (a) => {
    j = advance(j, a)
  }
  const stop = () => {
    if (replay) assert.equal(encode(parseSave(encode(j))), encode(j))
    row.steps = j.history.reduce((n, a) => n + (a.type === 'walk' ? (a.count ?? 1) : 0), 0)
    row.wealth = j.party.wealth - start
    row.marks = j.party.marks.length
    row.gearHeld =
      j.party.build.skills.filter((s) => s.labels.includes('Transferable')).length -
      entry.party.build.skills.filter((s) => s.labels.includes('Transferable')).length
    row.wins = j.wins - entry.wins
    row.cleared = +!!j.training
    assert.equal(j.world.completions, row.cleared)
    return row
  }
  const wounds = () => j.party.field.reduce((sum, u) => sum + u.damage, 0)
  function camp() {
    if (!wounds() || j.dungeon.scenes === 3) return
    row.scenes++
    const initial = wounds()
    send({ type: 'beginCamp' })
    for (const { id } of j.party.field) {
      const p = j.party.field
        .find((u) => u.id === id)
        .catalog.map((t) => t.purchase)
        .find((p) => recovery(p) && !limited(p) && options(j.party, id, p.name).length)
      if (p) {
        row.recovery++
        send({ type: 'activity', actor: id, skill: p.name, targets: options(j.party, id, p.name)[0] })
      } else if (j.party.field.find((u) => u.id === id).damage) {
        row.rest++
        send({ type: 'activity', actor: id })
      }
      assert(!j.camp.critical && !j.camp.offer)
    }
    send({ type: 'endCamp' })
    row.healed += initial - wounds()
  }
  function fight(index) {
    j = approach(j, index, true)
    if (here(j.dungeon).spawns[index].guardian) {
      row.guard++
      if (wounds()) row.hurt++
    }
    send({ type: 'engage', index })
    row.fights++
    const used = {}
    while (j.battle.next.options.length) {
      const { combat, next, picks } = j.battle
      if (picks.length >= 350) {
        row.timeout = 1
        send({ type: 'flee' })
        return false
      }
      if (investigate && picks.length === 150) {
        console.log(
          'long encounter',
          mInfo(j),
          combat.state.field.map((u) => [u.id, u.zone, u.damage]),
          j.battle.log.slice(-6)
        )
      }
      const o = investigate && picks.length >= 150 ? pick(j.battle) : choice(combat, next, used)
      if (o.skill?.bindings.some((b) => b.id === 'reward.uses')) row.spent++
      send({ type: 'pick', index: next.options.indexOf(o) })
    }
    row.longest = Math.max(row.longest, j.battle.picks.length)
    row.loan = j.earnings
    send({ type: 'finish' })
    if (j.offer) {
      row.offers++
      send({ type: 'reward', accept: false })
    }
    return !!j.dungeon
  }
  while (j.dungeon) {
    const d = j.dungeon,
      m = here(d)
    const trader = m.sites.find((t) => t.kind === 'merchant')
    if (trader) {
      row.merchant++
      const shelf = stock(trader.seed, 0, false, j.party)
      const affordable = shelf.filter(
        (w) => w.price <= j.party.wealth && !j.party.build.skills.some((p) => p.name === w.skill.name)
      )
      row.affordable += Number(affordable.length > 0)
      row.slots += affordable.length
    }
    const more = mode !== 'direct',
      raid = mode === 'retreat'
    if (!raid) j = use(j, 2)
    if (more || (d.goal === 'bell' && d.level === d.depth - 1)) j = use(j, 3)
    // Greedy distance order, as if the player knew the floor. Detours
    // include all chests and cracked stones, without requiring any battle.
    if (more) {
      const sites = m.sites.flatMap((s, i) =>
        (
          mode === 'vault'
            ? i === 4
            : mode === 'chests'
              ? s.kind === 'chest'
              : ['chest', 'secret'].includes(s.kind)
        )
          ? [i]
          : []
      )
      while (sites.length) {
        const cost = (i) =>
          Math.abs(px(j.dungeon.foot) - px(center(m.sites[i].pos))) +
          Math.abs(py(j.dungeon.foot) - py(center(m.sites[i].pos)))
        sites.sort((a, b) => cost(a) - cost(b))
        const before = j.party.wealth
        j = use(j, sites.shift())
        if (before === j.party.wealth) row.gear++
        else row.coins += j.party.wealth - before
      }
    }
    if (raid) {
      j = use(j, 0)
      assert.equal(j.party.wealth - start, row.coins)
      assert(!j.training && !j.dungeon && !j.wins)
      return stop()
    }
    if (mode === 'extra' || ((mode === 'one' || mode === 'noCamp') && d.level === 0)) {
      const enemy = m.spawns.findIndex((e) => !e.guardian)
      assert(enemy >= 0)
      if (!fight(enemy)) return stop()
      if (mode !== 'noCamp') camp()
    }
    const guardian = m.spawns.findIndex((e) => e.guardian)
    if (guardian >= 0) {
      assert.match(gate(j.dungeon), /guardian/)
      if (!fight(guardian)) return stop()
    }
    assert.equal(gate(j.dungeon), '')
    assert(progress(j.dungeon).key)
    j = use(j, 1)
    if (j.dungeon.complete) {
      assert.equal(j.dungeon.scenes, row.scenes)
      j = use(j, 1)
      assert(j.training && j.place === 'town')
      return stop()
    }
  }
  throw Error('Unexpected departure')
}
for (let i = first; i < first + sample; i++) {
  const { seed, choice: build, plan } = players[i]
  const j = journey(seed, build)
  for (const index of [16, 17]) {
    const entry = visit(j, index)
    for (const mode of limits
      ? ['chests', 'vault']
      : investigate
        ? ['extra']
        : follow
          ? ['one', 'noCamp']
          : ['direct', 'loot', 'extra', 'retreat']) {
      try {
        rows.push(run(entry, mode, plan, i % 16 === 0))
      } catch (e) {
        console.error({ i, seed, build, index, mode })
        throw e
      }
    }
  }
  if (i % 4 === 3) console.log('players', i + 1)
}
writeFileSync(
  path + (limits ? 'limits-' : investigate ? 'probe-' : follow ? 'follow-' : 'runs-') + first + '.json',
  JSON.stringify(rows)
)
if (investigate) console.log(rows)
function mInfo(j) {
  return [j.seed, j.choice, j.dungeon.level, j.battle.contract.seed, j.battle.cast.enemy0.name]
}
console.log(
  'Runs',
  rows.length,
  'fights',
  rows.reduce((s, r) => s + r.fights, 0)
)

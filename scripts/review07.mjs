// Build Review 07. A player script selects offered commands only. No assisted
// Enemy choices, modified rolls, staged injuries, injected events or UI hooks.
import assert from 'node:assert/strict'
import { partners, starter, rival, draft, matchups, selectRival } from '../src/encounters/situations.ts'
import { draft as journeyDraft } from '../src/rules/starters.ts'
import { combat, stepCombat, finished } from '../src/rules/combat.ts'
import { decision } from '../src/encounters/decisions.ts'
import { journey, advance, encode, restore } from '../src/journey/journey.ts'
import { area } from '../src/world/travel.ts'
import { visit, approach, use } from './play-route.ts'
import { clearBelfry } from './belfry.ts'
import { here, progress } from '../src/dungeon/explore.ts'
import { stream } from '../src/rules/construction.ts'
import { pick } from './policy.ts'
import { choose } from './reviewPolicy.mjs'
import { checkDefaultStarter } from '../src/rules/packages.ts'
import { settleFight, party } from '../src/rules/party.ts'
import { writeFileSync } from 'node:fs'

const [suite = 'matrix', rounds = '4', dest] = process.argv.slice(2)
const count = Number(rounds)
assert(Number.isInteger(count) && count > 0)
const apart = suite === 'spacing'
const stats = {
  games: 0,
  wins: 0,
  rounds: 0,
  longest: 0,
  restore: 0,
  actions: {},
  offered: {},
  byMatch: {},
  draws: {},
  examples: {},
  journeys: [],
}
function increment(table, k) {
  table[k] = (table[k] ?? 0) + 1
}
function trial(pc, foe, tier, key, seed, mist) {
  const setup = { seed, player: pc, enemies: [{ id: 'enemy0', build: foe }] }
  if (mist)
    setup.environments = {
      Mist: {
        zones: [mist],
        interactable: false,
        effects: [{ kind: 'Bane', label: 'Blind', magnitude: 5 }],
      },
    }
  const group = (stats.byMatch[key] ??= { n: 0, won: 0, attacks: 0 })
  const used = {}
  let c = combat(setup)
  const inputs = []
  let pressure = 0
  for (let j = 0; !finished(c); j++) {
    if (j > 1800)
      throw Error('Command limit ' + key + ' seed ' + seed + ' ' + JSON.stringify(inputs.slice(-3)))
    const d = decision(c)
    for (const name of new Set(d.options.flatMap((o) => (o.skill ? [o.skill.name] : []))))
      increment(stats.offered, name)
    const a = d.auto ?? choose(c, d, used, seed, apart).cmd
    if (a.type === 'activate') used.activation = true
    if (a.type === 'activate' && !c.state.field.find((u) => u.id === a.id).allied)
      increment(stats.actions, 'Enemy activation')
    if (a.type === 'use') {
      const actor = c.state.field.find((u) => u.id === a.id)
      const purchase = actor.catalog.find((i) => i.purchase.name === a.name).purchase
      if (!actor.allied && purchase.labels.includes('Attack')) pressure++
      increment(stats.actions, a.name)
      const parent = c.state.stack.at(-1)?.event
      if (parent && parent.tags.includes('Oppose') && a.name === 'Falling Reed')
        increment(stats.actions, 'Falling Reed after Oppose')
      if (parent && parent.tags.includes('Remove Boon') && a.name === 'Steal the Shade')
        increment(stats.actions, 'Steal the Shade after Remove Boon')
      increment(used, a.name)
      increment(used, a.name + c.state.time.round)
      if (a.choice.interpose) increment(stats.actions, 'Interpose')
      stats.examples[a.name] ??= { key, seed, round: c.state.time.round, actor: a.id }
    } else if (a.type === 'activate' || a.type === 'summon')
      increment(
        stats.actions,
        a.type === 'activate' ? 'Activation' : a.zone === null ? 'Withdraw' : 'Summon'
      )
    if (a.type === 'universal' && a.name === 'Health') increment(stats.actions, 'Health Roll')
    inputs.push(a)
    const prior = c
    c = stepCombat(c, a)
    for (const u of c.state.field.filter((u) => u.owner && u.allied)) {
      const was = prior.state.field.find((t) => t.id === u.id)
      if (!was.defeated && u.defeated) increment(stats.actions, 'Independent defeated')
      if (was.defeated && !u.defeated) increment(stats.actions, 'Independent returned')
    }
  }
  settleFight(party(pc, seed), c)
  const won = Number(c.stage === 'won')
  stats.games++
  stats.wins += won
  stats.rounds += c.state.time.round
  stats.longest = Math.max(stats.longest, c.state.time.round)
  group.n++
  group.won += won
  group.attacks += pressure
}
function matrix() {
  const matches = [
    ['Second Bell', 'Glasswing Examiner'],
    ['Choir of Reeds', 'Dissonant Cantor'],
    ['Mirror Diver', 'Wax Sentinel'],
    ['Salt Physician', 'Night Heron'],
    ['Light Eater', 'Night Heron'],
    ['Fog Spinner', 'Dawn Optician'],
    ['Last Ferryman', 'Night Heron'],
    ['Fen Surveyor', 'Steam Crab'],
    ['Net of Stars', 'Glasswing Examiner'],
    ['Bridge Warden', 'Steam Crab'],
    ['Lifeboat Keeper', 'Night Heron'],
    ['Needle Walker', 'Steam Crab'],
    ['Net of Stars', 'Steam Crab'],
    ['Thirteenth Guest', 'Night Heron'],
    ['Mirror Diver', 'Twin Puppeteer'],
    ['Salt Physician', 'Salt Puppeteer'],
    ['Bridge Warden', 'Twin Puppeteer', 'Basic Boss'],
    ['Light Eater', 'Salt Puppeteer', 'Basic Boss'],
    ['Last Ferryman', 'Steam Crab'],
    ['Lifeboat Keeper', 'Steam Crab'],
  ]
  const r = stream(707197)
  for (let i = 0; i < count; i++) {
    for (const [role, name, pack] of matches) {
      const seed = r.draw(2 ** 32),
        pc = starter(role, seed)
      const mist = name === 'Steam Crab' ? r.draw(5) + 1 : undefined
      const tier =
        pack ?? (matchups(pc, 'Basic Foe', mist).roles.includes(name) ? 'Basic Foe' : 'Basic Elite')
      const foeSeed = r.draw(2 ** 32)
      if (apart && (!partners.includes(role) || !mist)) continue
      const foe = rival(name, foeSeed, tier, pc, mist)
      trial(pc, foe, tier, [role, name, tier].join(' / '), seed, mist)
    }
    if (dest) writeFileSync(dest, JSON.stringify(stats))
  }
}
function playJourney(seed) {
  // The matrix keeps the original Review 07 examples. Real Journeys use
  // the current starting draft, so label their results from that same draw.
  const cards = journeyDraft(seed)
  const idx = seed % 3
  let j = journey(seed, idx)
  const track = { seed, idx, card: cards[idx].plan }
  function verify() {
    const copy = restore(encode(j))
    assert.deepEqual(copy, j)
    j = copy
    stats.restore++
  }
  function send(a) {
    j = advance(j, a)
  }
  function fight() {
    verify()
    const enemies = j.battle.combat.state.field.filter((v) => !v.allied)
    assert.equal(enemies.filter((u) => !u.owner).length, 1)
    track.enemy = enemies[0].catalog.find((i) => i.purchase.fn === 'Action')?.purchase.name
    for (let i = 0; !finished(j.battle.combat); i++) {
      if (i > 300) throw Error('Idle Journey ' + seed)
      const o = pick(j.battle)
      send({ type: 'pick', index: j.battle.next.options.indexOf(o) })
      if (i === 2) verify()
    }
    track.won = j.battle.combat.stage === 'won'
    stats.games++
    stats.wins += Number(track.won)
    send({ type: 'finish' })
    if (j.offer) send({ type: 'reward', accept: false })
    verify()
  }
  verify()
  if (seed % 3 === 0) {
    j = visit(
      j,
      area(j).sites.findIndex((s) => s.type === 'enemy' && s.kind === 'Skirmish')
    )
    fight()
    if (j.place === 'world') j = visit(j, 0)
  } else {
    j = visit(j, seed % 3 === 1 ? 2 : 3)
    track.kiln = j.dungeon.kiln ?? false
    if (seed % 2 === 0) j = use(j, 3)
    track.drained = progress(j.dungeon).drained
    const gate = here(j.dungeon).spawns.findIndex((spawn, i) => {
      if (spawn.guardian || !progress(j.dungeon).positions[i]) return false
      try {
        j = approach(j, i, true)
        return true
      } catch (e) {
        if (e.message !== 'Destination unreachable') throw e
        return false
      }
    })
    assert(gate >= 0, 'No reachable encounter')
    send({ type: 'engage', index: gate })
    assert.equal(!!j.battle.belfry.mist, !track.drained)
    fight()
    if (j.dungeon) {
      if (j.party.field[0].damage) {
        send({ type: 'beginCamp' })
        send({ type: 'activity', actor: 'player' })
        if (j.camp?.offer) send({ type: 'campDefeat', choice: 'consequence' })
        else send({ type: 'endCamp' })
      }
      if (j.dungeon) j = j.dungeon.goal === 'seal' ? use(j, 0) : clearBelfry(j)
    }
  }
  if (j.place === 'town' && !j.training) send({ type: 'townRest' })
  track.clear = !!j.training
  verify()
  stats.journeys.push(track)
}
function audit() {
  const tags = new Set()
  const chosen = (stats.selection = {})
  const collect = (b) => {
    for (const p of [...b.skills, ...b.independent.flatMap((v) => [...v.skills, ...v.flaws])])
      for (const t of p.bindings) {
        assert(!t.id.includes('fatigue'))
        tags.add(t.id)
      }
  }
  const rolls = stream(1707)
  for (let i = 0; i < count; i++) {
    const trio = draft(i)
    assert.equal(new Set(trio.map((t) => t.role)).size, 3)
    assert(trio.filter((t) => partners.includes(t.role)).length <= 1)
    for (const card of trio) {
      const b = starter(card.role, card.seed)
      checkDefaultStarter(b)
      increment(stats.draws, card.role)
      collect(b)
      for (const tier of ['Basic Foe', 'Basic Elite', 'Basic Boss']) {
        const mist = i % 2 ? 1 : undefined
        const pool = matchups(b, tier, mist).roles
        const picked = selectRival((card.seed ^ i) >>> 0, tier, b, mist)
        increment(chosen, tier + ' / ' + (picked?.role ?? 'standard'))
        const role = rolls.pick(pool)
        collect(rival(role, rolls.draw(2 ** 32), tier, b, mist))
        increment(stats.draws, role)
      }
    }
  }
  stats.bindings = [...tags].sort()
}
if (suite === 'audit') audit()
else if (suite === 'matrix' || apart) matrix()
else if (suite === 'journey') {
  for (let seed = 0; seed < count; seed++) {
    try {
      playJourney(seed)
    } catch (err) {
      console.error('Journey seed', seed)
      throw err
    }
  }
} else throw Error('Unknown review suite')
if (dest) writeFileSync(dest, JSON.stringify(stats, null, 2))
else console.log(JSON.stringify(stats, null, 2))

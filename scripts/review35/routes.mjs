// 0.8.22, native actions. All alternatives start from the same draft.
// No reassignment of equipment, wins, money or HP. Each trace is self-contained.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { journey, advance, encode, townStock } from '../../src/journey/journey.ts'
import { parseSave } from '../../src/journey/saves.ts'
import { here, gate } from '../../src/dungeon/explore.ts'
import { center, px, py } from '../../src/exploration/navigation.ts'
import { resale, inventory } from '../../src/journey/goods.ts'
import { trainingFee } from '../../src/rules/party.ts'
import { fusionQuote } from '../../src/rules/progression.ts'
import { players } from '../review27/fixtures.mjs'
import { visit, approach, use } from '../play-route.ts'
import { choice } from '../review12.mjs'
const campaign = process.argv.includes('--campaign')
const isolate = process.argv[1].endsWith('/isolate.mjs')
const longer = process.argv.includes('--ten')
const dir =
  '.artifacts/review35/' +
  (longer ? 'ten/' : '') +
  (isolate ? (process.argv.includes('--durable') ? 'both/' : 'salvage/') : '')
mkdirSync(dir, { recursive: true })
const from = Number(process.argv[2] || 0),
  end = Number(process.argv[3] || 64),
  rows = []
function send(j, type, more = {}) {
  return advance(j, { type, ...more })
}
function check(j) {
  const raw = encode(j)
  assert.equal(encode(parseSave(raw)), raw)
}
function sell(j, r) {
  r.sales = []
  for (const { p, ref } of inventory(j.party)) {
    if (!p.labels.includes('Transferable')) continue
    const { price, remaining } = resale(j.party, ref)
    const before = j.party.wealth
    try {
      j = send(j, 'resell', { skill: ref })
    } catch (e) {
      if (!e.message.startsWith('Missing dependency')) throw e
      ;(r.blocked ??= []).push([p.name, price, e.message])
      if (!campaign) writeFileSync(dir + 'blocked-' + r.i + '-' + r.index + '.json', encode(j))
      if (!campaign) check(j)
      continue
    }
    assert.equal(j.party.wealth, before + price)
    r.sales.push([p.points, price, remaining ?? null, p.name])
  }
  return j
}
function treasure(j, r) {
  const m = here(j.dungeon)
  const sites = m.sites.flatMap((s, i) => (['chest', 'secret'].includes(s.kind) ? [i] : []))
  while (sites.length) {
    const cost = (i) =>
      Math.abs(px(j.dungeon.foot) - px(center(m.sites[i].pos))) +
      Math.abs(py(j.dungeon.foot) - py(center(m.sites[i].pos)))
    sites.sort((a, b) => cost(a) - cost(b))
    const before = j.party.wealth
    j = use(j, sites.shift())
    r.coins += j.party.wealth - before
  }
  return j
}
function stats(j) {
  const count = (type) => j.history.reduce((n, a) => n + (a.type === type ? (a.count ?? 1) : 0), 0)
  return count('walk') + count('stride')
}
function repeat(start, index, meta, replay) {
  let j = start,
    last = 0
  for (let trip = 1; trip <= 5; trip++) {
    const r = { ...meta, mode: 'return', trip, coins: 0 }
    j = visit(j, index)
    j = use(
      j,
      here(j.dungeon).sites.findIndex((t) => t.kind === 'valve')
    )
    j = use(treasure(j, r), 0)
    j = sell(j, r)
    assert(!j.training && !j.wins && !j.market.cycle && !j.earnings && !j.dungeon)
    assert.deepEqual(townStock(j), townStock(start))
    const steps = stats(j)
    rows.push({ ...r, balance: j.party.wealth, steps: steps - last })
    last = steps
  }
  if (replay) check(j)
}
function play(start, index, meta, mode, replay) {
  let j = visit(start, index)
  const r = { ...meta, mode, depth: j.dungeon.depth, coins: 0, paid: 0, used: 0, fights: 0 }
  const loot = mode === 'loot'
  const shelf = townStock(start)
  while (j.dungeon) {
    const m = here(j.dungeon)
    const find = (kind) => m.sites.findIndex((t) => t.kind === kind)
    if (find('key') >= 0) j = use(j, find('key'))
    if (loot || find('bell') >= 0) j = use(j, find('valve'))
    if (loot) j = treasure(j, r)
    const guard = m.spawns.findIndex((s) => s.guardian)
    if (guard >= 0) {
      r.fights++
      j = send(approach(j, guard, true), 'engage', { index: guard })
      const used = {}
      while (j.battle.next.options.length && j.battle.picks.length < 350) {
        const { combat, next } = j.battle,
          o = choice(combat, next, used)
        if (o.skill?.bindings.some((t) => t.id === 'reward.uses')) r.used++
        j = send(j, 'pick', { index: next.options.indexOf(o) })
      }
      const timeout = !!j.battle.next.options.length
      if (timeout) r.timeout = true
      const before = j.party.wealth,
        atRisk = j.earnings
      j = send(j, timeout ? 'flee' : 'finish')
      if (j.offer) j = send(j, 'reward', { accept: false })
      if (!j.dungeon) {
        r.lost = atRisk
        if (j.place !== 'dead') assert.equal(j.party.wealth, before - atRisk)
        break
      }
      r.paid += j.party.wealth - before
    }
    assert.equal(gate(j.dungeon), '')
    j = use(j, 1)
    if (j.dungeon.complete) {
      assert.equal(j.market.cycle, start.market.cycle + 1)
      j = use(j, 1)
      break
    }
  }
  r.clear = +!!j.training
  r.dead = +(j.place === 'dead')
  r.flaws = j.party.build.skills.filter((p) => p.fn === 'Flaw').map((p) => [p.name, p.points])
  r.wins = j.wins - start.wins
  r.steps = stats(j) - stats(start)
  r.cash = r.dead ? 0 : j.party.wealth
  r.sales = []
  assert.equal(j.market.cycle, start.market.cycle + r.clear)
  if (!r.clear) assert.deepEqual(townStock(j), shelf)
  if (r.clear) {
    assert.equal(r.cash, start.party.wealth + r.coins + r.paid + 30)
    const marked = j.party.marks,
      seen = new Set()
    let cost = 0,
      spent = 0
    const train = []
    for (const { p, ref } of inventory(j.party)) {
      if (p.fn === 'Flaw' || p.labels.includes('No Improvement')) continue
      if (marked.some((s) => s.name === ref.name && s.independent === ref.independent)) continue
      if (p.fn === 'Universal' && seen.has('universal')) continue
      if (p.fn === 'Universal') seen.add('universal')
      const fee = trainingFee(j.party, ref)
      cost += fee
      if (campaign && spent + fee <= r.cash) {
        train.push(ref)
        spent += fee
      }
    }
    r.train = cost
    r.spent = spent
    j = send(j, 'training', { train })
    while (j.party.pending || j.party.phase === 'improve')
      j = j.party.pending ? send(j, 'upgrade') : send(j, 'improve', { skill: j.party.marks[0] })
  }
  if (loot && !r.dead) j = sell(j, r)
  r.end = r.dead ? 0 : j.party.wealth
  if (replay) check(j)
  rows.push(r)
  return j
}
function focus(j) {
  const pool = j.party.build.skills
  for (const p of pool.filter((p) => p.fn === 'Action' && p.labels.includes('Attack'))) {
    for (const q of pool.slice().reverse()) {
      if (
        q === p ||
        q.labels.includes('Attack') ||
        q.labels.includes('Defend') ||
        q.fn === 'Independent'
      )
        continue
      const primary = { name: p.name },
        secondary = { name: q.name }
      let begun, quote
      try {
        quote = fusionQuote(j.party.build, primary, secondary)
        begun = send(j, 'fuse', { primary, secondary })
      } catch {
        continue
      }
      const upgraded = send(begun, 'upgrade')
      assert.equal(upgraded.party.wealth, j.party.wealth - quote.cost)
      assert.equal(upgraded.party.build.skills.find((s) => s.name === p.name).points, quote.main.points)
      return { j: upgraded, paid: quote.cost, gain: quote.main.gain, lost: q.name }
    }
  }
}
for (let i = from; i < end; i++) {
  const { seed, choice: build, plan } = players[i],
    start = journey(seed, build),
    offer = townStock(start)[1]
  if (campaign) {
    let j = start
    const index = 16 + (i % 2)
    const count = longer ? 10 : 5
    for (let trip = 1; trip <= count; trip++) {
      const before = j.party.wealth
      try {
        j = play(
          j,
          index,
          { i, seed, build, plan, index, trip, before },
          'loot',
          trip === count && i % 8 === 0
        )
      } catch (e) {
        console.error({ i, seed, build, plan, index, trip })
        throw e
      }
      if (isolate)
        assert(
          !j.history.some(
            (a) =>
              a.type === 'buy' ||
              (a.type === 'useSite' && a.buy !== undefined) ||
              (a.type === 'reward' && a.accept)
          )
        )
      if (j.place === 'dead') break
      j = send(j, 'townRest')
    }
    console.log(i, rows.length)
    writeFileSync(dir + 'campaign-' + from + '.json', JSON.stringify(rows))
    continue
  }
  const tonic = send(start, 'buy', { index: 1 })
  const f = focus(start)
  for (const index of [16, 17]) {
    const m = { i, seed, build, plan, index }
    try {
      repeat(start, index, m, i % 8 === 0)
      for (const mode of ['direct', 'loot']) play(start, index, m, mode, i % 16 === 0)
      play(tonic, index, { ...m, cost: offer.price, item: offer.skill.name }, 'tonic', i % 16 === 0)
      if (f)
        play(f.j, index, { ...m, cost: f.paid, gain: f.gain, sacrifice: f.lost }, 'fuse', i % 16 === 0)
    } catch (e) {
      console.error(m)
      throw e
    }
  }
  console.log(i, rows.length)
  writeFileSync(dir + 'routes-' + from + '.json', JSON.stringify(rows))
}

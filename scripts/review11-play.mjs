// Paired Journey review. Use the same native travel, battle and town commands as play.
// node scripts/review11-play.mjs 0 6 15
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseSave } from '../src/journey/saves.ts'
import { advance, journey, restore, encode } from '../src/journey/journey.ts'
import { stock, inventory } from '../src/journey/goods.ts'
import { townSeed } from '../src/world/region.ts'
import { area } from '../src/world/travel.ts'
import { powerBand, powerValue } from '../src/encounters/scaling.ts'
import { budget } from '../src/rules/creation.ts'
import { trainingFee } from '../src/rules/party.ts'
import { approach, visit, use } from './play-route.ts'
import { here, progress, gate } from '../src/dungeon/explore.ts'
import { options, recovery, limited } from '../src/dungeon/downtime.ts'
import { informedChoice } from './reviewPolicy.mjs'
const samples = new Set()
export function camp(j, onScene) {
  const send = (a) => (j = advance(j, a))
  if (!j.party.field.some((u) => u.damage) || j.dungeon.scenes >= 3) return j
  send({ type: 'beginCamp' })
  onScene?.()
  for (const { id } of j.party.field) {
    const skill = j.party.field
      .find((u) => u.id === id)
      .catalog.map((x) => x.purchase)
      .find((p) => recovery(p) && !limited(p) && options(j.party, id, p.name).length)?.name
    if (skill) send({ type: 'activity', actor: id, skill, targets: options(j.party, id, skill)[0] })
    else send({ type: 'activity', actor: id })
    if (j.camp.offer) {
      send({ type: 'campDefeat', choice: 'consequence' })
      return j
    }
  }
  return send({ type: 'endCamp' })
}

export function play(seed, length, checkpoint, improveStamina = false, policy = {}) {
  let j = journey(seed, seed % 3)
  const send = (a) => (j = advance(j, a))
  const totals = {}
  const bump = (k) => (totals[k] = (totals[k] ?? 0) + 1)
  function improve() {
    while (j.evolution || j.party.pending || j.party.phase === 'improve') {
      if (j.evolution) send({ type: 'evolve', accept: true })
      else if (j.party.pending) {
        if (policy.upgrade) {
          send(policy.upgrade(j))
          continue
        }
        // Half the players take low-cost offers. The others keep the BP.
        const p = j.party.pending
        const add =
          seed % 2 &&
          p.choices.length &&
          p.exchanges?.[0] == null &&
          p.choices[0].id.startsWith('range.')
            ? 0
            : undefined
        if (add !== undefined) bump('upgrades')
        send({ type: 'upgrade', add })
      } else {
        bump('improve')
        const [mark] = j.party.marks
        const stamina =
          !mark.independent &&
          mark.name === 'Health' &&
          (typeof improveStamina === 'function' ? improveStamina(j) : improveStamina)
            ? j.party.marks.find((m) => !m.independent && m.name === 'Stamina')
            : undefined
        send({ type: 'improve', skill: stamina ?? mark })
      }
    }
  }
  function fight(type) {
    const used = {},
      tier = j.battle.tiers.enemy0
    policy.encounter?.(j, type)
    while (j.battle.next.options.length) {
      const { combat: c, next, picks } = j.battle
      if (picks.length >= 700 && policy.flee?.(c)) {
        send({ type: 'flee' })
        return false
      }
      assert(picks.length < (policy.flee ? 720 : 700), 'Combat took too long')
      const o = informedChoice(c, next, used, c.seed),
        a = o.cmd
      policy.decision?.(j, o)
      if (a.type === 'activate') used.activation = true
      if (a.type === 'use') used[a.name] = used[a.name + c.state.time.round] = true
      send({ type: 'pick', index: next.options.indexOf(o) })
    }
    const won = j.battle.combat.stage === 'won'
    policy.outcome?.(j, won)
    bump([type, tier, won ? 'won' : 'lost'].join('/'))
    send({ type: 'finish' })
    if (j.offer) {
      bump(j.offer.type)
      send({ type: 'reward', accept: true })
      improve()
    }
    return won
  }
  function dungeon() {
    const bp = powerBand(j.party.build)
    let required = 0
    for (const m of j.dungeon.maps)
      for (const e of m.spawns) {
        assert(budget(e.tier).limit <= bp)
        if (e.guardian) required++
      }
    assert(required >= 1 && required <= (bp < 125 ? 1 : bp < 175 ? 2 : 3))
    bump('attempts' + required)
    while (j.dungeon && !j.dungeon.complete) {
      const d = j.dungeon,
        m = here(d)
      j = use(j, 2)
      j = use(j, 3)
      if (seed % 2 === 0) j = use(j, 4)
      const group = policy.groups ? m.spawns.findIndex((e) => e.group) : -1
      if (group >= 0) {
        j = approach(j, group, true)
        policy.approach?.(j, group)
        send({ type: 'engage', index: group })
        if (!fight('optional')) return
        j = camp(j, () => bump('camp'))
      }
      const i = m.spawns.findIndex((e) => e.guardian)
      if (i !== -1) {
        assert.match(gate(j.dungeon), /guardian/)
        j = approach(j, i, true)
        // Optional review saves are ordinary native histories. Only the
        // cosmetic name differs so they are easy to tell apart in Continue.
        const tier = m.spawns[i].tier
        const label = ['Basic Foe', 'Basic Elite', 'Basic Boss'].indexOf(tier)
        if (process.env.REVIEW_SAVES && d.level === d.depth - 1 && label >= 0 && !samples.has(tier)) {
          const sample = JSON.parse(encode(j))
          sample.identity.name = 'Rowan ' + ['I', 'II', 'III'][label]
          const raw = JSON.stringify(sample)
          const replayed = parseSave(raw)
          assert.equal(encode(replayed), raw)
          assert.equal(here(replayed.dungeon).spawns[i].tier, tier)
          assert.match(gate(replayed.dungeon), /guardian/)
          assert.deepEqual(advance(replayed, { type: 'engage', index: i }).battle.tiers, {
            enemy0: tier,
          })
          writeFileSync(
            join(process.env.REVIEW_SAVES, '0' + (label + 1) + '-' + tier.replace(' ', '-') + '.json'),
            raw
          )
          samples.add(tier)
        }
        send({ type: 'engage', index: i })
        if (!fight(d.level === d.depth - 1 ? 'final' : 'stair')) return
        if (d.level < d.depth - 1) j = camp(j, () => bump('camp'))
        if (!j.dungeon) return
      }
      assert.equal(gate(j.dungeon), '')
      j = use(j, 1)
    }
    if (!j.dungeon) return
    j = use(j, 1)
    assert(j.training)
    bump('clears' + required)
    const pool = inventory(j.party).filter(
      ({ p, ref }) =>
        !ref.independent &&
        p.fn !== 'Flaw' &&
        !p.labels.includes('No Improvement') &&
        !j.party.marks.some((m) => m.name === ref.name)
    )
    const train = []
    let available = j.party.wealth
    for (const { ref, p } of pool.sort((a, b) =>
      policy.priority
        ? policy.priority(b.p) - policy.priority(a.p)
        : Number(b.p.fn === 'Passive') - Number(a.p.fn === 'Passive')
    )) {
      if (train.length >= 3) break
      const price = trainingFee(j.party, ref)
      if (price > available || p.name === 'Stamina') continue
      available -= price
      train.push(ref)
      bump('trained')
    }
    send({ type: 'training', train })
    improve()
  }
  try {
    for (let n = 0; n < length; n++) {
      if (n % 4 === 0) {
        const group = policy.groups
          ? j.world.groups.findIndex((g, i) => g && !j.world.cleared.includes(i))
          : -1
        const i =
          group >= 0
            ? group
            : area(j).sites.findIndex((s, i) => s.type === 'enemy' && !j.world.cleared.includes(i))
        if (i >= 0) {
          if (group >= 0) {
            j = advance(j, { type: 'explore', native: true })
            j = approach(j, i)
            policy.approach?.(j, i)
          }
          j = visit(j, i)
          if (fight('world')) j = visit(j, 0)
          send({ type: 'townRest' })
        }
      }
      const indexes = area(j).sites.flatMap((s, i) => (s.type === 'dungeon' ? [i] : []))
      const index = indexes[(n + seed) % indexes.length]
      j = visit(j, index)
      dungeon()
      assert(j.place === 'town')
      send({ type: 'townRest' })
      if (n === 0 && seed % 3 === 0 && j.party.wealth >= 50) {
        const [primary, ...rest] = j.party.build.skills
        const candidate = rest.find(
          (p) =>
            p.fn === 'Action' && !p.labels.includes('Recover') && !p.labels.includes('No Improvement')
        )
        if (candidate) {
          const cmd = {
            type: 'fuse',
            primary: { name: primary.name },
            secondary: { name: candidate.name },
          }
          let legal = false
          try {
            advance(j, cmd)
            legal = true
          } catch (err) {
            if (!(err instanceof Error) || err instanceof TypeError) throw err
          }
          if (legal) {
            send(cmd)
            improve()
            bump('fusion')
          }
        }
      }
      if (n % 4 === 1) {
        const shop = stock(townSeed(j.seed, j.world.town), j.wins, !!j.world.town, j.party)
        const item = shop.findIndex(
          ({ price, skill }, i) =>
            !j.sold.includes(i + 3 * j.world.town) &&
            price <= j.party.wealth &&
            !j.party.build.skills.some((p) => p.name === skill.name)
        )
        if (item >= 0) {
          send({ type: 'buy', index: item })
          bump('purchase')
        }
      }
      if (checkpoint?.(j, n + 1)) return
    }
    // Optional stress test. Fork from an earned town state, then take the
    // real entrance exit before trying the next seed. No free improvements.
    const repeats = Number(process.env.REVIEW_THREE ?? 0)
    if (repeats > 0) {
      assert(powerBand(j.party.build) >= 175)
      let tested = 0
      const wins = j.world.completions
      const results = []
      for (let n = 0; n < 2000 && tested < repeats; n++) {
        j = visit(j, n % 2 ? 2 : 3)
        const entry = j
        const guards = j.dungeon.maps.flatMap((m) => m.spawns.filter((e) => e.guardian))
        if (guards.length === 3) {
          tested++
          dungeon()
          results.push({
            visit: entry.visits,
            tiers: guards.map((g) => g.tier),
            won: j.world.completions > wins,
          })
        }
        j = use(entry, 0)
        assert.equal(j.world.completions, wins)
      }
      assert.equal(tested, repeats)
      console.log(JSON.stringify({ seed, power: powerValue(j.party.build), results }))
      return
    }
    const save = encode(j)
    const replay = restore(save)
    assert.deepEqual(replay, { ...j, history: JSON.parse(save).history })
    console.log(
      JSON.stringify({
        seed,
        length,
        totals,
        clears: j.world.completions,
        power: powerValue(j.party.build),
        wins: j.wins,
        commands: j.history.length,
      })
    )
  } catch (err) {
    console.error('Journey', seed, j.visits, j.history.slice(-3), String(err))
    throw err
  }
}
if (import.meta.main) {
  const [first = 0, count = 3, length = 12] = process.argv.slice(2).map(Number)
  for (let i = first; i < first + count; i++) play(i, length)
}

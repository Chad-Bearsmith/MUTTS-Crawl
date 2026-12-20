import { pick } from './policy.ts'
import { journey, advance, encode, restore } from '../src/journey/journey.ts'
import { stock, inventory } from '../src/journey/goods.ts'
import { area } from '../src/world/travel.ts'
import { clearBelfry, approach } from './belfry.ts'
import { visit as visitSite, use } from './play-route.ts'
import { here, progress } from '../src/dungeon/explore.ts'
import { recovery, options } from '../src/dungeon/downtime.ts'
import { deepStrictEqual } from 'node:assert'
const count = Number(process.argv[2] ?? 12),
  length = Number(process.argv[3] ?? 12)
const dungeons = process.argv[4] === 'belfry'
const sums = {}
let earnings = 0,
  trainingCost = 0,
  gearCost = 0,
  wealth = 0
const bump = (k) => (sums[k] = (sums[k] ?? 0) + 1)
function resolve(j) {
  const send = (a) => (j = advance(j, a))
  if (Object.keys(j.battle.tiers).length !== 1 || j.battle.combat.objectives.length)
    throw Error('Unexpected encounter')
  while (j.battle.next.options.length) {
    if (j.battle.picks.length >= 500) throw Error('Command limit')
    send({ type: 'pick', index: j.battle.next.options.indexOf(pick(j.battle)) })
  }
  bump(j.battle.contract.kind + ' ' + j.battle.combat.stage)
  send({ type: 'finish' })
  if (j.offer) {
    bump(j.offer.type)
    send({ type: 'reward', accept: true })
  }
  if (j.evolution) send({ type: 'evolve', accept: true })
  return j
}
for (let seed = 0; seed < count; seed++) {
  let j = journey(seed, seed % 3)
  const send = (a) => (j = advance(j, a))
  try {
    for (let n = 0; n < length; n++) {
      if (dungeons) {
        j = visitSite(j, n % 2 === 1 ? 3 : 2)
        const floor = here(j.dungeon)
        // The sampled opponent can start behind the flood. Use the real wheel.
        if (floor.spawns[0].home === floor.sites[4].pos) j = use(j, 3)
        j = approach(j, progress(j.dungeon).positions[0])
        send({ type: 'engage', index: 0 })
      } else {
        const index = area(j).sites.findIndex(
          (s, i) => s.type === 'enemy' && !j.world.cleared.includes(i)
        )
        if (index < 0) break
        j = visitSite(j, index)
      }
      j = resolve(j)
      if (j.place === 'world') {
        earnings += j.earnings
        j = visitSite(j, 0)
      }
      if (j.dungeon) {
        if (j.party.field.some((u) => u.damage)) {
          send({ type: 'beginCamp' })
          bump('scenes')
          for (const { id } of j.party.field) {
            const item = j.party.field
              .find((u) => u.id === id)
              .catalog.find((i) => recovery(i.purchase) && options(j.party, id, i.purchase.name).length)
            if (item) {
              const skill = item.purchase.name
              send({ type: 'activity', actor: id, skill, targets: options(j.party, id, skill)[0] })
              if (j.camp.critical) send({ type: 'campCritical', choice: 'double' })
              bump('Recovery')
            } else send({ type: 'activity', actor: id })
            if (j.camp.offer) break
          }
          if (!j.camp.offer) send({ type: 'endCamp' })
          if (j.camp?.offer) {
            send({ type: 'campDefeat', choice: 'consequence' })
            bump('Downtime Defeat')
          }
        }
        if (j.dungeon) {
          const banked = j.party.wealth - j.earnings
          j = clearBelfry(j, resolve)
          if (j.training) earnings += j.party.wealth - banked
        }
        if (j.training) {
          bump('clears')
          const pool = inventory(j.party).filter(
            ({ p, ref }) =>
              p.fn === 'Passive' &&
              !p.labels.includes('No Improvement') &&
              !j.party.marks.some((m) => m.name === ref.name) &&
              p.points < 150
          )
          const before = j.party.wealth
          send({ type: 'training', train: pool.length && before >= 10 ? [pool[0].ref] : [] })
          trainingCost += before - j.party.wealth
        }
      }
      while (j.party.pending || j.party.phase === 'improve' || j.evolution) {
        if (j.evolution) {
          bump('evolutions')
          send({ type: 'evolve', accept: true })
        } else if (j.party.pending)
          send({
            type: 'upgrade',
            add: j.party.pending.choices.length ? 0 : undefined,
            remove: j.party.pending.exchanges?.[0] ?? undefined,
          })
        else send({ type: 'improve', skill: j.party.marks[0] })
      }
      send({ type: 'townRest' })
      const ware = stock(j.seed, j.wins)[1]
      if (
        !j.sold.length &&
        n % 4 === 1 &&
        j.party.wealth >= ware.price &&
        !inventory(j.party).some(({ p }) => p.name.endsWith('Tonic'))
      ) {
        send({ type: 'buy', index: 1 })
        gearCost += ware.price
        bump('purchases')
      }
    }
    wealth += j.party.wealth
    deepStrictEqual(restore(encode(j)), { ...j, history: JSON.parse(encode(j)).history })
  } catch (e) {
    console.error({
      seed,
      last: j.history.slice(-2),
      stage: j.battle?.combat.stage,
    })
    throw e
  }
}
console.log(
  count,
  'Journeys × up to',
  length,
  dungeons ? 'dungeon attempts, replayed' : 'encounters, replayed',
  sums,
  { earnings, trainingCost, gearCost, wealth }
)

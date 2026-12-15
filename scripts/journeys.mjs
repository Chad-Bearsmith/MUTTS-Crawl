import { pick } from './policy.mjs'
import { journey, advance, encode, restore } from '../src/journey/journey.ts'
import { inventory } from '../src/journey/goods.ts'
import { training } from '../src/rules/advancement.ts'
import { deepStrictEqual } from 'node:assert'
const count = Number(process.argv[2] ?? 12),
  length = Number(process.argv[3] ?? 12)
const sums = {}
const bump = (k) => (sums[k] = (sums[k] ?? 0) + 1)
for (let seed = 0; seed < count; seed++) {
  let j = journey(seed, seed % 3)
  const send = (a) => (j = advance(j, a))
  try {
    for (let n = 0; n < length; n++) {
      const kind =
        n % 5 === 0
          ? 'Beacon'
          : n % 5 === 1
            ? 'Watch'
            : n % 5 === 3 && j.wins >= 3
              ? 'Elite'
              : n % 5 === 4 && j.elites
                ? 'Boss'
                : 'Skirmish'
      send({ type: 'depart', kind })
      while (j.battle.next.options.length) {
        if (j.battle.picks.length >= 500) throw Error('Command limit')
        send({ type: 'pick', index: j.battle.next.options.indexOf(pick(j.battle)) })
      }
      bump(kind + ' ' + j.battle.combat.stage)
      send({ type: 'finish' })
      if (j.offer) {
        bump(j.offer.type)
        send({ type: 'reward', accept: true })
      }
      if (j.evolution) send({ type: 'evolve', accept: true })
      if (j.place === 'road') {
        if (n % 3 === 0) continue
        send({ type: 'return' })
      }
      if (
        !j.sold.length &&
        n % 4 === 1 &&
        j.party.wealth >= 20 &&
        !inventory(j.party).some(({ p }) => p.name.endsWith('Tonic'))
      )
        send({ type: 'buy', index: 1 })
      const pool = inventory(j.party).filter(
        ({ p, ref }) =>
          !['Flaw', 'Universal'].includes(p.fn) &&
          !p.labels.includes('No Improvement') &&
          !j.party.marks.some((m) => m.name === ref.name) &&
          training(p.points) <= j.party.wealth
      )
      send({ type: 'townRest', train: pool.length ? [pool[n % pool.length].ref] : [] })
      while (j.party.pending || j.party.phase === 'improve' || j.evolution) {
        if (j.evolution) {
          bump('evolutions')
          send({ type: 'evolve', accept: true })
        } else if (j.party.pending)
          send({ type: 'upgrade', add: j.party.pending.choices.length ? 0 : undefined })
        else send({ type: 'improve', skill: j.party.marks[0] })
      }
    }
    deepStrictEqual(restore(encode(j)), { ...j, history: JSON.parse(encode(j)).history })
  } catch (e) {
    console.error({
      seed,
      attempts: j.attempts,
      last: j.history.slice(-2),
      stage: j.battle?.combat.stage,
    })
    throw e
  }
}
console.log(count, 'Journeys ×', length, 'encounters, replayed', sums)

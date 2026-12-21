// Review 19 designer thresholds and Review 20 proposals. Never imported
// by the Journey. Keep the original solo budget draw and all specialist slots.
import { stream } from '../../src/rules/construction.ts'
import { budget } from '../../src/rules/creation.ts'
import { derive } from '../../src/dungeon/layout.ts'
import { drop } from '../../src/journey/goods.ts'
import { payout } from '../../src/journey/journey.ts'
import { members } from './study.mjs'
export const table = Array.from({ length: 4 }, (_, rank) => {
  const base = 100 + 50 * rank
  return [
    ['ff', 25],
    ['fff', 37.5],
    ['ffff', 50],
    ['ee', 50],
    ['ef', 37.5],
  ].map(([code, step]) => ({
    code,
    rank,
    minimum: base + step,
    packages: members(rank, code),
    proposed: code === 'ef',
  }))
}).flat()
export function eligible(power, mixed = false) {
  return table.filter((t) => (mixed || !t.proposed) && power >= t.minimum)
}
export function slots(e, power, mixed = false) {
  if (e.guardian || e.rival) return []
  const rolled = budget(e.tier).limit
  return eligible(power, mixed).filter((t) => 25 * Math.floor(t.minimum / 25) === rolled)
}
export function offers(sites, power, chance, cap = Infinity, mixed = false) {
  const pool = []
  for (const e of sites) {
    const available = slots(e, power, mixed)
    if (!available.length) continue
    const r = stream(derive(e.seed, 'review20/optional'))
    const ticket = r.draw(10000)
    // A mixed pair receives one ticket beside two each for Foe groups.
    const weighted = available.flatMap((t) => (t.proposed ? [t] : [t, t]))
    if (ticket >= chance * 100) continue
    const chosen = r.pick(weighted)
    // A lower-tier partner can replace the second Foe. Never promote a
    // solo Boss or allocate an additional encounter slot.
    const adjacent = mixed && chosen.rank > 0 && chosen.code === 'ff' && r.draw(4) === 0
    const formation = adjacent
      ? {
          ...chosen,
          code: 'adjacent',
          proposed: true,
          packages: [chosen.packages[0], members(chosen.rank - 1, 'f')[0]],
        }
      : chosen
    pool.push({ seed: e.seed, formation, ticket })
  }
  // Choose the lowest ticket, avoiding a preference for the first floor.
  return pool.sort((a, b) => a.ticket - b.ticket || a.seed - b.seed).slice(0, cap)
}
export function settlement(result, party, packages) {
  if (result !== 'won') return
  const highest = packages.reduce((a, b) => (budget(a).limit >= budget(b).limit ? a : b))
  return {
    wealth: payout(party),
    wins: party.wins + 1,
    streak: party.streak + 1,
    table: drop(party.seed, party.wins + 1, highest),
  }
}

// Alternative to rolling on every room. A longer dungeon does not earn
// extra tickets. The map can still have zero qualifying optional sites.
export function dungeonOffer(sites, power, root, mixed = false) {
  if (stream(derive(root, 'review20/visit')).draw(3) !== 0) return []
  return offers(sites, power, 100, 1, mixed)
}

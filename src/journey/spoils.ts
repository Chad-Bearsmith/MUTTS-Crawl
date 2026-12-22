import type { Journey } from './journey.ts'
import { settleFinds } from '../rules/party.ts'

// Earnings include the walk to the entrance. A normal exit still secures
// those coins. Flee and Consequence forfeit all outstanding earnings.
export const secured = (j: Journey) => j.party.wealth - j.earnings
export function dungeonRisk(j: Journey) {
  if (!j.dungeon || j.dungeon.complete) return 0
  return Math.max(0, j.earnings - (j.dungeon.outsideEarnings ?? 0))
}
export function finds(j: Journey) {
  // The combat catalog already reflects any last Uses and transfers.
  const field = j.battle?.combat.state.field ?? j.party.field
  return field
    .filter((u) => u.allied)
    .flatMap((u) =>
      [...u.catalog, ...u.held]
        .filter((i) => !i.inherited && i.purchase.unsecured)
        .map(({ purchase: p }) => p.name)
    )
}
export function lossText(j: Journey, retreat = false) {
  const money = retreat ? dungeonRisk(j) : j.earnings
  return [...(money ? [money + ' Wealth'] : []), ...finds(j)].join(' · ')
}
export function secureDungeon(j: Journey) {
  j.earnings = Math.min(j.earnings, j.dungeon!.outsideEarnings ?? 0)
  j.party = settleFinds(j.party, true)
}
export function abandon(j: Journey, retreat: boolean, legacyEconomy: boolean) {
  const lost = retreat ? (legacyEconomy ? 0 : dungeonRisk(j)) : j.earnings
  const gear = legacyEconomy ? [] : finds(j)
  j.party = settleFinds(j.party, legacyEconomy)
  if (lost) j.party = { ...j.party, wealth: j.party.wealth - lost }
  j.earnings -= lost
  return [...(lost ? [lost + ' Wealth'] : []), ...gear].join(' · ')
}

// Reviews 19–20. A group replaces a rolled solo budget. Its roster is
// fixed at site creation, before later purchases, injuries or exploration.
import { derive } from '../dungeon/layout.ts'
import { stream } from '../rules/construction.ts'
import { budget, type EnemyPackage } from '../rules/creation.ts'

type Site = { seed: number; tier: EnemyPackage; guardian?: boolean; rival?: unknown }
type Formation = { minimum: number; members: EnemyPackage[] }
const ranks = ['Basic', 'Heroic', 'Legendary', 'Mythic'] as const
export function formations(site: Site, power: number): Formation[] {
  if (site.guardian || site.rival) return []
  const rolled = budget(site.tier).limit
  if (rolled > power || rolled < 125) return []
  const rank = Math.floor((rolled - 125) / 50)
  const base = 100 + 50 * rank
  const foe: EnemyPackage = `${ranks[rank]} Foe`
  const elite: EnemyPackage = `${ranks[rank]} Elite`
  if (rolled === base + 50)
    return [
      { minimum: rolled, members: [foe, foe, foe, foe] },
      { minimum: rolled, members: [elite, elite] },
    ]
  const pair = { minimum: rolled, members: [foe, foe] }
  if (power < base + 37.5) return [pair]
  return [
    pair,
    { minimum: base + 37.5, members: [foe, foe, foe] },
    { minimum: base + 37.5, members: [elite, foe] },
  ]
}
// A saved roster remains valid even if gear was sold after it appeared.
export function validGroup(tier: EnemyPackage, group: EnemyPackage[]) {
  return formations({ seed: 0, tier }, Infinity).some(({ members }) => {
    if (group.length !== members.length || group[0] !== members[0]) return false
    const rank = ranks.findIndex((rank) => members[0] === rank + ' Foe')
    if (members.length === 2 && rank > 0 && group[1] === ranks[rank - 1] + ' Foe') return true
    return members.every((t, i) => t === group[i])
  })
}
function ticket(site: Site, power: number) {
  const choices = formations(site, power)
  if (!choices.length) return
  const r = stream(derive(site.seed, 'review20/optional'))
  const priority = r.draw(10000)
  // 2:2:1 for pairs, trios and mixed groups. Equal weights otherwise.
  const { members } = r.pick(
    choices.flatMap((t) => (t.members.length === 2 && t.members[0] !== t.members[1] ? [t] : [t, t]))
  )
  const rank = ranks.findIndex((rank) => members[0] === rank + ' Foe')
  if (members.length === 2 && rank > 0 && r.draw(4) === 0) members[1] = `${ranks[rank - 1]} Foe`
  return { priority, members }
}
export function worldGroup(site: Site, power: number) {
  const draw = ticket(site, power)
  return draw && draw.priority < 2000 ? draw.members : undefined
}
export function placeDungeonGroup(
  sites: (Site & { group?: EnemyPackage[] })[],
  power: number,
  root: number
) {
  if (stream(derive(root, 'review20/visit')).draw(3) !== 0) return
  const draws = sites.flatMap((site) => {
    const t = ticket(site, power)
    return t ? [{ ...t, site }] : []
  })
  const pick = draws.sort((a, b) => a.priority - b.priority || a.site.seed - b.site.seed)[0]
  if (pick) pick.site.group = pick.members
}
export function rewardTier(tiers: Record<string, EnemyPackage>) {
  return Object.values(tiers).reduce((a, b) => (budget(a).limit >= budget(b).limit ? a : b))
}

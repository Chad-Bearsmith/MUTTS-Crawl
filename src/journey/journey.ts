import { home, townSeed, type World } from '../world/region.ts'
import { travel, type TravelAct } from '../world/travel.ts'
import { downtime, type Camp, type CampAct } from '../dungeon/downtime.ts'
import { visit, finishVisit, type ExpeditionAct } from '../dungeon/expedition.ts'
import type { Belfry } from '../dungeon/explore.ts'
// Journey policy lives outside the SRD engine. A save contains choices only.
import { party, stepParty, settleFight, relieve, type Party, type PartyCommand } from '../rules/party.ts'
import type { Reference } from '../rules/progression.ts'
import { labelOf } from '../rules/bindings.ts'
import { stream } from '../rules/construction.ts'
import { expedition, type Contract, type Kind } from '../encounters/generate.ts'
import { play, startContract, type Run } from '../encounters/run.ts'
import type { Look } from '../encounters/cast.ts'
import {
  bonus,
  inventory,
  drop,
  item,
  nextLook,
  partyArt,
  resale,
  roll,
  stock,
  type Bonus,
} from './goods.ts'
import { finished } from '../rules/combat.ts'

type Service = Extract<PartyCommand, { type: 'townRest' | 'improve' | 'upgrade' | 'fuse' | 'transfer' }>
export type Act =
  | TravelAct
  | CampAct
  | ExpeditionAct
  | Service
  | Extract<PartyCommand, { type: 'training' }>
  | { type: 'depart'; kind: Kind }
  | { type: 'pick'; index: number }
  | { type: 'finish' | 'return' }
  | { type: 'reward' | 'evolve'; accept: boolean }
  | { type: 'buy'; index: number }
  | { type: 'resell'; skill: Reference }
  | { type: 'flaw'; name: string; method: 'reduce' | 'remove' | 'objective' | 'reward' }
type Evolution = { ref: Reference; tag: string; title: string; appearance?: Look }
export type Journey = {
  seed: number
  choice: Contract['choice']
  history: Act[]
  party: Party
  looks: Record<string, Look>
  wins: number
  elites: number
  visits: number
  training?: boolean
  attempts: number
  streak: number
  world: World
  place: 'town' | 'world' | 'road' | 'dead' | 'belfry'
  earnings: number
  dungeon?: Belfry
  camp?: Camp
  sold: number[]
  message: string
  battle?: Run
  offer?: Bonus
  evolution?: Evolution
  objective?: { name: string; kind: 'Beacon' | 'Watch'; remaining: number }
  relief: number
}
export function journey(seed: number, choice: Contract['choice']): Journey {
  const b = expedition({ seed, choice, kind: 'Skirmish' }).player
  const s = party(b, roll(seed, 0, 0x426cf47d))
  s.live = true
  return {
    seed,
    choice,
    party: s,
    looks: partyArt(s, seed),
    history: [],
    world: home(),
    place: 'town',
    sold: [],
    earnings: 0,
    wins: 0,
    elites: 0,
    attempts: 0,
    visits: 0,
    streak: 0,
    relief: 0,
    message: 'Explore Windmill Hills or walk around town.',
  }
}
export const routes: readonly Kind[] = ['Skirmish', 'Beacon', 'Watch', 'Elite', 'Boss']
export function scout(j: Journey, kind: Kind) {
  if (!routes.includes(kind)) throw Error('Unavailable encounter')
  return startContract(
    { seed: roll(j.seed, j.attempts, 0xa7f6d34d), choice: j.choice, kind },
    j.party,
    j.looks
  )
}
export const payout = (j: Journey) => Math.min(20, 10 + j.streak * 5)
export const removal = (points: number) => 10 * points
export const trials = (points: number) => Math.ceil(points / 5)
function survived(j: Journey, name: string) {
  delete j.dungeon
  j.world = { ...j.world, local: false, fighting: undefined }
  j.party.wealth -= j.earnings
  const loss = j.earnings
  j.earnings = 0
  j.place = 'town'
  j.streak = 0
  j.message = 'Survived · ' + name + ' · Lost ' + loss + '¤. Rest before leaving.'
}
function settle(j: Journey) {
  const battle = j.battle!
  if (!finished(battle.combat)) throw Error('Unfinished encounter')
  delete j.battle
  const s = settleFight(j.party, battle.combat).party
  if (!s) {
    delete j.dungeon
    j.place = 'dead'
    j.message = 'Rowan fell in battle. This Journey has ended.'
    return
  }
  j.party = s
  const inside = j.place === 'belfry'
  if (inside) finishVisit(j, battle.combat.stage !== 'survived')
  if (battle.combat.stage === 'survived') {
    survived(j, battle.combat.offer!.name)
    return
  }
  if (j.place === 'world') {
    const w = j.world
    j.world = { ...w, cleared: [...w.cleared, w.fighting!], fighting: undefined }
  } else if (!inside) j.place = 'road'
  const pay = payout(j)
  j.earnings += pay
  j.wins++
  j.streak++
  j.sold = []
  if (battle.contract.kind === 'Elite') j.elites++
  j.party = stepParty(s, { type: 'awardWealth', amount: pay })
  j.message = 'Victory · +' + pay + '¤'
  const goal = j.objective
  if (
    goal &&
    goal.kind === battle.contract.kind &&
    battle.combat.objectives.some((g) => g.status === 'completed')
  ) {
    j.objective = { ...goal, remaining: goal.remaining - 1 }
    if (!j.objective.remaining) {
      j.party = relieve(j.party, goal.name)
      j.message += ' · Overcame ' + goal.name
      delete j.objective
    } else j.message += ' · ' + goal.kind + ' × ' + j.objective.remaining + ' left'
  }
  const table = drop(j.seed, j.wins)
  if (table.relief && j.party.build.skills.some((p) => p.fn === 'Flaw')) {
    j.relief++
    j.message += ' · Free Flaw Removal'
  }
  j.offer = bonus(j.party, table)
}
function evolve(j: Journey, ref: Reference, tag: string) {
  const p = item(j.party, ref)
  const id = 'player/' + p.name
  const appearance = p.fn === 'Independent' ? nextLook(j.looks[id]) : undefined
  const terms: Record<string, string> = {
    Blind: 'Eclipse',
    Immobile: 'Snare',
    Regenerate: 'Renewal',
    Lucky: 'Fortune',
    Summon: 'Calling',
    Detached: 'Wanderer',
    Unerring: 'Focus',
    Reset: 'Rebirth',
    Shared: 'Chorus',
    Revive: 'Revenant',
    Delay: 'Echo',
    Deployment: 'Vanguard',
    Innate: 'Instinct',
    Unreactable: 'Silence',
    Undefendable: 'Breach',
    Unreducable: 'Torrent',
    Unopposable: 'Will',
    Compel: 'Command',
    Resuscitate: 'Revival',
    'Self-Directed': 'Wayfinder',
    Any: 'Horizon',
    Fortune: 'Blessing',
  }
  const suffix =
    terms[tag] ??
    (tag.startsWith('Autonomous')
      ? 'Awakened'
      : tag.startsWith('Boost')
        ? 'Ascendant'
        : tag.startsWith('Hinder')
          ? 'Binding'
          : tag.startsWith('Recurring')
            ? 'Pulse'
            : tag.startsWith('Misfortune')
              ? 'Curse'
              : tag.startsWith('Reduce')
                ? 'Ward'
                : tag.startsWith('Fortune')
                  ? 'Favor'
                  : 'Reach')
  const used = new Set(inventory(j.party).flatMap(({ p }) => [p.name, p.displayName]))
  let title = p.name.split(' ')[0] + ' ' + suffix
  if (used.has(title)) title = p.name + ' ' + suffix
  for (let n = 2; used.has(title); n++) title = p.name + ' ' + suffix + ' ' + n
  j.evolution = {
    ref,
    tag,
    title,
    appearance,
  }
}
export function trialKind(j: Journey) {
  return stream(roll(j.seed, j.attempts, 0x3519b849)).pick(['Beacon', 'Watch'] as const)
}
function flaw(j: Journey, a: Extract<Act, { type: 'flaw' }>) {
  const p = j.party.build.skills.find((p) => p.name === a.name && p.fn === 'Flaw')
  if (!p) throw Error('Choose a personal Flaw')
  if (a.method === 'objective') {
    if (j.objective) throw Error('Complete your current Objective first')
    const kind = trialKind(j)
    j.objective = { name: p.name, kind, remaining: trials(p.points) }
    j.message = 'Complete ' + trials(p.points) + ' ' + kind + ' Objectives for ' + p.name + '.'
    return
  }
  const partial = a.method === 'reduce'
  const cost = a.method === 'reward' ? 0 : removal(partial ? 5 : p.points)
  if (!cost && j.relief <= 0) throw Error('No relief Reward')
  if (j.party.wealth < cost) throw Error('Insufficient Wealth')
  j.party = relieve(j.party, p.name, partial)
  j.party.wealth -= cost
  if (!cost) j.relief--
  if (!partial && j.objective?.name === p.name) delete j.objective
  j.message = p.name + (partial ? ' weakened' : ' removed') + ' · −' + cost + '¤'
}
function act(j: Journey, a: Act) {
  if ((a.type === 'reward' || a.type === 'evolve') && typeof a.accept !== 'boolean')
    throw Error('Expected decision')
  if (a.type === 'flaw' && !['reward', 'objective', 'remove', 'reduce'].includes(a.method))
    throw Error('Invalid Flaw option')
  if (j.place === 'dead') throw Error('Journey ended')
  if (j.training) {
    if (a.type !== 'training') throw Error('Choose Training or skip it first')
    const before = j.party.wealth
    j.party = stepParty(j.party, a)
    delete j.training
    j.message = a.train.length ? 'Training · −' + (before - j.party.wealth) + '¤' : 'Training skipped.'
    return
  }
  if (j.battle) {
    if (a.type === 'pick') {
      if (!Number.isSafeInteger(a.index) || a.index < 0) throw Error('Invalid decision')
      j.battle = play(j.battle, a.index)
      return
    }
    if (a.type === 'finish') return settle(j)
    throw Error('Finish the encounter first')
  }
  if (j.evolution) {
    if (a.type !== 'evolve') throw Error('Choose a form')
    const { ref, title, appearance } = j.evolution
    if (a.accept) {
      j.party = structuredClone(j.party)
      item(j.party, ref).displayName = title
      if (appearance) j.looks = { ...j.looks, ['player/' + ref.name]: { ...appearance, name: title } }
    }
    j.message = a.accept ? 'Evolved · ' + title : 'Kept the original form.'
    delete j.evolution
    return
  }
  if (j.offer) {
    if (a.type !== 'reward') throw Error('Choose a Reward')
    const offer = j.offer
    if (a.accept) {
      j.party = stepParty(j.party, offer)
      if (offer.type === 'awardTag') evolve(j, offer.skill, labelOf(offer.tag))
      else j.message += ' · ' + offer.skill.name
    }
    delete j.offer
    return
  }
  const s = j.party
  if (s.pending || s.phase === 'improve') {
    if (a.type !== 'improve' && a.type !== 'upgrade') throw Error('Finish Improvement')
    j.party = stepParty(s, a)
    if (a.type === 'upgrade' && s.pending) {
      j.message = s.pending.skill.name + ' · +' + s.pending.gain + ' BP'
      if (a.add !== undefined) evolve(j, s.pending.skill, labelOf(s.pending.choices[a.add]))
    }
    return
  }
  if (
    a.type === 'beginCamp' ||
    a.type === 'endCamp' ||
    a.type === 'activity' ||
    a.type === 'campCritical' ||
    a.type === 'campDefeat' ||
    a.type === 'toggleRegen'
  ) {
    const flaw = downtime(j, a)
    if (flaw) survived(j, flaw)
    return
  }
  if (j.camp) throw Error('Finish Downtime first')
  if (
    a.type === 'enter' ||
    a.type === 'walk' ||
    a.type === 'wait' ||
    a.type === 'useSite' ||
    a.type === 'engage'
  )
    return visit(j, a)
  if (j.place === 'belfry') throw Error('Reach a town exit first')
  if (
    a.type === 'explore' ||
    a.type === 'village' ||
    a.type === 'plaza' ||
    a.type === 'stride' ||
    a.type === 'interact' ||
    a.type === 'dress'
  )
    return travel(j, a)
  if (j.place === 'world') throw Error('Return to town first')
  if (a.type === 'depart') {
    if (j.world.local) j.world = { ...j.world, local: false }
    if (s.field[0].defeated) throw Error('Rest before departing')
    j.battle = scout(j, a.kind)
    j.attempts++
    return
  }
  if (j.place === 'road') {
    if (a.type !== 'return') throw Error('Return to town first')
    j.place = 'town'
    j.streak = 0
    j.earnings = 0
    j.message = 'Welcome back. Rest to recover. Marks carry over until a dungeon clear.'
    return
  }
  switch (a.type) {
    case 'flaw':
      return flaw(j, a)
    case 'buy': {
      const ware = stock(townSeed(j.seed, j.world.town), j.wins, !!j.world.town)[a.index]
      if (!Number.isInteger(a.index) || !ware || j.sold.includes(a.index + 3 * j.world.town))
        throw Error('Unavailable item')
      const { price } = ware
      j.party = stepParty(s, { type: 'buyEquipment', price, skill: ware.skill })
      j.sold = [...j.sold, a.index + 3 * j.world.town]
      j.message = ware.skill.name + ' · −' + price + '¤'
      return
    }
    case 'resell': {
      const { price } = resale(s, a.skill)
      j.party = stepParty(s, { type: 'sell', skill: a.skill, price })
      j.message = 'Sold ' + a.skill.name + ' · +' + price + '¤'
      return
    }
    case 'townRest':
    case 'transfer':
    case 'fuse':
      j.party = stepParty(s, a)
      j.message =
        a.type === 'townRest'
          ? 'Fully rested.'
          : a.type === 'transfer'
            ? 'Equipment transferred.'
            : 'Fusion complete.'
      return
    default:
      throw Error('Unavailable Journey command')
  }
}
export function advance(before: Journey, a: Act): Journey {
  const history = before.history.slice()
  const last = history.at(-1)
  const repeat =
    (last?.type === 'stride' && a.type === 'stride' && last.dir === a.dir) ||
    (last?.type === 'wait' && a.type === 'wait') ||
    (last?.type === 'walk' && a.type === 'walk' && last.dir === a.dir)
  if (repeat && (last.count ?? 1) + (a.count ?? 1) <= (a.type === 'wait' ? 120 : 80))
    history[history.length - 1] = { ...last, count: (last.count ?? 1) + (a.count ?? 1) }
  else history.push(structuredClone(a))
  const j = { ...before, history }
  act(j, a)
  if (j.party !== before.party) j.looks = partyArt(j.party, j.seed, j.looks)
  return j
}
export const slot = 'journey-v3'
export function encode({ seed, choice, history }: Journey) {
  return JSON.stringify({ version: slot, seed, choice, history })
}
export function restore(json: string) {
  const data = JSON.parse(json)
  if (data?.version !== slot || !Array.isArray(data.history) || data.history.length > 50000)
    throw Error('Invalid Journey')
  const j = journey(data.seed, data.choice)
  let ticks = 0
  for (const a of data.history) {
    if (a.type === 'stride' || a.type === 'walk' || a.type === 'wait') ticks += a.count ?? 1
    if (ticks > 500000) throw Error('Journey too long')
    const old = j.party
    act(j, a)
    if (j.party !== old) j.looks = partyArt(j.party, j.seed, j.looks)
  }
  j.history = data.history
  return j
}

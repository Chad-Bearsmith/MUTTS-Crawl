import { priorGenerator, type LegacyPool } from '../rules/archetypes/variation.ts'
import { generatorVersion } from '../generation.ts'
import { home, townName, townSeed, type World } from '../world/region.ts'
import { area, nearestTown, travel, type TravelAct } from '../world/travel.ts'
import { downtime, type Camp, type CampAct } from '../dungeon/downtime.ts'
import { visit, finishVisit, type ExpeditionAct } from '../dungeon/expedition.ts'
import type { Belfry } from '../dungeon/explore.ts'
// Journey policy lives outside the SRD engine.
import {
  party,
  stepParty,
  upgradeRepairs,
  settleFight,
  relieve,
  type Party,
  type PartyCommand,
} from '../rules/party.ts'
import type { Reference } from '../rules/progression.ts'
import { labelOf } from '../rules/bindings.ts'
import { rewardTier } from '../encounters/groups.ts'
import type { Contract } from '../encounters/generate.ts'
import { generateBuild } from '../rules/starters.ts'
import { recordPick, replayPick, type Run, type Beat, type RecordedPick } from '../encounters/run.ts'
import type { Look } from '../encounters/cast.ts'
import { models, townResidents } from './characters.ts'
import {
  bonus,
  otherBonus,
  inventory,
  drop,
  item,
  nextLook,
  partyLooks,
  resale,
  roll,
  stock,
  type Bonus,
} from './goods.ts'
import { abandon, secureDungeon } from './spoils.ts'
import { combatPay } from './economy.ts'
import { restock, townOffers, type Offer } from './market.ts'
import { independentGear } from '../rules/equipment.ts'
import { decision } from '../encounters/decisions.ts'
import { consequence, finished } from '../rules/combat.ts'

type Service = Extract<PartyCommand, { type: 'townRest' | 'improve' | 'upgrade' | 'fuse' | 'transfer' }>
export type Act =
  | TravelAct
  | CampAct
  | ExpeditionAct
  | Service
  | Extract<PartyCommand, { type: 'training' }>
  | { type: 'pick'; index: RecordedPick }
  | { type: 'finish' | 'flee' }
  | { type: 'reward'; accept: boolean; recipient?: string; alternate?: true }
  | { type: 'evolve'; accept: boolean }
  | { type: 'buy'; index: number }
  | { type: 'resell'; skill: Reference }
  | { type: 'flaw'; name: string; method: 'reduce' | 'remove' | 'reward' }
type Evolution = { ref: Reference; tag: string; companion?: string; title: string; appearance?: Look }
export type Journey = {
  readonly legacy?: LegacyPool
  seed: number
  choice: Contract['choice']
  readonly identity: Identity
  readonly residents: ReturnType<typeof townResidents>
  history: Act[]
  rules41From: number
  economyFrom: number
  equipmentFrom: number
  scalingFrom: number
  market: ReturnType<typeof restock>
  party: Party
  looks: Record<string, Look>
  wins: number
  visits: number
  training?: boolean
  streak: number
  world: World
  place: 'town' | 'world' | 'dead' | 'belfry'
  earnings: number
  dungeon?: Belfry
  camp?: Camp
  sold: number[]
  message: string
  battle?: Run
  offer?: Bonus
  otherOffers?: Bonus[]
  alternatives?: Extract<Bonus, { type: 'awardSkill' }>[]
  evolution?: Evolution
  relief: number
}
export { models }
export type Identity = Readonly<{ name: string; model: string }>
export const defaultHero: Identity = { name: 'Rowan', model: 'Rowan' }
export function journey(
  seed: number,
  choice: Contract['choice'],
  identity: Identity = defaultHero,
  legacy?: LegacyPool,
  offers:
    | typeof currentGenerator
    | typeof growthGenerator
    | typeof sharedBaneGenerator
    | typeof variedPartnerGenerator
    | typeof partnerGenerator
    | typeof variedFlawGenerator
    | typeof dungeonGenerator
    | typeof hazardGenerator
    | typeof variedZoneGenerator
    | typeof fixedZoneGenerator
    | typeof regionalGenerator
    | typeof valleyGenerator
    | typeof singleTagGenerator
    | typeof priorOfferGenerator = currentGenerator
): Journey {
  if (
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff ||
    typeof identity?.name !== 'string' ||
    !identity.name.trim() ||
    identity.name.length > 20 ||
    /[\x00-\x1f]/.test(identity.name) ||
    typeof identity.model !== 'string' ||
    !models.includes(identity.model)
  )
    throw Error('Invalid character')

  if (![0, 1, 2].includes(choice)) throw Error('Unknown encounter')
  const partners =
    !legacy &&
    (offers === currentGenerator || offers === growthGenerator || offers === sharedBaneGenerator
      ? 'adaptive'
      : offers === variedPartnerGenerator
        ? 'varied'
        : offers === partnerGenerator)
  const b = generateBuild(seed, choice, legacy, partners)
  const s = party(b, roll(seed, 0, 0x426cf47d))
  s.live = true
  if (partners) s.partners = partners
  if (!legacy && offers === currentGenerator) s.progressiveEnemies = 'defended'
  if (!legacy && offers === growthGenerator) s.progressiveEnemies = true
  if (partners || (!legacy && offers === variedFlawGenerator)) s.variedFlaws = true
  if (!legacy && offers !== priorOfferGenerator) s.expandedTags = true
  const zoneVariants = legacy ? undefined : zoneMode(offers)
  const regional = !!zoneVariants || (!legacy && offers === regionalGenerator)
  if (regional || (!legacy && offers === valleyGenerator)) s.mandatoryTags = true
  const looks = partyLooks(s, seed)
  looks.player = {
    ...looks.player,
    form: { ...looks.player.form, family: identity.model.toLowerCase(), name: identity.model },
    name: identity.name.trim(),
  }

  return {
    seed,
    choice,
    legacy,
    party: s,
    identity: Object.freeze({ name: looks.player.name, model: identity.model }),
    residents: townResidents(seed, identity.model, regional),
    looks,
    history: [],
    rules41From: 0,
    economyFrom: 0,
    equipmentFrom: 0,
    scalingFrom: 0,
    market: restock(s, 0),
    world: home({
      seed,
      build: b,
      original: !!legacy,
      regional,
      revisedDungeons: !legacy && (!!s.variedFlaws || offers === dungeonGenerator),
      zoneVariants,
    }),
    place: 'town',
    sold: [],
    earnings: 0,
    wins: 0,
    visits: 0,
    streak: 0,
    relief: 0,
    message: 'Leave town to explore Windmill Hills.',
  }
}
// All towns use the same restock clock with distinct town seeds. Snapshot
// the Build at that event so a reward or Fusion cannot silently swap a shelf.
export function townStock(j: Journey, historical = false): Offer[] {
  const { town, regional } = j.world
  const seed = townSeed(j.seed, town, regional)
  return historical
    ? stock(seed, j.wins, !!(town % 2), j.party)
    : townOffers(seed, !!(town % 2), j.market, !!j.world.terrain)
}
// Preserve the value of an existing dungeon until the player leaves it.
export function payout(j: Journey, tiers = j.battle?.tiers, scaled = true) {
  if (!tiers || !scaled || (j.dungeon && j.dungeon.wealthBP === undefined))
    return Math.min(20, 10 + j.streak * 5)
  return combatPay(j.streak, Object.values(tiers))
}
export const removal = (points: number) => 10 * points
function unsafeReturn(j: Journey, legacyEconomy: boolean) {
  const loss = abandon(j, false, legacyEconomy)
  delete j.dungeon
  j.world = { ...j.world, fighting: undefined }
  j.place = 'town'
  j.streak = 0
  return loss
}
function survived(j: Journey, name: string, legacyEconomy: boolean) {
  const loss = unsafeReturn(j, legacyEconomy)
  j.message = 'Survived · ' + name + (loss ? ' · Lost ' + loss : '') + '. Rest before leaving.'
}
function settle(
  j: Journey,
  exit: 'finish' | 'flee',
  historical: boolean,
  legacyEconomy: boolean,
  scaled: boolean
) {
  const battle = j.battle!
  if (exit === 'finish' && !finished(battle.combat)) throw Error('Unfinished encounter')
  const s = settleFight(j.party, battle.combat, exit).party
  delete j.battle
  if (!s) {
    if (!legacyEconomy) abandon(j, false, false)
    delete j.dungeon
    j.place = 'dead'
    j.message = j.identity.name + ' fell in battle. This Journey has ended.'
    return
  }
  j.party = s
  if (exit === 'flee') {
    const town = nearestTown(j)
    const loss = unsafeReturn(j, legacyEconomy)
    j.world.town = town
    j.world.pos = area(j).sites[town].pos
    j.world.facing = 0
    delete j.world.foot
    j.message =
      'Fled to ' + townName(j.seed, town, j.world.regional) + '.' + (loss ? ' Lost ' + loss + '.' : '')
    return
  }
  const inside = j.place === 'belfry'
  if (inside) finishVisit(j, battle.combat.stage !== 'survived')
  if (battle.combat.stage === 'survived') {
    survived(j, battle.combat.offer!.name, legacyEconomy)
    return
  }
  if (j.place === 'world') {
    const w = j.world
    j.world = { ...w, cleared: [...w.cleared, w.fighting!], fighting: undefined }
  }
  const pay = payout(j, battle.tiers, scaled)
  if (!j.dungeon?.complete || legacyEconomy) j.earnings += pay
  j.wins++
  j.streak++
  if (historical) j.sold = []
  j.party = stepParty(s, { type: 'awardWealth', amount: pay })
  j.message = 'Victory · +' + pay + '¤'
  const table = drop(j.seed, j.wins, rewardTier(battle.tiers))
  if (table.relief && j.party.build.skills.some((p) => p.fn === 'Flaw')) {
    j.relief++
    j.message += ' · Free Flaw Removal'
  }
  j.offer = bonus(j.party, table)
  if (table.kind === 'Skill') {
    const recipients = j.party.field.filter((u) => u.body && !independentGear(u.body))
    if (recipients.length)
      j.alternatives = recipients.map(({ body }) => {
        const ownerSkill = body!.name
        const grant = bonus(j.party, table, ownerSkill)
        if (grant?.type !== 'awardSkill') throw Error('Invalid Skill Reward')
        return grant
      })
  }
  if (j.offer) {
    const others = [j.offer, ...(j.alternatives ?? [])].flatMap(
      (a) => otherBonus(j.party, table, a) ?? []
    )
    if (others.length) j.otherOffers = others
  }
}
export function otherOffer(j: Journey, recipient?: string) {
  return j.otherOffers?.find((b) => (b.type === 'awardSkill' ? b.recipient : undefined) === recipient)
}
function evolve(j: Journey, ref: Reference, tag: string, companion?: string) {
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
    terms[tag.startsWith('Compel ') ? 'Compel' : tag] ??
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
    ...(companion ? { companion } : {}),
    title,
    appearance,
  }
}
function flaw(j: Journey, a: Extract<Act, { type: 'flaw' }>) {
  const p = j.party.build.skills.find((p) => p.name === a.name && p.fn === 'Flaw')
  if (!p) throw Error('Choose a personal Flaw')
  const partial = a.method === 'reduce'
  const cost = a.method === 'reward' ? 0 : removal(partial ? 5 : p.points)
  if (!cost && j.relief <= 0) throw Error('No relief Reward')
  if (j.party.wealth < cost) throw Error('Insufficient Wealth')
  j.party = relieve(j.party, p.name, partial)
  j.party.wealth -= cost
  if (!cost) j.relief--
  j.message = p.name + (partial ? ' weakened' : ' removed') + ' · −' + cost + '¤'
}
function act(
  j: Journey,
  a: Act,
  playback?: Beat[],
  historical = false,
  legacyEconomy = false,
  priorEquipment = false,
  scaled = true
) {
  if ((a.type === 'reward' || a.type === 'evolve') && typeof a.accept !== 'boolean')
    throw Error('Expected decision')
  if (a.type === 'flaw' && !['reward', 'remove', 'reduce'].includes(a.method))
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
      if (a.index == null) throw Error('Invalid decision')
      j.battle = replayPick(j.battle, a.index, playback)
      return
    }
    if (a.type === 'finish' || a.type === 'flee')
      return settle(j, a.type, historical, legacyEconomy, scaled)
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
    if (a.alternate !== undefined && (a.alternate !== true || !a.accept))
      throw Error('Invalid alternate Reward')
    const offer = a.alternate
      ? otherOffer(j, a.recipient)
      : a.recipient === undefined
        ? j.offer
        : j.alternatives?.find((g) => g.recipient === a.recipient)
    if (!offer || (!a.accept && a.recipient !== undefined)) throw Error('Choose an offered recipient')
    if (a.accept) {
      j.party = stepParty(j.party, offer)
      if (offer.type === 'awardTag')
        evolve(j, offer.skill, labelOf(offer.tag), offer.companion && labelOf(offer.companion))
      else j.message += ' · ' + offer.skill.name
    }
    delete j.otherOffers
    delete j.alternatives
    delete j.offer
    return
  }
  const s = j.party
  if (s.pending || s.phase === 'improve') {
    if (a.type !== 'improve' && a.type !== 'upgrade') throw Error('Finish Improvement')
    j.party = stepParty(s, a)
    if (a.type === 'upgrade' && s.pending) {
      j.message = s.pending.skill.name + ' · +' + s.pending.gain + ' BP'
      if (a.add !== undefined) {
        const companion =
          s.pending.companions?.[a.add] ??
          (a.repair !== undefined && a.remove !== undefined
            ? upgradeRepairs(s, a.add, a.remove)[a.repair].tag
            : undefined)
        evolve(j, s.pending.skill, labelOf(s.pending.choices[a.add]), companion && labelOf(companion))
      }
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
    const flaw = downtime(j, a, legacyEconomy)
    if (flaw) survived(j, flaw, legacyEconomy)
    else if (!legacyEconomy && a.type === 'campDefeat' && a.choice === 'death') abandon(j, false, false)
    return
  }
  if (j.camp) throw Error('Finish Downtime first')
  if (a.type === 'walk' || a.type === 'wait' || a.type === 'useSite' || a.type === 'engage') {
    const clears = j.world.completions
    visit(j, a, legacyEconomy, priorEquipment)
    if (!historical && j.world.completions > clears) {
      j.sold = []
      j.market = restock(j.party, j.market.cycle + 1, priorEquipment, scaled)
    }
    return
  }
  if (j.place === 'belfry') throw Error('Reach a town exit first')
  if (a.type === 'explore' || a.type === 'stride' || a.type === 'interact')
    return travel(j, a, priorEquipment, scaled)
  if (j.place === 'world') throw Error('Return to town first')
  switch (a.type) {
    case 'flaw':
      return flaw(j, a)
    case 'buy': {
      const ware = townStock(j, historical)[a.index]
      if (!Number.isInteger(a.index) || !ware || j.sold.includes(a.index + 3 * j.world.town))
        throw Error('Unavailable item')
      const { price } = ware
      j.party = stepParty(s, { type: 'buyEquipment', ...ware })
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
      j.party = stepParty(s, a, legacyEconomy)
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
// Live play never allocates or appends to a lifetime command stream.
export function playAction(before: Journey, input: Act) {
  return applyAction(before, input, before.history)
}

// Keep recording available for the simulation suite and v17 fixtures.
export function advance(before: Journey, input: Act) {
  return applyAction(before, input, before.history.slice())
}
function applyAction(before: Journey, input: Act, history: Act[]) {
  const a: Act =
    input.type === 'pick' &&
    before.battle &&
    (typeof input.index === 'number' || !('targetsFirst' in input.index || 'controls' in input.index))
      ? { ...input, index: recordPick(before.battle, input.index) }
      : input
  if (history !== before.history) {
    const last = history.at(-1)
    const repeat =
      (last?.type === 'stride' && a.type === 'stride' && last.dir === a.dir) ||
      (last?.type === 'wait' && a.type === 'wait') ||
      (last?.type === 'walk' && a.type === 'walk' && last.dir === a.dir)
    if (
      repeat &&
      history.length >
        Math.max(before.rules41From, before.economyFrom, before.equipmentFrom, before.scalingFrom) &&
      (last.count ?? 1) + (a.count ?? 1) <= (a.type === 'wait' ? 120 : 80)
    )
      history[history.length - 1] = { ...last, count: (last.count ?? 1) + (a.count ?? 1) }
    else history.push(structuredClone(a))
  }
  const j = { ...before, history }
  // An empty old v17 file still has a legacy starting shop. Its first
  // recorded command starts in town and cannot create an encounter.
  if (!before.history.length && history.length && !before.market.owned) j.equipmentFrom = 1
  // Reading a landmark is transient. Only the route belongs in the save.
  if (act(j, a) === 'story') j.history = before.history
  if (j.party !== before.party) j.looks = partyLooks(j.party, j.seed, j.looks)
  return j
}
// The legacy replay format, separate from the live state format.
export const slot = 'journey-v17'
// Keep the storage namespace discoverable. Each replay selects its original
// pool of starting and Enemy recipes for its entire lifetime.
export const priorOfferGenerator = 'crawl-64-v2'
// v3 changes offer indices only. It uses the v2 roster and encounters.
export const singleTagGenerator = 'crawl-64-v3'
// A v3 menu index must never silently acquire a different Tag in v4.
export const valleyGenerator = 'crawl-64-v4'
// v5 assigns a regional map, residents, market seeds and encounter sites.
// Commands store directions, so existing v17 Journeys retain their own map.
export const regionalGenerator = 'crawl-64-v5'
// v6 binds terrain and compatible opponents at site creation. Earlier
// histories must keep their original Mist, stock and indexed combat choices.
export const fixedZoneGenerator = 'crawl-64-v6'
// v7 composes source effects. Keep fixed effects for v6 combat indices.
export const variedZoneGenerator = 'crawl-64-v7'
// v8 introduces pure hazards. Older recorded targets must keep their names.
export const hazardGenerator = 'crawl-64-v8'
// Keyless Bell and Seal floors change site indices. Preserve recorded routes.
export const dungeonGenerator = 'crawl-64-v9'
// Enemy weaknesses can change the next legal command. Restore each Journey
// with its original rules, including offered and accepted Consequences.
export const variedFlawGenerator = 'crawl-64-v10'
// New partner purchases and weaknesses change combat outcomes and Reward choices.
export const partnerGenerator = 'crawl-64-v11'
// A different opening response can change legal commands, including a pending Reward.
export const variedPartnerGenerator = 'crawl-64-v12'
// New deployment forms, triggers and weakness gates affect recorded decisions.
// Shared Bane purchases change subsequent combat and treatment decisions.
export const sharedBaneGenerator = 'crawl-64-v14'
// The Enemy recipe is part of the Journey, including sites not yet visited.
export const growthGenerator = 'crawl-64-v15'
export const currentGenerator = 'crawl-64-v16'
const zoneGenerators = {
  fixed: fixedZoneGenerator,
  varied: variedZoneGenerator,
  hazards: hazardGenerator,
}
function zoneMode(generator: string) {
  if (
    generator === currentGenerator ||
    generator === growthGenerator ||
    generator === sharedBaneGenerator ||
    generator === variedPartnerGenerator ||
    generator === partnerGenerator ||
    generator === variedFlawGenerator ||
    generator === dungeonGenerator ||
    generator === hazardGenerator
  )
    return 'hazards'
  if (generator === variedZoneGenerator) return 'varied'
  if (generator === fixedZoneGenerator) return 'fixed'
}
export function generatorOf({ legacy, party, world }: Journey) {
  return legacy === true
    ? generatorVersion
    : (legacy ??
        (world.revisedDungeons
          ? party.partners
            ? party.partners === 'adaptive'
              ? party.progressiveEnemies === 'defended'
                ? currentGenerator
                : party.progressiveEnemies
                  ? growthGenerator
                  : sharedBaneGenerator
              : party.partners === 'varied'
                ? variedPartnerGenerator
                : partnerGenerator
            : party.variedFlaws
              ? variedFlawGenerator
              : dungeonGenerator
          : world.zoneVariants
            ? zoneGenerators[world.zoneVariants]
            : world.regional
              ? regionalGenerator
              : party.mandatoryTags
                ? valleyGenerator
                : party.expandedTags
                  ? singleTagGenerator
                  : priorOfferGenerator))
}
export function encode(j: Journey) {
  const {
    seed,
    choice,
    identity,
    history,
    battle,
    rules41From,
    economyFrom,
    equipmentFrom,
    scalingFrom,
  } = j
  return JSON.stringify({
    version: slot,
    unread: battle?.review?.length || undefined,
    generator: generatorOf(j),
    seed,
    choice,
    identity,
    rules41From: rules41From < history.length ? rules41From : undefined,
    economyFrom: economyFrom < history.length ? economyFrom : undefined,
    equipmentFrom:
      (!history.length && j.market.owned) || equipmentFrom < history.length ? equipmentFrom : undefined,
    scalingFrom: scalingFrom < history.length ? scalingFrom : undefined,
    history,
  })
}
// Only legacy v17 input requires replay budgets. Current saves never use these.
export const replayLimits = { bytes: 32_000_000, actions: 500_000, ticks: 8_000_000 }
export function checkSize(bytes: number, actions: number, ticks: number) {
  if (bytes > replayLimits.bytes || actions > replayLimits.actions || ticks > replayLimits.ticks)
    throw Error('Journey too long')
}
export function movementCount(history: Act[]) {
  let ticks = 0
  for (const a of history) {
    if (!a || typeof a !== 'object') throw Error('Invalid Journey command')
    if (a.type !== 'stride' && a.type !== 'walk' && a.type !== 'wait') continue
    const n = a.count ?? 1
    if (!Number.isSafeInteger(n) || n < 1 || n > (a.type === 'wait' ? 120 : 80))
      throw Error('Invalid duration')
    ticks += n
  }
  return ticks
}
const generators = new Set<string>([
  generatorVersion,
  priorGenerator,
  currentGenerator,
  growthGenerator,
  sharedBaneGenerator,
  variedPartnerGenerator,
  partnerGenerator,
  variedFlawGenerator,
  dungeonGenerator,
  hazardGenerator,
  variedZoneGenerator,
  fixedZoneGenerator,
  regionalGenerator,
  valleyGenerator,
  singleTagGenerator,
  priorOfferGenerator,
])
export const supportedGenerator = (id: string) => generators.has(id)
// Existing on-device v17 saves were written without size limits. Convert
// those once, preserving command validity checks and cancellation throughout.
export function readReplay(json: string, source: 'local' | 'file' = 'file') {
  if (source === 'file') checkSize(json.length, 0, 0)
  const bytes = new TextEncoder().encode(json).length
  if (source === 'file') checkSize(bytes, 0, 0)
  const data = JSON.parse(json)
  if (
    data?.version !== slot ||
    'rewardsFrom' in data ||
    'offersFrom' in data ||
    !supportedGenerator(data.generator) ||
    !data.identity ||
    !Array.isArray(data.history) ||
    (data.rules41From !== undefined &&
      (!Number.isSafeInteger(data.rules41From) ||
        data.rules41From < 0 ||
        data.rules41From >= data.history.length)) ||
    (data.economyFrom !== undefined &&
      (!Number.isSafeInteger(data.economyFrom) ||
        data.economyFrom < 0 ||
        data.economyFrom >= data.history.length)) ||
    (data.scalingFrom !== undefined &&
      (!Number.isSafeInteger(data.scalingFrom) ||
        data.scalingFrom < 0 ||
        data.scalingFrom >= data.history.length)) ||
    (data.equipmentFrom !== undefined &&
      (!Number.isSafeInteger(data.equipmentFrom) ||
        data.equipmentFrom < 0 ||
        data.equipmentFrom > data.history.length)) ||
    (source === 'file' && data.history.length > replayLimits.actions)
  )
    throw Error('Invalid Journey')
  const ticks = movementCount(data.history)
  if (source === 'file') checkSize(bytes, data.history.length, ticks)
  return { data, bytes, ticks }
}

function* replay(json: string, source: 'local' | 'file' = 'file') {
  const { data } = readReplay(json, source)
  const j = journey(
    data.seed,
    data.choice,
    data.identity,
    data.generator === generatorVersion
      ? true
      : data.generator === priorGenerator
        ? priorGenerator
        : undefined,
    data.generator === growthGenerator ||
      data.generator === sharedBaneGenerator ||
      data.generator === variedPartnerGenerator ||
      data.generator === partnerGenerator ||
      data.generator === variedFlawGenerator ||
      data.generator === dungeonGenerator ||
      data.generator === priorOfferGenerator ||
      data.generator === singleTagGenerator ||
      data.generator === valleyGenerator ||
      data.generator === regionalGenerator ||
      data.generator === hazardGenerator ||
      data.generator === variedZoneGenerator ||
      data.generator === fixedZoneGenerator
      ? data.generator
      : currentGenerator
  )
  // Old index-based purchases and Automatic reactions replay as recorded.
  // At the first new command, freeze the current shelf without a free refill.
  j.rules41From = data.rules41From ?? data.history.length
  // Commands before this point were funded and resolved under the old rules.
  j.economyFrom = data.economyFrom ?? data.history.length
  // v17 replays predate party-wide scoring. Keep old tier draws and item
  // indexes through the last original command. A direct v18 save already
  // has its maps and shelf snapshot, so only future generation changes.
  j.scalingFrom = data.scalingFrom ?? data.history.length
  j.equipmentFrom = data.equipmentFrom ?? data.history.length
  if (j.equipmentFrom || data.equipmentFrom === undefined) j.market = restock(j.party, 0, true)
  const { history, unread } = data
  const playback: Beat[] = []
  for (let i = 0; i < history.length; i++) {
    yield
    const a = history[i]
    const historical = i < j.rules41From
    const oldEconomy = i < j.economyFrom
    if (historical && j.battle) j.battle.combat.state.pre41 = true
    const old = j.party
    if (
      act(
        j,
        a,
        unread && i === history.length - 1 ? playback : undefined,
        historical,
        oldEconomy,
        i < j.equipmentFrom,
        i >= j.scalingFrom
      ) === 'story'
    )
      throw Error('Invalid Journey command')
    if (j.party !== old) j.looks = partyLooks(j.party, j.seed, j.looks)
    if (oldEconomy && j.battle && !j.battle.combat.state.legacyEconomy) {
      j.battle.combat.state.legacyEconomy = true
      j.battle.next = decision(j.battle.combat)
    }
    if (i + 1 === j.economyFrom) {
      if (j.battle) {
        const c = j.battle.combat
        delete c.state.legacyEconomy
        // An unanswered offer must still be valid after gear is forfeited.
        // A Consequence already accepted remains part of the recorded build.
        if (c.stage === 'defeat' || c.stage === 'confirm')
          c.offer = consequence(
            c.state.field.find((u) => u.id === 'player')!,
            c.seed
          )
        j.battle.next = decision(c)
      }
      if (j.camp?.offer) j.camp.offer = consequence(j.party.field[0], j.party.rng)
      if (j.dungeon?.complete) secureDungeon(j)
    }
    if (i + 1 === j.rules41From) {
      j.market = restock(j.party, j.wins, true)
      if (j.battle) delete j.battle.combat.state.pre41
    }
  }
  if (unread !== undefined) {
    const results = playback.filter((b) => b.confirm)
    if (!j.battle || !Number.isSafeInteger(unread) || unread < 1 || unread > results.length)
      throw Error('Invalid combat result position')
    j.battle.review = results.slice(-unread)
  } else if (j.battle?.review) j.battle.review = undefined
  j.history = history
  return j
}

export function restore(json: string): Journey {
  const it = replay(json)
  for (;;) {
    const step = it.next()
    if (step.done) return step.value
  }
}

// Keep paint, scrolling and cancellation responsive during a first import.
async function finishReplay(it: Generator<void, Journey>, signal?: AbortSignal) {
  let deadline = performance.now() + 12
  for (;;) {
    signal?.throwIfAborted()
    const step = it.next()
    if (step.done) return step.value
    if (performance.now() >= deadline) {
      await new Promise((resolve) => setTimeout(resolve, 0))
      deadline = performance.now() + 12
    }
  }
}
export function replayFile(raw: string, signal?: AbortSignal, source: 'local' | 'file' = 'file') {
  return finishReplay(replay(raw, source), signal)
}

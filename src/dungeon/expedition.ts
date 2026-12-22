// One authoritative set of commands for walking, interactions and replay.
// Commands never supply prices, loot, opponent seeds or saved positions.
import { center, mark, inReach } from '../exploration/navigation.ts'
import type { Journey } from '../journey/journey.ts'
import { castTraders } from '../journey/characters.ts'
import { abandon, secured, secureDungeon } from '../journey/spoils.ts'
import { budget } from '../rules/creation.ts'
import { clearPay, treasurePay } from '../journey/economy.ts'
import { stock } from '../journey/goods.ts'
import { stepParty } from '../rules/party.ts'
import { repopulate } from '../world/region.ts'
import { planDungeon, battleZones } from '../encounters/zonePlan.ts'
import { specialist } from '../encounters/generate.ts'
import { placeDungeonGroup } from '../encounters/groups.ts'
import { powerBand, powerValue } from '../encounters/scaling.ts'
import { startContract } from '../encounters/run.ts'
import { derive, distance } from './layout.ts'
import {
  type Belfry,
  change,
  discover,
  gate,
  here,
  mist,
  move,
  progress,
  tick,
  travel,
} from './explore.ts'

export type ExpeditionAct =
  | { type: 'walk'; dir: number; count?: number }
  | { type: 'wait'; count?: number }
  | { type: 'useSite'; index: number; buy?: number }
  | { type: 'engage'; index: number }

export function opponent(j: Journey, i: number) {
  const d = j.dungeon!,
    e = here(d).spawns[i]
  return startContract(
    {
      kind: e.group ? 'Patrol' : e.kind,
      group: e.group,
      seed: e.seed,
      choice: j.choice,
      legacy: j.legacy,
      tier: e.tier,
    },
    j.party,
    j.looks,
    {
      mist: mist(d, e),
      kiln: d.kiln,
    },
    e.rival,
    e.terrain && battleZones(e.terrain, j.party.build, progress(d).drained, e.guardian)
  )
}
export function dungeonStock(d: Belfry, seed: number, party: Journey['party'], find = false) {
  return stock(seed, 0, false, find ? party : (d.traderKit ?? party), false, d.wealthBP, find)
}
export function visit(
  j: Journey,
  a: ExpeditionAct | { type: 'enter'; kiln: boolean; entrance: number },
  legacyEconomy = false,
  priorPower = false,
  scaled = true
) {
  if (a.type === 'enter') {
    if (j.place !== 'world' || j.party.field[0].defeated) throw Error('Reach the entrance first')
    const seed =
      a.entrance >= 12
        ? derive(j.seed, 'entrance/' + a.entrance)
        : a.kiln
          ? derive(j.seed, 'kiln')
          : j.seed
    const moon = !a.kiln && derive(seed, 'moon/' + j.visits) % 4 === 0
    j.dungeon = discover(
      seed,
      j.visits++,
      moon,
      powerBand(j.party.build, priorPower),
      j.world.revisedDungeons ? (a.kiln ? 'kiln' : 'belfry') : 'classic'
    )
    if (scaled) {
      const final = j.dungeon.maps.at(-1)!.spawns.find((e) => e.guardian)!
      j.dungeon.wealthBP = budget(final.tier).limit
      // Rewards collected inside the dungeon cannot change a merchant's stock.
      j.dungeon.traderKit = {
        build: {
          skills: j.party.build.skills
            .filter((p) => !p.labels.includes('No Improvement') && p.fn !== 'Flaw')
            .map(({ fn, labels, bindings }) => ({ fn, labels, bindings })),
        },
      }
    }
    j.dungeon.outsideEarnings = j.earnings
    for (const map of j.dungeon.maps)
      for (const e of map.spawns)
        e.rival = specialist(
          e.seed,
          e.tier,
          j.party.build,
          j.world.terrain ? undefined : mist(j.dungeon, e),
          !!j.legacy
        )
    if (!j.legacy)
      placeDungeonGroup(
        j.dungeon.maps.flatMap((m) => m.spawns),
        powerValue(j.party.build, priorPower),
        j.dungeon.maps[0].seed
      )
    if (j.world.foot !== undefined) j.dungeon.foot = center(j.dungeon.pos)
    castTraders(j.dungeon.maps, j.identity.model, j.residents)
    if (a.kiln) {
      j.dungeon.kiln = true
      const names = [
        'Coaling Gate',
        'Crucible',
        'Tinder Room',
        'Casting Pit',
        'Brickworks',
        'Glass Gallery',
        'Ash Yard',
        'Steam Baths',
        'Molten Choir',
        'Quenching Pool',
        'Furnace Hall',
        'Smelter',
      ]
      for (const m of j.dungeon.maps)
        for (const r of m.rooms) r.name = names[(r.id + m.seed) % names.length]
    }
    if (j.world.terrain) planDungeon(j.dungeon, j.seed, a.entrance, j.party.build, j.world.zoneVariants)
    j.place = 'belfry'
    j.message = a.kiln
      ? 'Explore the Sunken Kiln.'
      : moon
        ? 'Moonlight fills the Belfry.'
        : 'Explore the Flooded Belfry.'
    return
  }
  if (j.place !== 'belfry' || !j.dungeon) throw Error('Enter the Belfry first')
  const d = (j.dungeon = change(j.dungeon))
  const m = here(d),
    f = progress(d)
  if (a.type === 'walk' || a.type === 'wait') {
    const n = a.count ?? 1
    if (!Number.isSafeInteger(n) || n < 1 || n > (a.type === 'walk' ? 80 : 120))
      throw Error('Invalid duration')
    for (let i = 0; i < n; i++)
      if (a.type === 'walk') move(d, a.dir)
      else tick(d)
    return
  }
  if (!Number.isInteger(a.index)) throw Error('Choose a target')
  if (a.type === 'engage') {
    const p = f.positions[a.index]
    if (
      !p ||
      (d.foot === undefined ? distance(d.pos, p) > 2 : !inReach(d.foot, mark('enemy', p, a.index)))
    )
      throw Error('Move closer to the Enemy')
    d.opponent = a.index
    j.battle = opponent(j, a.index)
    return
  }
  const t = m.sites[a.index]
  if (
    !t ||
    (d.foot === undefined
      ? distance(d.pos, t.pos) > 1
      : !inReach(d.foot, mark(t.kind, t.pos, a.index))) ||
    f.taken.includes(t.pos)
  )
    throw Error('Move next to an available object')
  const grant = (amount: number, message: string) => {
    j.party = stepParty(j.party, { type: 'awardWealth', amount })
    if (!d.complete || legacyEconomy) j.earnings += amount
    j.message = message + ' · +' + amount + '¤'
  }
  function back() {
    j.place = 'town'
    if (d.complete) j.training = true
    const lost = abandon(j, true, legacyEconomy)
    delete j.dungeon
    j.message = d.complete
      ? 'Dungeon cleared · Spoils secured.'
      : 'Returned safely.' + (lost ? ' Lost ' + lost + '.' : '')
    j.earnings = j.streak = 0
  }
  switch (t.kind) {
    case 'exit':
      return back()
    case 'up':
      travel(d, false)
      j.message = 'Climbed the stair.'
      return
    case 'valve':
      if (f.drained) throw Error('Already drained')
      f.drained = true
      j.message = d.family
        ? 'Treasure passage open · floor drained.'
        : 'Treasure passage open · the mist lifts.'
      return
    case 'key':
      f.key = true
      f.taken = [...f.taken, t.pos]
      j.message = 'Found the brass key.'
      return
    case 'merchant': {
      const index = a.buy
      if (index === undefined || !Number.isInteger(index) || f.sold.includes(index))
        throw Error('Choose available equipment')
      const ware = dungeonStock(d, t.seed, j.party)[index]
      if (!ware) throw Error('Unknown equipment')
      const { price } = ware
      if (!legacyEconomy && price > secured(j)) throw Error('Insufficient secured Wealth')
      j.party = stepParty(j.party, { type: 'buyEquipment', price, skill: ware.skill })
      if (legacyEconomy) {
        j.earnings = Math.max(0, j.earnings - price)
        // Old traders could spend the coins brought in from the overworld.
        // Those spent coins cannot cover treasure earned later in this visit.
        d.outsideEarnings = Math.min(d.outsideEarnings ?? 0, j.earnings)
      }
      f.sold = [...f.sold, index]
      j.message = ware.skill.name + ' · −' + price + '¤'
      return
    }
    case 'chest':
    case 'secret': {
      f.taken = [...f.taken, t.pos]
      const gear = dungeonStock(d, t.seed, j.party, true)[derive(t.seed, 'gear') % 3].skill
      if (
        (t.kind === 'secret' || derive(t.seed, 'item') % 3 === 0) &&
        !j.party.build.skills.some((p) => p.name === gear.name)
      ) {
        j.party = stepParty(j.party, {
          type: 'awardSkill',
          skill: d.complete ? gear : { ...gear, unsecured: true },
        })
        j.message = 'Found ' + gear.name + '.'
      } else grant(treasurePay(derive(t.seed, 'coins'), d.wealthBP), 'Treasure')
      return
    }
    case 'down':
    case 'seal':
    case 'relic':
    case 'bell': {
      if (gate(d)) throw Error(gate(d))
      if (t.kind === 'down') {
        f.unlocked = true
        travel(d, true)
        j.message = 'Descended the stair.'
        return
      }
      if (d.complete) return back()
      if (!legacyEconomy) secureDungeon(j)
      d.complete = true
      j.world = repopulate(j.world, j.seed, j.party.build, !!j.legacy, priorPower)
      f.unlocked = true
      grant(clearPay(d.wealthBP), (d.kiln ? 'Kiln' : 'Belfry') + ' complete · Town Lift ready')
      return
    }
  }
}
export function finishVisit(j: Journey, won: boolean) {
  const d = (j.dungeon = change(j.dungeon!))
  const f = progress(d)
  if (won) {
    f.positions[d.opponent!] = 0
    f.cleared = [...f.cleared, d.opponent!]
  }
  delete d.opponent
}

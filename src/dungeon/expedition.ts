// One authoritative set of commands for walking, interactions and replay.
// Commands never supply prices, loot, opponent seeds or saved positions.
import type { Journey } from '../journey/journey.ts'
import { stock } from '../journey/goods.ts'
import { stepParty } from '../rules/party.ts'
import { startContract } from '../encounters/run.ts'
import { derive, distance } from './layout.ts'
import { change, discover, gate, here, mist, move, progress, tick, travel } from './explore.ts'

export type ExpeditionAct =
  | { type: 'enter'; boss?: boolean; moon?: boolean; kiln?: boolean }
  | { type: 'walk'; dir: number; count?: number }
  | { type: 'wait'; count?: number }
  | { type: 'useSite'; index: number; buy?: number }
  | { type: 'engage'; index: number }

export function opponent(j: Journey, i: number) {
  const d = j.dungeon!,
    e = here(d).spawns[i]
  return startContract({ kind: e.kind, seed: e.seed, choice: j.choice }, j.party, j.looks, {
    mist: mist(d, e),
    kiln: d.kiln,
  })
}
export function visit(j: Journey, a: ExpeditionAct) {
  if (a.type === 'enter') {
    if (j.place !== 'town' || j.party.field[0].defeated) throw Error('Depart from town after recovery')
    if ([a.kiln, a.moon, a.boss].some((v) => v !== undefined && typeof v !== 'boolean'))
      throw Error('Invalid dungeon option')
    if (a.kiln && a.moon) throw Error('Choose one dungeon')
    j.dungeon = discover(a.kiln ? derive(j.seed, 'kiln') : j.seed, j.visits++, !!a.boss, !!a.moon)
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
    j.world = { ...j.world, local: false }
    j.place = 'belfry'
    j.message = a.kiln ? 'Explore the Sunken Kiln.' : 'Explore the Flooded Belfry.'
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
    if (!p || distance(d.pos, p) > 2) throw Error('Move closer to the Enemy')
    d.opponent = a.index
    j.battle = opponent(j, a.index)
    j.attempts++
    return
  }
  const t = m.sites[a.index]
  if (!t || distance(d.pos, t.pos) > 1 || f.taken.includes(t.pos))
    throw Error('Move next to an available object')
  const grant = (amount: number, message: string) => {
    j.party = stepParty(j.party, { type: 'awardWealth', amount })
    j.earnings += amount
    j.message = message + ' · +' + amount + '¤'
  }
  function back() {
    j.place = 'town'
    if (d.complete) j.training = true
    delete j.dungeon
    j.message = (d.complete ? 'Dungeon cleared' : 'Returned safely') + ' · ' + j.earnings + '¤ secured.'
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
      j.message = 'Shortcut open · the mist lifts.'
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
      const ware = stock(t.seed, 0)[index]
      if (!ware) throw Error('Unknown equipment')
      const { price } = ware
      j.party = stepParty(j.party, { type: 'buyEquipment', price, skill: ware.skill })
      j.earnings = Math.max(0, j.earnings - price)
      f.sold = [...f.sold, index]
      j.message = ware.skill.name + ' · −' + price + '¤'
      return
    }
    case 'chest':
    case 'secret': {
      f.taken = [...f.taken, t.pos]
      const gear = stock(t.seed, 0)[derive(t.seed, 'gear') % 3].skill
      if (
        (t.kind === 'secret' || derive(t.seed, 'item') % 3 === 0) &&
        !j.party.build.skills.some((p) => p.name === gear.name)
      ) {
        j.party = stepParty(j.party, { type: 'awardSkill', skill: gear })
        j.message = 'Found ' + gear.name + '.'
      } else grant(5 + (derive(t.seed, 'coins') % 11), 'Treasure')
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
      d.complete = true
      f.unlocked = true
      grant(30, (d.kiln ? 'Kiln' : 'Belfry') + ' complete · Town Lift ready')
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

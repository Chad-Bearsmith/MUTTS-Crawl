// Generate encounters at 175 BP, then fight the surviving patrols with
// a stronger party. Check the quoted tier against a real win and a retreat.
import assert from 'node:assert/strict'
import { fixture, players } from '../review27/fixtures.mjs'
import { choice } from '../review12.mjs'
import { party } from '../../src/rules/party.ts'
import { canFlee } from '../../src/rules/combat.ts'
import { budget } from '../../src/rules/creation.ts'
import { partyLooks } from '../../src/journey/goods.ts'
import { journey, playAction as act, payout } from '../../src/journey/journey.ts'
import { decodeState, encodeState } from '../../src/journey/direct.ts'
import { repopulate } from '../../src/world/region.ts'
import { area, challenge } from '../../src/world/travel.ts'
import { visit } from '../play-route.ts'

const { seed, choice: card } = players[0]
const j = journey(seed, card)
const ids = area(j).sites.flatMap((s, i) => (s.type === 'enemy' ? [i] : []))
const baseline = fixture(0, 175, 'innate')
j.party = { ...j.party, ...party(fixture(0, 300, 'innate'), j.party.rng) }
j.looks = partyLooks(j.party, seed, j.looks)
const won = new Set()
for (let round = 0; round < 10 && won.size < 5; round++) {
  j.world = repopulate({ ...j.world, cleared: ids }, seed, baseline)
  for (const index of ids) {
    const tiers = Object.values(challenge(j, index).tiers)
    const group = j.world.groups[index]
    const kind = group?.length === 2 && group[0] !== group[1] ? 'mixed' : (group?.length ?? 1)
    if (won.has(kind)) continue
    const base = tiers.reduce(
      (sum, tier) => sum + { 100: 10, 125: 16, 150: 23, 175: 54 }[budget(tier).limit],
      0
    )
    const streak = won.size % 3
    const initial = { ...j, streak },
      due = Math.round(base * (1 + streak / 2))
    let state = decodeState(encodeState(visit(initial, index)))
    assert.equal(payout(state), due)
    const used = {}
    let fled = false
    while (state.battle.next.options.length && state.battle.picks.length < 200) {
      const b = state.battle
      if (!fled && canFlee(b.combat) && b.combat.state.field.some((u) => !u.allied && u.defeated)) {
        const other = act(state, { type: 'flee' })
        assert.equal(other.party.wealth, j.party.wealth)
        assert.equal(other.wins, 0)
        fled = true
      }
      state = act(state, { type: 'pick', index: b.next.options.indexOf(choice(b.combat, b.next, used)) })
    }
    if (state.battle.combat.stage !== 'won') continue
    assert.equal(payout(state), due)
    const end = decodeState(encodeState(act(state, { type: 'finish' })))
    assert.equal(end.wins, 1)
    assert.equal(end.streak, streak + 1)
    assert.equal(end.party.wealth, j.party.wealth + due)
    assert.equal(end.earnings, due)
    console.log(JSON.stringify({ index, tiers, streak, due, partialFlee: fled }))
    won.add(kind)
    if (won.size === 5) break
  }
}
assert.deepEqual(won, new Set([1, 2, 'mixed', 3, 4]))

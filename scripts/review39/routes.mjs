import assert from 'node:assert/strict'
import { advance, journey, encode, restore } from '../../src/journey/journey.ts'
import { parseSave } from '../../src/journey/saves.ts'
import { visit, use } from '../play-route.ts'
import { clearGuard } from '../belfry.ts'
import { pick } from '../policy.ts'
import { finds } from '../../src/journey/spoils.ts'
function risk(seed, version) {
  let j = visit(journey(seed, 0, undefined, undefined, version), 16)
  if (seed === 1) for (const i of [2, 5, 4, 3]) j = use(j, i)
  return clearGuard(j, (run) => {
    while (run.battle.combat.stage !== 'defeat') {
      const b = run.battle
      if (!b.next.options.length) return null
      assert(b.picks.length < 200)
      const options = b.next.options
      const cmd =
        seed === 1
          ? pick(b)
          : (options.find((q) => q.cmd.type === 'pass') ??
            options.find((q) => q.cmd.type === 'end') ??
            options[0])
      run = advance(run, { type: 'pick', index: options.indexOf(cmd) })
    }
    return run
  })
}
import { currentGenerator, dungeonGenerator } from '../../src/journey/journey.ts'
const output = []
for (const version of [dungeonGenerator, currentGenerator]) {
  let cases = 0
  for (let seed = 1; seed <= 64 && cases < 5; seed++) {
    const j = risk(seed, version)
    if (!j?.battle) continue
    const p = j.battle.combat.offer
    const play = (s, act) => {
      const outcome = act ? advance(s, act) : s
      const raw = encode(outcome)
      assert.equal(JSON.parse(raw).generator, version)
      const resumed = parseSave(raw)
      assert.deepEqual(resumed.party, outcome.party)
      assert.deepEqual(resumed.battle?.combat.offer, outcome.battle?.combat.offer)
      assert.deepEqual(resumed.battle?.combat.evidence, outcome.battle?.combat.evidence)
      return resumed
    }
    const pick0 = { type: 'pick', index: 0 }
    const back = play(play(play(j), pick0), pick0)
    assert.deepEqual(back.battle.combat.offer, p)
    if (version === dungeonGenerator) assert.equal(p.points, 55)
    else assert(back.battle.combat.evidence)
    const accepted = play(back, { type: 'pick', index: 1 })
    const home = play(accepted, { type: 'finish' })
    assert.equal(home.place, 'town')
    assert(!home.training && !home.dungeon && !home.earnings && !finds(home).length)
    assert.equal(home.party.wealth, 100)
    assert(home.party.field[0].defeated)
    assert.deepEqual(
      home.party.build.skills.find((q) => q.name === p.name),
      p
    )
    const act = (method) => ({ type: 'flaw', method, name: p.name })
    assert.throws(() => advance(home, act('remove')), /Insufficient Wealth/)
    if (p.magnitude > 5) {
      const reduced = play(home, act('reduce'))
      assert.equal(reduced.party.wealth, 50)
      assert.equal(reduced.party.build.skills.find((q) => q.name === p.name).magnitude, p.magnitude - 1)
    } else assert.throws(() => advance(home, act('reduce')))
    const rewarded = advance({ ...home, relief: 1 }, act('reward'))
    assert(!rewarded.relief && rewarded.party.wealth === 100)
    const cured = advance({ ...home, party: { ...home.party, wealth: p.points * 10 } }, act('remove'))
    assert.equal(cured.party.wealth, 0)
    for (const step of [cured, rewarded]) assert(!step.party.build.skills.some((q) => q.name === p.name))
    const rested = play(home, { type: 'townRest' })
    assert(!rested.party.field[0].defeated)
    assert.deepEqual(
      rested.party.build.skills.find((q) => q.name === p.name),
      p
    )
    output.push([version, seed, p.name, p.points, p.magnitude])
    cases++
  }
  assert.equal(cases, 5)
}
console.log(JSON.stringify(output, null, 2))

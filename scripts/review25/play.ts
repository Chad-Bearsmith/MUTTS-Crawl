// Exercise chained choices on a copy of each starting party. These are
// controlled opportunities, not a campaign drop-rate or difficulty sample.
import assert from 'node:assert/strict'
import { journey, singleTagGenerator, currentGenerator } from '../../src/journey/journey.ts'
import { inventory, bonus, otherBonus } from '../../src/journey/goods.ts'
import { startContract, play } from '../../src/encounters/run.ts'
import { draft } from '../../src/rules/starters.ts'
import { stepParty } from '../../src/rules/party.ts'
import { stream } from '../../src/rules/construction.ts'
import { canFlee, finished } from '../../src/rules/combat.ts'
import { pick } from '../policy.ts'

const r = stream(250619)
const tested = new Set<string>()
const counts = { rewards: 0, upgrades: 0, fights: 0, decisions: 0, skillUses: 0, limit: 0 }
for (let seed = 0; seed < 512 && tested.size < 64; seed++)
  for (const [i, card] of draft(seed).entries()) {
    if (tested.has(card.plan)) continue
    tested.add(card.plan)
    const choice = i as 0 | 1 | 2
    const j = journey(
      seed,
      choice,
      undefined,
      undefined,
      process.argv.includes('--single') ? singleTagGenerator : currentGenerator
    )
    let s = stepParty(j.party, { type: 'awardWealth', amount: 1000000 })
    const trace: string[] = []
    try {
      for (let x = 0; x < 6; x++) {
        const table = { relief: false, kind: 'Tag', seed: r.draw(2 ** 32), tier: 'Basic Foe' } as const
        const first = bonus(s, table)!
        const grant = x % 2 ? (otherBonus(s, table, first) ?? first) : first
        assert(grant.type === 'awardTag')
        trace.push(grant.skill.name + ' ' + grant.tag.id)
        s = stepParty(s, grant)
        counts.rewards++
      }
      const train = inventory(s)
        .slice(2)
        .map(({ ref }) => ref)
      s = stepParty(s, { type: 'training', train })
      for (const skill of train) {
        s = stepParty(s, { type: 'improve', skill })
        const m = s.pending!
        const add = m.choices.length ? r.draw(m.choices.length) : undefined
        if (add !== undefined) {
          trace.push(skill.name + ' ' + m.choices[add].id)
          counts.upgrades++
        }
        s = stepParty(s, {
          type: 'upgrade',
          add,
          remove: add === undefined ? undefined : (m.exchanges?.[add] ?? undefined),
        })
      }
      for (const group of [false, true]) {
        const setup = { seed: seed + 312, choice }
        let run = startContract(
          group
            ? { ...setup, kind: 'Patrol', tier: 'Basic Elite', group: ['Basic Foe', 'Basic Foe'] }
            : { ...setup, kind: 'Skirmish' },
          s,
          j.looks
        )
        counts.fights++
        while (!finished(run.combat)) {
          if (run.picks.length >= 180 && canFlee(run.combat)) {
            counts.limit++
            break
          }
          assert(run.picks.length < 220)
          const options = run.next.options
          const hit = options.filter(
            (o) =>
              o.skill?.labels.includes('Attack') &&
              o.cmd.type === 'use' &&
              !o.cmd.choice.delayUntil &&
              o.preview?.parts.length &&
              o.preview.parts.every((t) => t.id.startsWith('enemy'))
          )
          const best = hit.sort((a, b) => b.preview!.parts.length - a.preview!.parts.length)[0]
          const o = (run.next.title !== 'Reaction' && best) || pick(run)
          assert(o)
          if (o.cmd.type === 'use') counts.skillUses++
          run = play(run, options.indexOf(o))
          counts.decisions++
        }
      }
    } catch (e) {
      console.error({ seed, choice, trace })
      throw e
    }
  }
assert.equal(tested.size, 64)
console.log(counts)
assert.equal(counts.limit, 0)

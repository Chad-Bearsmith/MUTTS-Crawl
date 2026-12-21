// Mechanical stress test, never an earned Journey. Begin at the real 200
// checkpoint. Simulate future funding and legal Training with no extra Tags,
// gear, relief or victory drops. Keep results separate from earned trials.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { serialize } from 'node:v8'
import { pairs } from '../review19/play.mjs'
import { stepParty, trainingFee } from '../../src/rules/party.ts'
import { powerValue } from '../../src/encounters/scaling.ts'
import { town } from './study.mjs'
export function project(j, targets, write) {
  let p = structuredClone(j.party)
  assert(p.phase === 'play' && !p.pending)
  // Decline every additional Tag. Each roll still uses
  // the party generator and the purchases are recompiled by the engine.
  assert(p.live)
  const skills = p.build.skills.filter((s) => s.fn !== 'Flaw' && !s.labels.includes('No Improvement'))
  const attack = skills.find((s) => s.fn === 'Action' && s.labels.includes('Attack'))
  const guard = skills.find((s) => s.fn === 'Reaction' && s.labels.includes('Defend'))
  const names = [attack.name, guard?.name ?? skills.find((s) => s.fn === 'Passive').name, 'Health']
  assert.equal(new Set(names).size, 3)
  let cost = 0,
    n = 0
  for (const t of targets) {
    while (powerValue(p.build) < t) {
      assert(++n <= 240)
      const train = names
        .filter((name) => !p.marks.some((m) => !m.independent && m.name === name))
        .map((name) => ({ name }))
      const amount = train.reduce((s, r) => s + trainingFee(p, r), 0)
      cost += amount
      if (amount) p = stepParty(p, { type: 'awardWealth', amount })
      p = stepParty(p, { type: 'training', train })
      while (p.phase === 'improve') {
        const skill = p.marks[0].name === 'Health' && n % 2 === 0 ? { name: 'Stamina' } : p.marks[0]
        p = stepParty(p, { type: 'improve', skill })
        p = stepParty(p, { type: 'upgrade' })
      }
    }
    assert.equal(p.wealth, j.party.wealth)
    const info = {
      seed: j.seed,
      arm: 'probe',
      plan: j.info.plan,
      power: powerValue(p.build),
      thresholds: [t],
      cost,
      n,
      names,
    }
    write(t, { seed: j.seed, choice: j.choice, party: p, info })
  }
}
if (import.meta.main) {
  const [root] = process.argv.slice(2)
  const dir = join(root, 'town')
  mkdirSync(dir, { recursive: true })
  for (const seed of pairs) {
    const j = town(root, seed, 200)
    if (!j || existsSync(join(dir, seed + '-probe-300.checkpoint.gz'))) continue
    project(j, [225, 237.5, 250, 275, 287.5, 300], (t, x) => {
      writeFileSync(join(dir, seed + '-probe-' + t + '.checkpoint.gz'), gzipSync(serialize(x)))
      console.log(seed, t, x.info.power, x.info.n, x.info.cost)
    })
  }
}

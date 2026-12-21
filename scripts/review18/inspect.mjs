// Read first-entry checkpoints. The optional Reward is applied to a copy only.
import { join } from 'node:path'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { seeds, primary } from '../review15-earn.mjs'
import { load } from '../review13.mjs'
import { prize } from '../../src/journey/prizes.ts'
import { stepParty } from '../../src/rules/party.ts'
import { powerValue, powerBand } from '../../src/encounters/scaling.ts'
import { rollEffects } from '../../src/rules/conditions.ts'
import { universalTotal } from '../../src/rules/rounds.ts'
import { combat } from '../../src/rules/combat.ts'
import { expedition } from '../../src/encounters/generate.ts'
const [input, root] = process.argv.slice(2)
const mean = (list) => list.reduce((s, x) => s + x, 0) / list.length
function rates(b) {
  const universal = b.universal.reduce((sum, p) => sum + p.points, 0)
  const skills = b.skills
    .filter(
      (p) => p.fn !== 'Flaw' && p.purpose !== 'Flaw' && !p.bindings.some((t) => t.id === 'reward.uses')
    )
    .map((p) => p.points)
    .sort((a, b) => b - a)
  const all = [...skills, universal].sort((a, b) => b - a)
  const top5 = mean(all.slice(0, 5))
  assert.equal(top5, powerValue(b))
  return {
    top5,
    top3: mean(all.slice(0, 3)),
    all: mean(all),
    fixed: mean([universal, ...skills.slice(0, 4)]),
    threshold: all[4],
    universal,
  }
}
const output = []
const logs = []
for (const arm of ['take', 'universal'])
  for (const seed of seeds) {
    const path = join(arm === 'take' ? input : join(root, 'alt'), seed + '-' + arm)
    const read = (ext) => JSON.parse(gunzipSync(readFileSync(path + '.' + ext + '.gz')))
    if (!existsSync(path + '.data.gz')) continue
    const { rows } = read('data')
    const file = read('save')
    assert.equal(file.seed, seed)
    const end = rows.at(-1)
    let shared = 0
    const activity = []
    for (const row of rows) {
      const slice = file.history.slice(rows[row.attempt - 1]?.commands ?? 0, row.commands)
      const training = slice.filter((a) => a.type === 'training').flatMap((a) => a.train)
      shared += training.filter((t) => t.name === 'Health' || t.name === 'Stamina').length
      activity.push({
        seed,
        arm,
        attempt: row.attempt,
        plan: row.plan,
        power: row.power,
        band: row.band,
        clears: row.clears,
        stamina: row.stamina,
        guard: row.total,
        trained: training.map((r) => r.name),
        shared,
        staminaMarks: slice.filter((a) => a.type === 'improve' && a.skill.name === 'Stamina').length,
      })
    }
    logs.push(...activity)
    assert(end.attempt === 72 || end.band === 200)
    for (const band of [150, 175, 200]) {
      const first = rows.find((r) => r.band === band)
      if (!first) continue
      const j = load(path + '-' + band + '.bin.gz')
      const { build: b } = j.party
      assert.equal(powerBand(b), band)
      assert.equal(j.stats.attempt, first.attempt)
      const a = rates(b)
      const actor = combat(
        expedition({ seed: 123, kind: 'Boss', tier: 'Heroic Boss', choice: j.choice }, b),
        j.party.field
      ).state.field[0]
      const defense = primary(b),
        attack = b.skills.find((p) => p.fn === 'Action' && p.labels.includes('Attack'))
      const resting = (p, other) =>
        p
          ? Math.max(0, p.total + rollEffects(actor.conditions, [p.name, ...p.labels], other).delta)
          : null
      const reward = prize(j.party, 0x181000 + seed, 100, false)
      assert.equal(reward.type, 'awardSkill')
      const more = stepParty(j.party, reward).build
      assert.equal(more.skills.length, b.skills.length + 1)
      const add = rates(more)
      assert.equal(add.top5, a.top5)
      assert.equal(add.top3, a.top3)
      assert.equal(add.fixed, a.fixed)
      output.push({
        arm,
        seed,
        band,
        ...a,
        shared: activity[first.attempt].shared,
        init: universalTotal(actor, 'Stamina', true).total,
        staminaTotal: universalTotal(actor, 'Stamina').total,
        defense: resting(defense, false),
        offense: resting(attack, true),
        reward: reward.skill.name,
        afterAll: add.all,
        ready: !!defense && defense.labels.includes('Innate'),
      })
    }
  }
console.log(
  output.length,
  logs.length,
  output
    .filter((s) => s.arm === 'take' && s.band === 200)
    .map((s) => [s.seed, s.init, s.defense, s.shared])
)
writeFileSync(join(root, 'profiles.json'), JSON.stringify(output))
writeFileSync(join(root, 'history.json'), JSON.stringify(logs))

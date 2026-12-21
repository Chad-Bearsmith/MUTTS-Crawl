// Matched mechanical pacing check. Keep every opponent and die stream fixed
// across layouts. Do not treat scripted play as a player win-rate estimate.
import assert from 'node:assert/strict'
import { sources, environment } from './catalog.mjs'
import { generateBuild, plans } from '../../src/rules/starters.ts'
import { enemyPlans, generateEnemy } from '../../src/rules/enemy.ts'
import { stream } from '../../src/rules/construction.ts'
import { combat, stepCombat, finished } from '../../src/rules/combat.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { choice } from '../review12.mjs'
import { schedule } from '../review165/fresh.mjs'

const { ps, es } = schedule()
const variants = [
  ['clear', ''],
  ...Object.entries(sources).flatMap(([id, s]) => s.patterns.map((p) => [id, p])),
]
const results = {}
// Keep the normal policy. Only filter a player's own deployment choices
// on an optional second run. No information from Enemy builds is used.
const avoid = process.argv.includes('--avoid')
console.log(avoid ? 'Prefer a clear deployment for the player' : 'Standard deployment')

for (const [i, name] of plans.entries()) {
  const [origin, slot] = ps.get(name)
  const player = generateBuild(origin, slot)
  const enemy = enemyPlans[(i * 29 + 7) % enemyPlans.length]
  const build = generateEnemy(es.get(enemy), 'Basic Foe')
  const seed = stream(30000 + i).draw(2 ** 32)
  for (const [id, pattern] of variants) {
    const harmful = sources[id]?.effects.some((e) => e.kind === 'Bane')
    const key = (id + ' ' + pattern).trim()
    const r = (results[key] ??= { wins: 0, rounds: 0, longest: 0, over15: 0, stalled: 0 })
    let changed = false
    let c = combat({
      seed,
      player,
      enemies: [{ id: 'enemy0', build }],
      environments: environment(id, pattern),
    })
    const used = {}
    for (let step = 0; !finished(c) && step < 1500; step++) {
      const d = decision(c)
      let cmd = d.auto ?? choice(c, d, used).cmd
      if (!d.auto && cmd.type === 'deploy' && harmful && pattern.includes(String(cmd.zone))) {
        const options = d.options.filter(
          (o) => o.cmd.type === 'deploy' && !pattern.includes(String(o.cmd.zone))
        )
        if (avoid && options.length) {
          cmd = choice(c, { ...d, options }, used).cmd
          changed = true
        }
      }
      c = stepCombat(c, cmd)
    }
    if (!finished(c)) {
      console.error('Command limit', key, name, enemy, origin, slot, seed)
      r.stalled++
    }
    const rounds = c.state.time.round - 2
    if (avoid) r.changed = (r.changed ?? 0) + Number(changed)
    if (rounds > 15) console.log(key, name, enemy, seed, rounds)
    r.rounds += rounds
    r.longest = Math.max(r.longest, rounds)
    if (rounds > 15) r.over15++
    if (c.stage === 'won') r.wins++
  }
}
console.table(results)
assert(Object.values(results).every((r) => r.stalled === 0))

// Limited play probes. Use a common decision policy and matched seed in each pair.
import assert from 'node:assert/strict'
import { pool } from './pairs.mjs'
import { cases, proposed } from './recipes.mjs'
import { combat, finished, stepCombat } from '../../src/rules/combat.ts'
import { generateEnemy } from '../../src/rules/enemy.ts'
import { assembleStarter } from '../../src/rules/starters.ts'
import { lookup } from '../../src/rules/library.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { choice } from '../review12.mjs'
const { pc, en } = pool()
const revised = process.argv.includes('--gate') ? 'gate' : process.argv.includes('--revised')
function play(player, build, seed) {
  let c = combat({ seed, player, enemies: [{ id: 'enemy0', build }] })
  const used = {},
    f = build.skills.at(-1)
  let steps = 0,
    active = false,
    follow = false,
    high = 0,
    usedHeal = false
  while (!finished(c)) {
    assert(++steps < 3000)
    const d = decision(c),
      u = c.state.field.find((q) => q.id === 'enemy0')
    const cmd = d.auto ?? choice(c, d, used).cmd
    const condition = u.conditions.find((q) => q.origin === f.name)
    if (
      cmd.type === 'use' &&
      cmd.id === 'enemy0' &&
      build.skills.find((p) => p.name === cmd.name)?.labels.includes('Recover')
    )
      usedHeal = true
    if (!u.defeated && condition && !condition.inactive && condition.magnitude > 0) {
      active = true
      high = Math.max(high, condition.magnitude)
      if (cmd.type === 'use') {
        if (cmd.id === 'enemy0') {
          const skill = build.skills.find((p) => p.name === cmd.name)
          if (
            f.labels.includes('Hinder ' + skill.name) ||
            (f.labels.includes('Reduce Recover') && skill.labels.includes('Recover'))
          )
            follow = true
        } else if (f.labels.includes('Amplify Bane')) {
          const skill = c.state.field
            .find((q) => q.id === cmd.id)
            .catalog.find((i) => i.purchase.name === cmd.name)?.purchase
          if (
            cmd.choice.targets?.includes('enemy0') &&
            skill?.bindings.some((t) => lookup(t.id).category === 'Bane')
          )
            follow = true
        }
      }
    }
    c = stepCombat(c, cmd)
  }
  return { active, follow, usedHeal, high, won: c.stage === 'won', rounds: c.state.time.round }
}
for (const [k, role] of cases.entries()) {
  if (revised === 'gate' && role !== 'Leech') continue
  if (revised && !['Leech', 'Spindle', 'Kiln'].includes(role)) continue
  const rows = []
  for (const [i, list] of [...pc.values()].entries()) {
    const { seed, card } = list[k % 8],
      player = assembleStarter(card, seed),
      enemy = en.get(role)[i % 8]
    const key = 0x36a000 + 64 * k + i
    const a = play(player, generateEnemy(enemy), key)
    const b = play(player, proposed(enemy, revised), key)
    rows.push({ a, b })
  }
  const count = (f) => rows.filter(f).length
  console.log(
    JSON.stringify({
      role,
      heal: count((r) => r.b.usedHeal),
      n: rows.length,
      active: count((r) => r.b.active),
      next: count((r) => r.b.follow),
      max: Math.max(...rows.map((r) => r.b.high)),
      winsBefore: count((r) => r.a.won),
      winsAfter: count((r) => r.b.won),
      swung: count((r) => r.a.won !== r.b.won),
      rounds: count((r) => r.a.rounds !== r.b.rounds),
    })
  )
}

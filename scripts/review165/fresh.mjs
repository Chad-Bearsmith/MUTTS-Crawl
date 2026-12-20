// Compare all player / Basic Foe pairings. Standard foes are generated
// directly so a situational encounter cannot displace the plan under test.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { plans, draft, generateBuild } from '../../src/rules/starters.ts'
import { enemyPlans, enemyPlan, generateEnemy } from '../../src/rules/enemy.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { combat, stepCombat, finished } from '../../src/rules/combat.ts'
import { stream } from '../../src/rules/construction.ts'
import { choice } from '../review12.mjs'

// Only visible, legal choices. Favor a free movement or protective
// preparation once, prefer supporting a threatened ally over passing.
function player(c, d, used) {
  const opts = d.options.filter((o) => o.cmd.type === 'use')
  const has = (o, l) => o.skill.labels.includes(l)
  const ally = (id) => c.state.field.find((u) => u.id === id)?.allied
  if (d.title === 'Your Turn') {
    const prep = opts.find(
      (o) =>
        o.cmd.choice.free &&
        (has(o, 'Bolster') || has(o, 'Move')) &&
        !used[o.cmd.name] &&
        !has(o, 'Recover') &&
        o.cmd.choice.targets.every(ally)
    )
    if (prep) {
      used[prep.cmd.name] = used[prep.cmd.name + c.state.time.round] = true
      return prep
    }
  }
  const normal = choice(c, d, used)
  if (d.title === 'Reaction' || d.title === 'After Resolution') {
    const e = c.state.stack.at(-1)?.event
    if (normal.cmd.type === 'pass' && e) {
      const extra = opts.find(
        (o) =>
          o.cmd.choice.free &&
          ((has(o, 'Oppose') && !e.resolved && !ally(e.source) && e.initial > 0) ||
            (has(o, 'Bolster') && o.cmd.choice.targets.every(ally)) ||
            (has(o, 'Remove Boon') &&
              o.cmd.choice.remove &&
              o.cmd.choice.targets.every((t) => !ally(t))) ||
            (has(o, 'Support') && !e.resolved && ally(e.source) && o.cmd.id !== 'player'))
      )
      if (extra) return extra
    }
  }
  return normal
}
export function duel(p, e, seed, mist) {
  const spec = { seed, player: p, enemies: [{ id: 'enemy0', build: e }] }
  if (mist)
    spec.environments = {
      Mist: {
        zones: [3],
        interactable: false,
        effects: [{ kind: 'Bane', label: 'Blind', magnitude: 5 }],
      },
    }
  let c = combat(spec)
  const used = {},
    pc = new Set(),
    foe = new Set(),
    seen = new Set()
  const first = c.order[0].id
  let steps = 0,
    acted = 0,
    hurt = 0
  while (!finished(c)) {
    assert(++steps < 3000, 'long fight ' + seed)
    const d = decision(c)
    const cmd = d.auto ?? player(c, d, used).cmd
    if (d.title === 'Your Turn' && cmd.type !== 'end') acted = 1
    for (const o of d.options) if (o.cmd.type === 'use') seen.add(o.cmd.name)
    if (cmd.type === 'use') (cmd.id === 'enemy0' ? foe : pc).add(cmd.name)
    c = stepCombat(c, cmd)
    if (c.state.field.find((x) => x.id === 'enemy0').damage > 0) hurt = 1
  }
  return {
    first,
    acted,
    hurt,
    won: +(c.stage === 'won'),
    rounds: c.state.time.round - 2,
    pc: [...pc],
    foeUses: [...foe],
    seen: [...seen],
  }
}
export function schedule() {
  const ps = new Map(),
    es = new Map()
  for (let i = 0; ps.size < 64 || es.size < 64; i++) {
    assert(i < 5000)
    for (const [j, c] of draft(i).entries()) if (!ps.has(c.plan)) ps.set(c.plan, [i, j])
    const role = enemyPlan(i)
    if (!es.has(role)) es.set(role, i)
  }
  return { ps, es }
}
if (import.meta.main) {
  const [out, start = '0', stride = '1'] = process.argv.slice(2)
  mkdirSync(out, { recursive: true })
  const { ps, es } = schedule()
  for (const [i, plan] of plans.entries()) {
    if (i % +stride !== +start) continue
    const dest = join(out, 'p' + i + '.json')
    if (existsSync(dest)) continue
    const [seed, slot] = ps.get(plan)
    const b = generateBuild(seed, slot)
    const rows = []
    for (const [j, foe] of enemyPlans.entries()) {
      const enemy = es.get(foe),
        key = stream(0x165000 + i * 64 + j).draw(2 ** 32)
      const mist = (i + j) % 2
      try {
        rows.push({
          plan,
          seed,
          slot,
          foe,
          enemy,
          key,
          mist,
          ...duel(b, generateEnemy(enemy), key, mist),
        })
      } catch (err) {
        console.error({ plan, foe, seed, slot, enemy, key, mist })
        throw err
      }
    }
    writeFileSync(dest, JSON.stringify(rows))
    console.log(i, plan, rows.filter((r) => r.won).length)
  }
}

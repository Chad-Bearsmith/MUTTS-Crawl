// Compare the actual build with choosing Pass whenever its owner would use a
// Defend Reaction. Both branches use legal commands from the same decision.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { seeds } from '../review15-earn.mjs'
import { load } from '../review13.mjs'
import { informedChoice } from '../reviewPolicy.mjs'
import { duel } from '../review12.mjs'
import { combat, stepCombat, finished } from '../../src/rules/combat.ts'
import { relieve } from '../../src/rules/party.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { expedition } from '../../src/encounters/generate.ts'
import { powerValue } from '../../src/encounters/scaling.ts'
const [input, root, start = '0', stride = '1'] = process.argv.slice(2)
const dir = join(root, 'checks')
mkdirSync(dir, { recursive: true })
function play(c, used, pass, steps = 0, turn = 0, acted = 0) {
  let branch,
    free = 0,
    paid = 0,
    early = 0
  while (!finished(c)) {
    assert(++steps < 3000)
    const d = decision(c)
    let cmd = d.auto
    if (!cmd) {
      const selection = informedChoice(c, d, used, c.seed)
      cmd = selection.cmd
      if (
        cmd.type === 'use' &&
        cmd.id === 'player' &&
        selection.skill?.fn === 'Reaction' &&
        selection.skill.labels.includes('Defend')
      ) {
        if (pass) {
          cmd = d.options.find((o) => o.cmd.type === 'pass').cmd
        } else {
          branch ??= play(c, { ...used }, true, steps - 1, turn, acted)
          if (cmd.choice.free) free++
          else paid++
          if (!turn) early++
        }
      }
      if (cmd.type === 'activate') used.activation = true
      if (cmd.type === 'use') used[cmd.name] = used[cmd.name + c.state.time.round] = true
      if (d.title === 'Your Turn') {
        turn ||= c.state.time.round
        if (cmd.type !== 'end') acted = 1
      }
    }
    c = stepCombat(c, cmd)
  }
  const won = +(c.stage === 'won')
  return {
    turn,
    acted,
    free,
    paid,
    early,
    won,
    round: c.state.time.round,
    skipWin: branch?.won ?? won,
    skipTurn: branch?.turn ?? turn,
    skipAct: branch?.acted ?? acted,
  }
}
for (const [i, seed] of seeds.entries()) {
  if (i % +stride !== +start) continue
  const src = join(root, 'duels', 'take-' + seed + '-200.json'),
    dest = join(dir, seed + '.json')
  if (!existsSync(src) || existsSync(dest)) continue
  const j = load(join(input, seed + '-take-200.bin.gz'))
  const { stats, rows } = JSON.parse(readFileSync(src, 'utf8'))
  let clean = j.party
  for (const p of j.party.build.skills.filter((p) => p.fn === 'Flaw')) clean = relieve(clean, p.name)
  assert.equal(powerValue(clean.build), stats.top5)
  assert(!clean.build.skills.some((p) => p.fn === 'Flaw'))
  const checks = []
  for (const r of rows.filter((x) => x.condition === 'earned' && x.ceiling === 200)) {
    const spec = expedition(
      { seed: r.draw, choice: j.choice, kind: 'Boss', tier: r.tier },
      j.party.build
    )
    const trial = play(combat(spec, j.party.field), {}, false)
    for (const key of ['turn', 'won', 'round']) assert.equal(r[key], trial[key])
    const replay =
      rows.find((x) => x.condition === 'relieved' && x.index === r.index) ??
      duel(j, r.draw, r.tier, clean)
    assert.equal(replay.plan, r.plan)
    checks.push({
      seed,
      starter: stats.plan,
      draw: r.draw,
      enemy: r.plan,
      pcFirst: r.pcFirst,
      ...trial,
      reliefWin: replay.won,
      reliefFirst: replay.pcFirst,
      reliefTurn: replay.turn,
    })
  }
  assert.equal(checks.length, 64)
  writeFileSync(dest, JSON.stringify(checks))
  console.log(
    seed,
    checks.filter((x) => x.paid + x.free).length,
    checks.filter((x) => x.won).length,
    checks.filter((x) => x.skipWin).length,
    checks.filter((x) => x.reliefWin).length
  )
}

// Reconstruct the Review 58 matchup without editing the live encounter builder.
import { previewUse } from '../../src/rules/combat.ts'
import { fixture, players } from '../review27/fixtures.mjs'
import { bands, places, equip, matchup, play } from '../review58/pacing.mjs'
import { stream } from '../../src/rules/construction.ts'
import { enemyPlan } from '../../src/rules/enemy.ts'

export function standard(id) {
  const final = id >= 2496
  const k = final ? 64 + (id % 64) : id % 192
  const bp = bands[final ? Math.floor((id - 2496) / 64) : Math.floor(id / 192)]
  const base = fixture(k % 64, bp)
  const b = equip(base, bp, false)
  const r = stream(((Math.imul(k + 1, 0x9e3779b9) >>> 0) ^ 0x24dc7081) >>> 0)
  const m = matchup(base, r.draw(2 ** 32), final ? 'final' : 'ordinary', r.pick(places), b)
  return { ...m, id, bp, player: players[k % 64].plan }
}
export function fight(m, limit = 120) {
  const { id, bp, player, spec } = m
  const lead = enemyPlan(stream(spec.seed).draw(2 ** 32))
  let turn = 0,
    guards = 0,
    success = 0,
    forced = 0,
    stack = 0,
    enemyActions = 0
  let attacks = 0,
    unguarded = 0,
    skipped = 0,
    denied = 0,
    resisted = 0,
    after = 0,
    prevented = 0
  const observe = (c, cmd, next, result) => {
    const s = c.state
    if (c.stage === 'turn' && s.time.active === 'enemy0') turn ||= s.time.round
    if (cmd.type === 'use' && cmd.id === 'enemy0') enemyActions++
    stack = Math.max(stack, s.stack.length)
    const f = s.stack.at(-1)
    if (cmd.type !== 'pass' || !f || f.event.resolved || !Array.isArray(result?.results)) return
    // Check the last decision before a harmful hit resolves. Re-submit the
    // legal self-guard instead of inferring availability from the sheet.
    const u = s.field.find((u) => u.id === 'enemy0')
    if (
      f.event.source === 'player' &&
      f.event.tags.includes('Attack') &&
      f.event.initial > 0 &&
      f.event.targets.includes(u.id) &&
      !u.removed &&
      !u.defeated
    ) {
      attacks++
      const gs = u.catalog.map((t) => t.purchase).filter((p) => p.labels.includes('Defend'))
      const guarded = gs.some((p) => f.used.includes(JSON.stringify([u.id, p.name])))
      if (!guarded) {
        unguarded++
        for (const p of gs) {
          if (p.labels.includes('Automatic')) continue
          for (const free of [true, false]) {
            try {
              previewUse(c, { type: 'use', id: u.id, name: p.name, choice: { free, targets: [u.id] } })
            } catch {
              continue
            }
            // rank intentionally skips recursion on the current chain.
            if (s.stack.some((v) => v.skill === JSON.stringify([u.id, p.name]))) denied++
            else skipped++
            break
          }
        }
      } else {
        if (f.adjustments.get(u.id)?.opposition.some((x) => x > 0)) resisted++
        const parts = result.results.find((x) => x.id === u.id)
        if (parts?.results.every((x) => !x.success)) prevented++
      }
    }
    if (f.event.source !== 'enemy0' || !f.event.tags.includes('Defend')) return
    if (s.stack.at(-2)?.event.resolved) after++
    guards++
    if (f.event.tags.includes('Automatic')) forced++
    if (
      Object.values(next.state.stack.at(-1)?.event.resolved ?? {})
        .flat()
        .some((x) => x.kind === 'Defend' && x.success)
    )
      success++
  }
  const v = play(m, undefined, observe, limit)
  return {
    id,
    bp,
    player,
    lead,
    turn,
    guards,
    success,
    forced,
    stack,
    enemyActions,
    attacks,
    unguarded,
    skipped,
    denied,
    resisted,
    after,
    prevented,
    ...v,
  }
}
if (import.meta.main)
  for (const id of process.argv.slice(2)) {
    const m = standard(+id)
    console.log(fight(m))
  }

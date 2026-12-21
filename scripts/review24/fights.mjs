import assert from 'node:assert/strict'
import { informedChoice } from '../reviewPolicy.mjs'
import { canFlee } from '../../src/rules/combat.ts'
import { play } from '../../src/encounters/run.ts'
import { advance } from '../../src/journey/journey.ts'
import { approach, use } from '../play-route.ts'
import { here } from '../../src/dungeon/explore.ts'
import { camp } from '../review11-play.mjs'

// Preserve the old policy's first target and damage type. Expose the actual
// locked recipients to it even when the command names a Zone instead of IDs.
function select(c, d, used, stats, skill, tool) {
  const field = c.state.field
  const member = (id) => field.find((u) => u.id === id)
  const options = [],
    original = new Map()
  let risky = false,
    safe = false
  for (const o of d.options) {
    let proxy = o
    if (o.cmd.type === 'use' && o.cmd.name === skill) {
      const recipients = o.preview.parts.map((part) => member(part.id))
      if (!recipients.some((u) => !u.allied && !u.defeated)) continue
      if (recipients.some((u) => u.allied)) {
        if (recipients.some((u) => u.allied && u.id !== o.cmd.id)) risky = true
        continue
      }
      safe = true
      const targets = recipients.filter((u) => !u.defeated).map((u) => u.id)
      proxy = { ...o, cmd: { ...o.cmd, choice: { ...o.cmd.choice, targets } } }
    }
    original.set(proxy, o)
    options.push(proxy)
  }
  stats.unsafe += +risky
  stats.blocked += +(risky && !safe)
  // The optional tool never forces a shot at a lone enemy. Spend a Charge
  // only on a safe cluster, keeping defensive and setup decisions unchanged.
  const baseline = tool ? options.filter((o) => o.cmd.name !== skill) : options
  let first = informedChoice(c, { ...d, options: baseline }, used, c.seed)
  if (
    tool &&
    first.cmd.type === 'use' &&
    first.skill.labels.includes('Attack') &&
    first.skill.fn === 'Action'
  ) {
    const target = first.cmd.choice.targets[0]
    const replacement = options.find(
      (o) =>
        o.cmd.type === 'use' &&
        o.cmd.name === skill &&
        o.cmd.choice.targets.length > 1 &&
        o.cmd.choice.targets.includes(target)
    )
    if (replacement) first = replacement
  }
  if (!tool && first.cmd.type === 'end' && risky && !safe) {
    // An Independent standing in the only line of fire can step out for 1 AP.
    const away = options.find(
      ({ cmd: a }) =>
        a.type === 'move' &&
        member(a.id).owner === 'player' &&
        field.some((u) => !u.allied && !u.defeated && u.zone === member(a.id).zone) &&
        !field.some((u) => !u.allied && !u.defeated && u.zone === a.zone)
    )
    if (away) {
      stats.reposition++
      return original.get(away)
    }
  }
  if (first.cmd.type !== 'use' || first.cmd.name !== skill) return original.get(first)
  const primary = first.cmd.choice.targets[0]
  const match = options.filter(
    (o) =>
      o.cmd.type === 'use' &&
      o.cmd.id === first.cmd.id &&
      o.cmd.name === skill &&
      o.cmd.choice.damage === first.cmd.choice.damage &&
      o.cmd.choice.targets.includes(primary)
  )
  const pick = original.get(
    match.sort((a, b) => b.cmd.choice.targets.length - a.cmd.choice.targets.length)[0]
  )
  const recipients = pick.preview.parts.map((p) => member(p.id))
  assert(recipients.every((u) => !u.allied))
  const n = recipients.filter((u) => !u.defeated).length
  stats.multi += +(n > 1)
  stats.max = Math.max(n, stats.max)
  stats.uses++
  stats.ap += pick.preview.ap
  stats.rolledTotal += pick.preview.total
  return pick
}
export function fight(run, skill, tool = false) {
  const used = {},
    stats = {
      uses: 0,
      reposition: 0,
      ap: 0,
      rolledTotal: 0,
      multi: 0,
      max: 0,
      unsafe: 0,
      blocked: 0,
      damage: 0,
      ally: 0,
    }
  while (run.next.options.length) {
    if (run.picks.length >= 700 && canFlee(run.combat)) {
      stats.stalled = true
      break
    }
    assert(run.picks.length < 720)
    const c = run.combat
    const o = select(c, run.next, used, stats, skill, tool)
    const a = o.cmd
    if (a.type === 'activate') used.activation = true
    if (a.type === 'use') used[a.name] = used[a.name + c.state.time.round] = true
    run = play(run, run.next.options.indexOf(o))
  }
  const f = run.combat.state.field
  const title = f[0].catalog.find((i) => i.purchase.name === skill)?.purchase.displayName ?? skill
  for (const entry of run.log)
    if (f.find((u) => u.id === entry.source)?.allied && entry.title === title) {
      for (const x of entry.changes)
        if (x.kind === 'Damage' && x.after > x.before) {
          // Count only actual increases to Damage Value up to the Defeat Threshold.
          const dealt = Math.min(x.threshold, x.after) - Math.min(x.threshold, x.before)
          if (f.find((u) => u.id === x.id).allied) {
            // Draining is paid by the user on declaration. Keep that cost separate from ally hits.
            if (!entry.targets.includes(x.id)) {
              const purchase = f
                .find((u) => u.id === entry.source)
                .catalog.find((i) => i.purchase.name === skill).purchase
              const drain = purchase.bindings.find((t) => t.id === 'restriction.draining-n')
              assert.equal(x.id, entry.source)
              assert(drain && dealt <= drain.n)
            } else stats.ally += dealt
          } else stats.damage += dealt
        }
    }
  stats.rounds = run.combat.state.time.round
  stats.won = run.combat.stage === 'won'
  stats.received = f[0].damage
  return { run, stats }
}
export function follow(j, index, skill, tool = false) {
  j = advance(j, { type: 'engage', index })
  const group = fight(j.battle, skill, tool)
  const path = { group: group.stats, roster: Object.values(j.battle.tiers) }
  if (!group.stats.won || !j.dungeon) return path
  j = advance({ ...j, battle: group.run }, { type: 'finish' })
  // Remove interim reward variance, use the same normal camp policy as Review 23.
  if (j.offer) j = advance(j, { type: 'reward', accept: false })
  j = camp(j)
  while (j.dungeon && !j.dungeon.complete) {
    const guardian = here(j.dungeon).spawns.findIndex((e) => e.guardian)
    if (guardian >= 0) {
      j = advance(approach(j, guardian, true), { type: 'engage', index: guardian })
      path.guardian = { ...fight(j.battle, skill, tool).stats, tier: j.battle.tiers.enemy0 }
      return path
    }
    j = use(j, 1)
    if (j.dungeon && !j.dungeon.complete) j = use(use(j, 2), 3)
  }
  return path
}

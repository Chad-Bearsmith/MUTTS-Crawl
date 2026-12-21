// Materialize a single turn and the following enemy turns. The web preview
// receives public snapshots and links only. No Journey imports or commands.
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { scenes, setup } from './scenes.mjs'
import { play } from '../../src/encounters/run.ts'
import { active, nameOf } from '../../src/rules/conditions.ts'
import { forecast } from '../../src/encounters/journal.ts'
import { settlement } from '../review20/policy.mjs'
const dest = resolve(process.argv[2] ?? '../scratch/review21')
mkdirSync(dest, { recursive: true })
let totals = {
  nodes: 0,
  decisions: 0,
  results: 0,
  reactions: 0,
  wins: 0,
  losses: 0,
  critical: 0,
  duplicates: 0,
  replayed: 0,
}
const capture = (s) => {
  const r = setup(s),
    units = r.combat.state.field
  const skills = units[0].catalog
    .map((p) => p.purchase)
    .filter((p) => ['Action', 'Reaction'].includes(p.fn))
  const nodes = [],
    events = [],
    frames = [],
    eventIds = new Map(),
    frameIds = new Map()
  function intern(x, arr, ids) {
    const key = JSON.stringify(x)
    if (!ids.has(key)) ids.set(key, arr.push(x) - 1)
    return ids.get(key)
  }
  function snapshot(c, log) {
    const { time, field } = c.state
    const row = field.map((u) => ({
      id: u.id,
      allied: u.allied,
      ap: u.ap,
      zone: u.zone,
      removed: !!u.removed,
      defeated: u.defeated,
      damage: u.damage,
      threshold: u.threshold,
      effects: active(u.conditions).map((t) => [t.kind, nameOf(t), t.magnitude]),
    }))
    return intern(
      {
        time: { round: time.round, active: time.active },
        field: row,
        log: log.map((e) => intern(e, events, eventIds)),
      },
      frames,
      frameIds
    )
  }
  const payout = settlement('won', { seed: s.seed, streak: 0, wins: 0 }, Object.values(r.tiers))
  function visit(run, ended = false, depth = 0) {
    assert(depth < 20)
    const c = run.combat,
      d = run.next
    const stop = (ended && d.title === 'Your Turn') || ['won', 'defeat'].includes(c.stage)
    const key = nodes.length
    const n = {
      frame: snapshot(c, run.log),
      screen: stop
        ? c.stage === 'won'
          ? 'Victory'
          : c.stage === 'defeat'
            ? 'Defeat'
            : 'Turn Results'
        : d.title,
      options: [],
    }
    nodes.push(n)
    if (stop) {
      if (c.stage === 'won') totals.wins++
      if (c.stage === 'defeat') totals.losses++
      return key
    }
    if (d.title === 'Reaction') {
      const event = c.state.stack.at(-1).event
      n.source = event.source
      n.action = run.log.findLast((e) => e.pending && e.source === event.source).title
      n.forecast = forecast(c)
      totals.reactions++
    }
    if (c.critical) {
      n.roll = c.critical.roll.used
      n.action = c.critical.use.name
      totals.critical++
    }
    const unique = new Set()
    for (const [i, o] of d.options.entries()) {
      const cmd = o.cmd,
        p = o.preview
      const ids = p?.parts.map((x) => x.id) ?? []
      assert.equal(new Set(ids).size, ids.length)
      assert(!o.removals)
      // Identical Explosive declarations outside the caster's Zone differ
      // only in the inapplicable includeSelf flag.
      const identity = JSON.stringify([cmd.type, cmd.name, cmd.effect, cmd.zone, cmd.choice?.zones, ids])
      if (unique.has(identity)) {
        assert(cmd.choice.includeSelf)
        totals.duplicates++
        continue
      }
      unique.add(identity)
      const beats = []
      const after = play(run, i, beats)
      if (depth === 0 || key % 113 === 0) {
        const again = []
        const repeat = play(run, i, again)
        assert.deepEqual(repeat.combat, after.combat)
        assert.deepEqual(repeat.log, after.log)
        totals.replayed++
      }
      const results = beats
        .filter((b) => b.confirm)
        .map((b) => {
          totals.results++
          const event = intern(b.entry, events, eventIds)
          const frame = snapshot(b.combat, b.log)
          assert(frames[frame].log.includes(event))
          return { event, frame }
        })
      const next = visit(after, ended || cmd.type === 'end', depth + 1)
      n.options.push({
        type: cmd.type,
        name: cmd.name,
        label: o.label,
        ids,
        zone: cmd.zone ?? cmd.choice?.zones?.[0],
        total: p?.total,
        ap: p?.ap,
        results,
        next,
      })
      totals.decisions++
    }
    assert(n.options.length)
    return key
  }
  visit(r)
  totals.nodes += nodes.length
  console.log(s.title, nodes.length, frames.length, events.length, [
    ...new Set(nodes.map((n) => n.screen)),
  ])
  return {
    title: s.title,
    theme: s.theme,
    cast: r.cast,
    tiers: r.tiers,
    skills,
    order: r.combat.order.map((o) => o.id),
    nodes,
    frames,
    events,
    payout: { wealth: payout.wealth, bonus: payout.table.kind, tier: payout.table.tier },
  }
}
const data = scenes.map(capture)
writeFileSync(resolve(dest, 'records.json'), JSON.stringify(data))
writeFileSync(resolve(dest, 'counts.json'), JSON.stringify(totals, null, 2))
console.log(totals)

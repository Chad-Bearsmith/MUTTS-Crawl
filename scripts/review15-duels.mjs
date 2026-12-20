// Player choices only. Split the identical prefix at the first changed command.
// No Enemy purchase, AP, Initiative roll, prior loss or battlefield is edited.
import assert from 'node:assert/strict'
import { existsSync, writeFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { combat, stepCombat, finished } from '../src/rules/combat.ts'
import { expedition, specialist } from '../src/encounters/generate.ts'
import { encounterKind, powerBand } from '../src/encounters/scaling.ts'
import { decision } from '../src/encounters/decisions.ts'
import { stream } from '../src/rules/construction.ts'
import { enemyPlan } from '../src/rules/enemy.ts'
import { schedule } from './review12.mjs'
import { load } from './review13.mjs'
import { pilot, seeds } from './review15-earn.mjs'
import { informedChoice } from './reviewPolicy.mjs'

const tiers = { 150: 'Basic Boss', 175: 'Heroic Elite', 200: 'Heroic Boss' }
const names = { Kiln: 'Shut the Vent', Molting: 'Shed Skin' }
const controls = { Breakwater: 'Catch the Wave', Marksman: 'Drop Low' }
const role = (draw) => enemyPlan(stream(draw).draw(2 ** 32))
export function fresh(seed, route) {
  const root = (Math.imul(seed, 0x9e3779b1) ^ 0x150005) >>> 0
  const ids = schedule(4, root)
  return ids
    .filter((d) => names[role(d)])
    .concat(
      route === 'take'
        ? Object.keys(controls).flatMap((p) => ids.filter((d) => role(d) === p).slice(0, 2))
        : []
    )
}
export function draws(count, root) {
  if (root === 0x150001 || root === 0x150002) return schedule(count, root).filter((d) => names[role(d)])
  // Preselect ordinary slots before considering the party, including at Basic Boss.
  const slots = schedule(64, root).filter(
    (d) => stream((stream(d).draw(2 ** 32) ^ 0x7122b33c) >>> 0).draw(4) === 0
  )
  return Object.keys(names).flatMap((p) => slots.filter((d) => role(d) === p).slice(0, count))
}
const foe = (c) => c.state.field.find((u) => u.id === 'enemy0')
const owner = (c) => c.state.field[0]
const buckler = 'Tideglass Buckler'
export function layered(j) {
  const defs = j.party.build.skills.filter(
    (p) => p.labels.includes('Defend') && p.labels.includes('Innate')
  )
  return defs.length >= 2 && defs.some((p) => p.name === buckler)
}
function pick(c, d, normal, mode, used) {
  if (mode === 'skip' && normal.cmd.type === 'use' && normal.cmd.name === buckler) {
    const options = d.options.filter((o) => o.cmd.type !== 'use' || o.cmd.name !== buckler)
    assert(options.some((o) => o.cmd.type === 'pass'))
    return informedChoice(c, { ...d, options }, used, c.seed)
  }
  const enemy = foe(c)
  const gap = (z) => Math.abs(z - enemy.zone)
  if (mode.includes('far') && normal.cmd.type === 'deploy' && c.order[0].id === 'enemy0') {
    const max = Math.max(...d.options.map((o) => gap(o.cmd.zone)))
    if (gap(normal.cmd.zone) === max) return normal
    const shape = (cmd) =>
      JSON.stringify([
        cmd.activated,
        Object.entries(cmd.independents ?? {}).map(([k, z]) => [k, z === cmd.zone ? 'here' : z]),
      ])
    return d.options.find((o) => gap(o.cmd.zone) === max && shape(o.cmd) === shape(normal.cmd)) ?? normal
  }
  if (mode.includes('kite') && normal.cmd.type === 'pass' && normal.cmd.choices) {
    const dest = (o) => o.cmd.choices?.destinations?.player
    if (dest(normal) != null)
      return d.options
        .filter((o) => o.cmd.type === 'pass' && dest(o) != null)
        .reduce((a, b) => (gap(dest(a)) >= gap(dest(b)) ? a : b), normal)
  }
  if (mode.includes('press') && d.title === 'Your Turn') {
    const attacks = d.options.filter(
      (o) =>
        o.cmd.type === 'use' &&
        o.skill.labels.includes('Attack') &&
        o.cmd.choice.targets.includes(enemy.id)
    )
    const best = attacks.sort((a, b) => b.skill.total - a.skill.total)[0]
    if (best && (!attacks.includes(normal) || normal.skill.total < best.skill.total)) return best
  }
  return normal
}
export function compare(j, draw, modes) {
  const { seed, stats, party, choice } = j
  const band = powerBand(party.build),
    tier = tiers[band],
    plan = role(draw)
  assert(tier && (plan in names || plan in controls))
  assert.equal(party.field[0].damage, 0)
  const spec = expedition(
    { seed: draw, choice, kind: encounterKind(tier), tier },
    party.build,
    specialist(draw, tier, party.build)
  )
  const build = spec.enemies[0].build
  assert(
    build.skills.some((p) => p.name === (names[plan] ?? controls[plan])),
    'Specialist ' + draw
  )
  const initial = combat(spec, party.field)
  assert.equal(initial.surprise.length, 0)
  const first = initial.order[0].id
  const r = {
    seed,
    band,
    draw,
    plan,
    first,
    ap: 0,
    gap: 0,
    early: 0,
    free: 0,
    paid: 0,
    acted: 0,
    hit: 0,
    dead1: 0,
    pressure: 0,
    guards: 0,
    opening: 0,
    firstHit: -1,
    through: 0,
    overHalf: 0,
    actions: 0,
    changed: 0,
    total: stats.total,
  }
  const results = []
  function run(c, row, used, arms, steps) {
    while (!finished(c)) {
      assert(++steps <= 3000, 'Long combat ' + JSON.stringify(row))
      const d = decision(c),
        s = c.state,
        t = s.time,
        active = t.active
      let a = d.auto
      if (!a) {
        const normal = informedChoice(c, d, used, c.seed)
        const decisions = new Map()
        for (const arm of arms) {
          const o = pick(c, d, normal, arm, used)
          assert(d.options.includes(o))
          if (!decisions.has(o)) decisions.set(o, [])
          decisions.get(o).push(arm)
        }
        if (decisions.size > 1) {
          for (const group of decisions.values()) run(c, { ...row }, { ...used }, group, steps - 1)
          return
        }
        const selected = decisions.keys().next().value
        if (selected !== normal) row.changed++
        a = selected.cmd
        if (a.type === 'activate') used.activation = true
        if (a.type === 'use') used[a.name] = used[a.name + t.round] = true
        if (d.title === 'Your Turn' && a.type !== 'end') {
          row.actions++
          if (t.round === 3) row.acted = 1
        }
      }
      const next = stepCombat(c, a)
      if (c.stage === 'deploy' && active === c.order[1].id)
        row.gap = Math.abs(owner(next).zone - foe(next).zone)
      const opening = c.stage === 'turn' && t.round === 3 && active === first
      const e = s.stack.at(-1)?.event
      const bossLead = opening && first === 'enemy0'
      if (
        opening &&
        a.type === 'pass' &&
        !e?.resolved &&
        e?.tags.includes('Stamina') &&
        e.kind === 'Other'
      )
        row.ap = next.state.field.find((u) => u.id === first).ap
      if (a.type === 'use') {
        const u = s.field.find((v) => v.id === a.id),
          p = u.catalog.find((i) => i.purchase.name === a.name).purchase
        if (p.labels.includes('Defend')) {
          if (!u.allied) row.guards++
          if (u.allied && bossLead && e?.tags.includes('Attack') && !e.resolved) {
            if (a.choice.free) row.free++
            else row.paid++
          }
        }
        if (p.labels.includes('Attack')) {
          if (bossLead && !u.allied) row.early++
          if (u.allied && opening && first === 'player') row.opening++
        }
      }
      if (a.type === 'pass' && e?.tags.includes('Attack') && !e.resolved) {
        if (bossLead && e.source === 'enemy0' && e.targets.includes('player')) {
          row.hit++
          if (row.hit === 1 && owner(next).defeated) row.dead1 = 1
          row.pressure += Math.max(0, owner(next).damage - owner(c).damage)
        }
        if (e.source !== 'enemy0' && e.targets.includes('enemy0')) {
          const damage = foe(next).damage - foe(c).damage
          if (row.firstHit < 0) row.firstHit = damage
          if (damage > 0) row.through++
          if (foe(next).damage * 2 >= foe(next).threshold) row.overHalf = 1
        }
      }
      c = next
    }
    for (const mode of arms)
      results.push({ ...row, mode, won: +(c.stage === 'won'), round: c.state.time.round - 2 })
  }
  run(initial, r, {}, modes, 0)
  assert.equal(new Set(results.map((r) => r.mode)).size, modes.length)
  return results
}
if (import.meta.main) {
  const [root, sample, start = '0', stride = '1'] = process.argv.slice(2)
  const config = {
    pilot: [3, 0x150001, ['base', 'far', 'kite', 'press', 'far-kite-press']],
    test: [5, 0x150002, ['base']],
    earlier: [3, 0x150003, ['base']],
    layer: [8, 0x150006, ['base', 'skip']],
    fork: [3, 0x150004, ['base']],
  }
  const [n, rng, modes] = config[sample] ?? [0, 0, ['base']]
  assert(n || sample === 'fresh')
  const all = Object.values(config)
    .flatMap(([n, r]) => draws(n, r))
    .concat(seeds.flatMap((seed) => fresh(seed, 'take')))
  assert.equal(new Set(all).size, all.length)
  const entries = readdirSync(root)
    .filter((x) => x.endsWith('.bin.gz'))
    .sort()
  for (const file of entries) {
    const [seed, route, bp] = file.split('.')[0].split('-')
    if (+seed % +stride !== +start) continue
    if ((route === 'fork') !== (sample === 'fork')) continue
    if (sample === 'earlier' && (+bp === 200 || route !== 'take')) continue
    if (sample !== 'earlier' && sample !== 'fork' && +bp !== 200) continue
    if (sample === 'pilot' && (!pilot.includes(+seed) || route !== 'take')) continue
    if (sample === 'layer' && (route !== 'take' || !layered(load(join(root, file))))) continue
    if (sample === 'fresh' && route === 'keep') continue
    const deck = sample === 'fresh' ? fresh(+seed, route) : draws(n, rng)
    const dest = join(root, sample + '-' + file.replace('.bin.gz', '.results.gz'))
    if (existsSync(dest)) continue
    const src = load(join(root, file)),
      t = performance.now()
    const runs = route === 'fork' ? src : [src]
    const rows = runs.flatMap((j, index) =>
      deck.flatMap((draw) =>
        compare(j, draw, modes).map((x) => ({
          ...x,
          route: route === 'fork' ? ['free', 'innate'][index] : route,
        }))
      )
    )
    assert.equal(rows.length, deck.length * modes.length * runs.length)
    writeFileSync(dest, gzipSync(JSON.stringify(rows)))
    console.log(sample, seed, route, bp, rows.length, Math.round(performance.now() - t))
  }
}

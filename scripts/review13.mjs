// Offline observations of the normal opening in Crawl 0.8.7. Only the engine
// rolls dice, selects Enemy commands, pays costs and resolves effects.
import assert from 'node:assert/strict'
import { deserialize } from 'node:v8'
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'
import { join } from 'node:path'
import { combat, finished, reportStep, previewUse, deploymentZones } from '../src/rules/combat.ts'
import { expedition, specialist } from '../src/encounters/generate.ts'
import { decision } from '../src/encounters/decisions.ts'
import { encounterKind } from '../src/encounters/scaling.ts'
import { stream } from '../src/rules/construction.ts'
import { enemyPlan } from '../src/rules/enemy.ts'
import { schedule, choice } from './review12.mjs'

const member = (c, id) => c.state.field.find((u) => u.id === id)
const skill = (c, a) => member(c, a.id).catalog.find((i) => i.purchase.name === a.name).purchase
const has = (p, label) => p.labels.includes(label)
const defs = (u) => u.catalog.filter((i) => has(i.purchase, 'Defend'))
export const load = (file) => deserialize(gunzipSync(readFileSync(file)))

// Probe only the owner's direct, self-targeted defense without rolling or
// modifying the encounter. Actual declarations include allied bodyguards too.
function inspect(c, id) {
  const guards = defs(member(c, id))
  if (!guards.length) return 'none'
  let reason = 'restricted'
  for (const { purchase: p, uses } of guards) {
    for (const free of [true, false]) {
      try {
        previewUse(c, { type: 'use', name: p.name, id, choice: { targets: [id], free } })
        return free ? 'free' : 'paid'
      } catch (e) {
        if (!(e instanceof Error) || e instanceof TypeError) throw e
        if (e.message.startsWith('Available in Round')) reason = 'cooldown'
        if (e.message.includes('Insufficient AP')) reason = uses.free ? 'spent' : 'ap'
      }
    }
  }
  return reason
}

function wide(c, cmd, first) {
  const far = (z) => Math.abs(z - member(c, first).zone)
  const zone = deploymentZones(c).sort((a, b) => far(b) - far(a))[0]
  return {
    ...cmd,
    zone,
    independents: Object.fromEntries(
      Object.entries(cmd.independents ?? {}).map(([id, z]) => [id, z === cmd.zone ? zone : z])
    ),
  }
}

export function trial(j, draw, tier, arm = 'live', adapt) {
  let spec = expedition(
    { seed: draw, choice: j.choice, kind: encounterKind(tier), tier },
    j.party.build,
    specialist(draw, tier, j.party.build)
  )
  const seed = stream(draw).draw(2 ** 32)
  const plan = spec.enemies[0].build.independent.length ? 'Puppeteer' : enemyPlan(seed)
  if (adapt) spec = adapt(spec)
  let c = combat(spec, j.party.field)
  const [first, second] = c.order.map((o) => o.id)
  assert.equal(c.state.time.round, 0)
  const row = {
    seed: j.seed,
    priority: j.stats.priority,
    band: j.stats.band,
    draw,
    tier,
    arm,
    plan,
    first,
    lead: c.order[0].score - c.order[1].score,
    guard: defs(member(c, second)).length,
    threshold: member(c, second).threshold,
    gap: 0,
    firstAP: 0,
    secondAP: 0,
    earlyAttacks: 0,
    free: 0,
    paid: 0,
    react: 0,
    turns: 0,
    answer: 0,
    secondAttack: 0,
    attacks: 0,
    pcTurn: 0,
    damage: 0,
    stopped: 0,
    round: 0,
    won: 0,
  }
  const hits = [],
    used = {},
    tried = new Map(),
    attempted = new Set()
  let steps = 0
  while (!finished(c)) {
    assert(++steps < 3000, 'Long combat ' + JSON.stringify(row))
    const s = c.state,
      active = s.time.active,
      frame = s.stack.at(-1),
      e = frame?.event
    const d = decision(c)
    // End deliberately only when the policy is about to repeat an Attack
    // Action. Reactions, movement and other Skills retain normal timing.
    const pause =
      arm === 'single' ||
      (active === first && (arm === 'lead' || (arm === 'reserve' && first === 'enemy0')))
    const memo = pause ? { ...used } : used
    let a = d.auto ?? choice(c, d, memo).cmd
    if (d.title === 'Your Turn') row.pcTurn ||= s.time.round
    if (a.type === 'deploy' && active === second && arm === 'wide') a = wide(c, a, first)
    const p = a.type === 'use' ? skill(c, a) : undefined
    const before = c.stage === 'turn' && s.time.round === 1 && active === first
    const main =
      c.stage === 'turn' &&
      !s.ended &&
      !frame &&
      !c.critical &&
      ['end', 'use', 'move', 'activate', 'summon', 'transfer', 'release', 'reduceDisable'].includes(
        a.type
      )
    if (
      pause &&
      main &&
      s.time.round === 1 &&
      attempted.has(active) &&
      p &&
      p.fn === 'Action' &&
      has(p, 'Attack')
    ) {
      a = { type: 'end' }
      row.stopped++
    } else if (pause) Object.assign(used, memo)
    if (main) {
      if (s.time.round === 1 && active === second) {
        row.turns = 1
        if (a.type !== 'end') row.answer = 1
      }
      if (a.type === 'use' && has(p, 'Attack')) attempted.add(active)
    }
    if (a.type === 'use') {
      const u = member(c, a.id),
        owner = u.owner ?? u.id
      if (has(p, 'Attack')) {
        row.attacks++
        if (before && owner === first) row.earlyAttacks++
        if (active === second && owner === second && s.time.round === 1) row.secondAttack++
      }
      if (before && owner === second && p.fn === 'Reaction') {
        row.react++
        if (has(p, 'Defend') && !e?.resolved && e?.tags.includes('Attack')) {
          if (a.choice.free) row.free++
          else row.paid++
        }
      }
    }
    const direct =
      before &&
      e &&
      !e.resolved &&
      e.tags.includes('Attack') &&
      e.targets.includes(second) &&
      member(c, e.source).allied !== member(c, second).allied
    if (direct && !c.critical) {
      const depth = s.stack.length
      const hit = tried.get(depth) ?? { opportunity: '', defends: 0 }
      if (!hit.opportunity || !['free', 'paid'].includes(hit.opportunity))
        hit.opportunity = inspect(c, second)
      if (a.type === 'use' && has(p, 'Defend') && member(c, a.id).allied === member(c, second).allied) {
        hit.defends++
        if (a.id === second) hit.opportunity = a.choice.free ? 'free' : 'paid'
      }
      tried.set(depth, hit)
    }
    const { next } = reportStep(c, a)
    if (c.stage === 'deploy' && active === second)
      row.gap = Math.abs(member(next, first).zone - member(next, second).zone)
    if (
      c.stage === 'turn' &&
      s.time.round === 1 &&
      a.type === 'pass' &&
      !e?.resolved &&
      e?.tags.includes('Stamina') &&
      e.kind === 'Other'
    ) {
      row[active === first ? 'firstAP' : 'secondAP'] = member(next, active).ap
    }
    if (direct && a.type === 'pass') {
      const mods = frame.adjustments.get(second)
      const sum = (l) => l.reduce((n, x) => n + x, 0)
      const u = member(c, second),
        v = member(next, second)
      const hit = {
        ...tried.get(s.stack.length),
        initial: e.initial,
        support: sum(mods.support),
        opposition: sum(mods.opposition),
        damage: Math.max(0, v.damage - u.damage),
        lethal: +(!u.defeated && v.defeated),
      }
      hits.push(hit)
      row.damage += hit.damage
      tried.delete(s.stack.length)
    }
    c = next
  }
  row.won = +(c.stage === 'won')
  row.round = c.state.time.round
  return { ...row, hits }
}

export function parties(root) {
  const dir = join(root, 'parties')
  return readdirSync(dir)
    .filter((x) => x.endsWith('.gz'))
    .sort()
    .map((x) => join(dir, x))
}
export function run(root, files, arms, each = 3, adapt) {
  const list = schedule(each)
  for (const file of files) {
    const j = load(file)
    if (j.stats.band < 175) continue
    const tier = j.stats.band === 200 ? 'Heroic Boss' : 'Heroic Elite'
    for (const arm of arms) {
      const dir = join(root, arm)
      mkdirSync(dir, { recursive: true })
      const dest = join(dir, file.split('/').at(-1))
      if (existsSync(dest)) continue
      const rows = list.map((draw) => trial(j, draw, tier, arm, adapt))
      writeFileSync(dest, gzipSync(JSON.stringify(rows)))
      console.log(
        arm,
        j.stats.priority,
        j.seed,
        j.stats.band,
        rows.filter((r) => r.won).length,
        rows.filter((r) => r.answer).length
      )
    }
  }
}
if (import.meta.main) {
  const [root, arm = 'live', start = '0', stride = '1', band = '200', each = '3'] = process.argv.slice(2)
  for (const option of arm.split(',')) assert(['live', 'wide', 'single', 'lead'].includes(option))
  const files = parties(root).filter((f) => f.endsWith('-' + band + '.gz'))
  run(
    root,
    files.filter((_, i) => i % +stride === +start),
    arm.split(','),
    +each
  )
}

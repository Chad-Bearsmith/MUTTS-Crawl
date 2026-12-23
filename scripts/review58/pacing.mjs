import { players, fixture } from '../review27/fixtures.mjs'
import { choice } from '../review12.mjs'
import { combat, finished, reportStep } from '../../src/rules/combat.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { powerValue, powerBand, opponentTier, encounterKind } from '../../src/encounters/scaling.ts'
import { discover } from '../../src/dungeon/explore.ts'
import { derive } from '../../src/dungeon/layout.ts'
import { worldGroup, placeDungeonGroup } from '../../src/encounters/groups.ts'
import { planDungeon, outdoorPlan, battleZones } from '../../src/encounters/zonePlan.ts'
import { specialist, expedition } from '../../src/encounters/generate.ts'
import { compile, stream } from '../../src/rules/construction.ts'
import { budget } from '../../src/rules/creation.ts'
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import { extend } from '../../src/rules/build.ts'
import { restock, townOffers } from '../../src/journey/market.ts'
import { helpfulRemovals, picked } from '../../src/encounters/removals.ts'
import assert from 'node:assert/strict'
const folder = '.artifacts/review58/'
const replay = process.env.REVIEW_JOB
const limit = replay ? Number(process.env.ROUND_LIMIT || 500) : 500
const startIn = replay ? Number(process.env.DEPLOY_ZONE) : undefined
export const bands = [100, 125, 137.5, 150, 175, 187.5, 200, 225, 237.5, 250, 275, 287.5, 300]
export const places = [
  'Riverside Plaza',
  'Windmill Hills',
  'Ferry Crossing',
  'Autumn Weir',
  'Ember Foundry',
]
export function matchup(build, seed, role, place, defended) {
  const power = powerValue(build),
    ceiling = powerBand(build)
  let terrain
  if (role === 'final') {
    const origin = seed,
      entrance = 16 + (seed % 16),
      kiln = entrance % 2 === 1,
      cycle = 0
    const root = derive(origin, 'entrance/' + entrance)
    const d = discover(
      root,
      cycle,
      !kiln && derive(root, 'moon/' + cycle) % 4 === 0,
      ceiling,
      kiln ? 'kiln' : 'belfry'
    )
    const units = d.maps.flatMap((m) => m.spawns)
    for (const u of units) u.rival = specialist(u.seed, u.tier, build)
    placeDungeonGroup(units, power, d.maps[0].seed)
    if (kiln) d.kiln = true
    planDungeon(d, origin, entrance, build, 'hazards')
    const boss = d.maps.at(-1).spawns.find((t) => t.guardian)
    assert(boss && !boss.group)
    seed = boss.seed
    terrain = { ...boss.terrain, place: kiln ? 'Sunken Kiln' : 'Flooded Belfry' }
  }
  const tier = opponentTier(seed, ceiling, role)
  const site = { seed, tier, rival: specialist(seed, tier, build), guardian: role === 'final' }
  site.group = worldGroup(site, power)
  if (role === 'ordinary') terrain = outdoorPlan(site, build, place)
  const spec = expedition(
    { seed, choice: 0, tier, kind: site.group ? 'Patrol' : encounterKind(tier), group: site.group },
    build,
    site.rival,
    true,
    false,
    true
  )
  if (terrain) spec.environments = battleZones(terrain, build, false, site.guardian)
  spec.player = defended
  return { spec, site, power, ceiling, role, tier, terrain }
}
export function play({ spec, site, power, ceiling, role, tier, terrain }, field, observe, limit = 500) {
  const { player: defended, seed } = spec
  const guards = defended.skills.filter((p) => p.fn === 'Reaction' && p.labels.includes('Defend'))
  const block = {}
  let c = combat(spec, field)
  const used = {},
    rounds = new Set()
  for (const u of c.state.field) assert.equal(u.threshold % 5, 0)
  let steps = 0,
    picks = 0,
    automatic = 0,
    uses = 0,
    actions = 0,
    first = 0,
    react = 0
  assert.equal(c.state.time.round, 0)
  assert(!('surprise' in c))
  while (!finished(c) && c.stage !== 'defeat' && c.state.time.round <= limit && steps < limit * 100) {
    steps++
    if (c.stage === 'turn') assert(c.state.time.round >= 1)
    if (c.stage === 'deploy' || c.stage === 'deploymentSkills') assert.equal(c.state.time.round, 0)
    const d = decision(c)
    let cmd = d.auto
    if (cmd?.type === 'use' && cmd.id === 'player') automatic++
    if (!cmd) {
      const a = choice(c, d, used)
      cmd = a.cmd
      if (cmd.type === 'deploy' && startIn) {
        cmd = d.options.find((o) => o.cmd.zone === startIn).cmd
      }
      if (a.removals?.length) {
        const remove = helpfulRemovals(a, (id) => c.state.field.find((x) => x.id === id)?.allied)
        cmd = picked(d.options, { index: d.options.indexOf(a), remove }).cmd
      }
      if (d.title === 'Your Turn') {
        rounds.add(c.state.time.round)
        first ||= c.state.time.round
      }
      if (d.title === 'Reaction' || d.title === 'After Resolution') react++
      picks++
    }
    if (cmd.type === 'use') {
      uses++
      if (cmd.id === 'player') {
        actions++
        if (guards.some((p) => p.name === cmd.name)) block[cmd.name] = (block[cmd.name] ?? 0) + 1
      }
    }
    const { next, result } = reportStep(c, cmd)
    observe?.(c, cmd, next, result)
    c = next
  }
  const end = finished(c) || c.stage === 'defeat'
  return {
    block,
    automatic,
    seed,
    power,
    ceiling,
    role,
    tier,
    enemyBP: budget(tier).limit,
    group: site.group?.join(' + ') ?? '',
    rival: !!site.rival,
    place: terrain?.place,
    zone: terrain?.id,
    round: c.state.time.round,
    outcome: end ? c.stage : 'cap',
    playerRounds: rounds.size,
    first,
    steps,
    picks,
    uses,
    actions,
    react,
  }
}

// Same offensive purchases, passive support, Health split and real Market seeds
// as the pre-42 threshold comparison. Alternate arm changes movement guards only.
export function equip(build, bp, addAutomatic) {
  const b = structuredClone(build)
  const p = b.skills.find((p) => p.fn === 'Reaction' && p.labels.includes('Defend'))
  if (bp > 100 && p) {
    const context = [...b.universal, ...b.skills, ...b.independent.flatMap((t) => t.skills)].reduce(
      extend,
      {}
    )
    const tags = p.bindings
      .filter(
        (t) =>
          !t.id.startsWith('restriction.') ||
          ['restriction.reactive', 'restriction.if-initial-success'].includes(t.id)
      )
      .filter((t) => t.id !== 'unique.n-free')
    if (!p.labels.includes('Innate')) tags.push({ id: 'unique.innate' })
    if (!p.labels.includes('Move') || addAutomatic) tags.push({ id: 'restriction.automatic' })
    Object.assign(
      p,
      compile(p.name, p.points, tags, { context, purpose: p.purpose, uncredited: p.uncredited })
    )
    assert(p.total > 0)
  }
  const n = Math.floor(bp / 25) * 25
  const marketSeed = { 100: 3473, 125: 119, 150: 101 }[n] ?? 65
  const shop = townOffers(marketSeed, false, restock({ build: b }, 0), true).find(
    (o) =>
      o.skill.name === 'Tideglass Buckler' && o.skill.points === n && o.skill.labels.includes('Innate')
  )
  assert(shop)
  b.skills.push(shop.skill)
  assert.equal(powerValue(b), powerValue(build))
  return b
}
const mode = process.argv[2] ?? 'matched'
const jobs = bands.flatMap((bp, j) =>
  Array.from({ length: 192 }, (_, k) => ({ id: j * 192 + k, bp, k, role: 'ordinary' }))
)
for (const [j, bp] of bands.entries())
  for (let k = 64; k < 128; k++) jobs.push({ id: 2496 + j * 64 + k - 64, bp, k, role: 'final' })
if (import.meta.main && isMainThread) {
  assert(['matched', 'move'].includes(mode))
  if (replay) {
    const job = jobs.find((j) => j.id === Number(replay))
    assert(job && limit > 0)
    jobs.splice(0, jobs.length, job)
  }
  const total = jobs.length
  mkdirSync(folder, { recursive: true })
  const file = folder + mode + (replay ? '-' + replay + '-' + (startIn || 'default') : '') + '.jsonl'
  writeFileSync(file, '')
  const n = replay ? 1 : Number(process.argv[3] || 4)
  let completed = 0,
    failed = 0,
    censored = 0
  const start = Date.now()
  for (let i = 0; i < n; i++) {
    const worker = new Worker(new URL(import.meta.url), { argv: [mode] })
    worker.on('message', (v) => {
      if (v !== 'ready') {
        if (v.error) {
          failed++
          console.error(v)
        }
        if (v.outcome === 'cap') {
          censored++
          console.warn('Trial limit', v)
        }
        if (!v.skip) appendFileSync(file, JSON.stringify(v) + '\n')
        if (++completed % 128 === 0)
          console.log(completed, failed, 'errors', (Date.now() - start) / 1000, 'seconds')
      }
      worker.postMessage(jobs.shift() ?? null)
    })
  }
  process.on('exit', () => {
    console.log({ completed, failed, censored })
    if (failed || completed !== total) process.exitCode = 1
  })
} else if (import.meta.main) {
  parentPort.on('message', (job) => {
    if (!job) return parentPort.close()
    try {
      const { id, bp, k, role } = job,
        i = k % 64
      const base = fixture(i, bp)
      if (
        mode === 'move' &&
        (bp === 100 ||
          !base.skills.some((p) => p.labels.includes('Defend') && p.labels.includes('Move')))
      )
        return parentPort.postMessage({ skip: true })
      const b = equip(base, bp, mode === 'move')
      const r = stream(((Math.imul(k + 1, 0x9e3779b9) >>> 0) ^ 0x24dc7081) >>> 0)
      const v = play(
        matchup(base, r.draw(2 ** 32), role, r.pick(places), b),
        undefined,
        undefined,
        limit
      )
      parentPort.postMessage({ id, bp, player: players[i].plan, ...v })
    } catch (e) {
      parentPort.postMessage({ ...job, error: e.stack })
    }
  })
  parentPort.postMessage('ready')
}

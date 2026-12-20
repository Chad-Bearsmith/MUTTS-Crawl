// Offline comparisons only. Checkpoints are compressed Journey exports from review12-earn.mjs.
import assert from 'node:assert/strict'
import { gunzipSync, gzipSync } from 'node:zlib'
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseSave } from '../src/journey/saves.ts'
import { encode } from '../src/journey/journey.ts'
import { powerBand, powerValue, encounterKind } from '../src/encounters/scaling.ts'
import { draft } from '../src/rules/starters.ts'
import { combat, finished, stepCombat } from '../src/rules/combat.ts'
import { relieve } from '../src/rules/party.ts'
import { enemyPlan, enemyPlans } from '../src/rules/enemy.ts'
import { stream } from '../src/rules/construction.ts'
import { expedition, specialist } from '../src/encounters/generate.ts'
import { decision } from '../src/encounters/decisions.ts'
import { informedChoice } from './reviewPolicy.mjs'

export function checkpoints(dir) {
  const cases = new Map()
  for (const file of readdirSync(dir).sort()) {
    const [seed, band, attempt] = file.split('.')[0].split('-').map(Number)
    if (![175, 200].includes(band)) continue
    const key = seed + '-' + band
    if (!cases.has(key) || cases.get(key).attempt > attempt)
      cases.set(key, { file: join(dir, file), key, seed, band, attempt })
  }
  return [...cases.values()].sort((a, b) => b.band - a.band || a.seed - b.seed)
}
export function readCheckpoint(info) {
  const raw = gunzipSync(readFileSync(info.file)).toString()
  const j = parseSave(raw)
  assert.equal(encode(j), raw)
  assert.equal(j.seed, info.seed)
  assert.equal(j.visits, info.attempt)
  assert.equal(j.place, 'town')
  assert.equal(powerBand(j.party.build), info.band)
  assert.equal(j.party.field[0].damage, 0)
  return j
}

export function choice(c, d, used) {
  const a = informedChoice(c, d, used, c.seed)
  if (a.cmd.type === 'activate') used.activation = true
  if (a.cmd.type === 'use') used[a.cmd.name] = used[a.cmd.name + c.state.time.round] = true
  return a
}

// Same enemy and initial dice stream across Builds. Change just one input
// between paired arms. No Flaw removal here writes to the Journey.
export function duel(j, seed, tier, party = j.party, variant) {
  const enemySeed = stream(seed).draw(2 ** 32)
  const spec = expedition(
    { seed, choice: j.choice, kind: encounterKind(tier), tier },
    party.build,
    variant ?? specialist(seed, tier, party.build)
  )
  const foe = spec.enemies[0].build
  const plan = foe.skills.some((p) => p.fn === 'Independent') ? 'Puppeteer' : enemyPlan(enemySeed)
  let c = combat(spec, party.field)
  const pcFirst = c.order[0].id === 'player'
  const used = {}
  let attacks = 0,
    enemyAttacks = 0,
    turn = 0,
    firstStrike = '',
    damage = 0,
    steps = 0,
    support = 0,
    breaks = 0,
    dig = 0
  while (!finished(c)) {
    assert(++steps < 3000, 'Exceeded step count for ' + [j.seed, seed, tier])
    const d = decision(c)
    if (d.title === 'Your Turn') turn ||= c.state.time.round
    const cmd = d.auto ?? choice(c, d, used).cmd
    if (cmd.type === 'use') {
      const u = c.state.field.find((u) => u.id === cmd.id)
      if (u.catalog.find((i) => i.purchase.name === cmd.name)?.purchase.labels.includes('Attack')) {
        firstStrike ||= u.allied ? 'player' : 'enemy'
        if (u.allied) attacks++
        else enemyAttacks++
      }
      if (!u.allied) {
        if (cmd.name === 'Steady Hand') support++
        if (cmd.name === 'Break Formation') breaks++
        if (cmd.name === 'Dig In') dig++
      }
    }
    const next = stepCombat(c, cmd)
    const dealt = (b) => b.state.field.find((u) => u.id === 'enemy0').damage
    damage += Math.max(0, dealt(next) - dealt(c))
    c = next
  }
  return {
    plan,
    won: +(c.stage === 'won'),
    round: c.state.time.round,
    pcFirst: +pcFirst,
    turn,
    attacks,
    enemyAttacks,
    firstStrike,
    damage,
    support,
    breaks,
    dig,
  }
}

export function schedule(n, root = 0x12411eda) {
  const counts = new Map(enemyPlans.map((p) => [p, 0]))
  const streamOfSeeds = stream(root),
    seeds = []
  while (seeds.length < n * enemyPlans.length) {
    const seed = streamOfSeeds.draw(2 ** 32)
    const role = enemyPlan(stream(seed).draw(2 ** 32))
    if (counts.get(role) >= n) continue
    counts.set(role, counts.get(role) + 1)
    seeds.push(seed)
  }
  assert.equal(new Set(seeds).size, seeds.length)
  return seeds
}

export function checkpointStats(j, band, attempt) {
  const seed = j.seed,
    b = j.party.build
  const flaws = b.skills.filter((p) => p.fn === 'Flaw')
  return {
    seed,
    band,
    attempt,
    player: draft(seed)[j.choice].plan,
    bp: powerValue(b),
    flaws: flaws.length,
    health: j.party.field[0].threshold,
    stamina: b.universal.find((p) => p.name === 'Stamina').total,
    wealth: j.party.wealth,
    clears: j.world.completions,
    independents: b.independent.length,
    skills: b.skills.filter((p) => p.fn !== 'Flaw').length,
  }
}

function study(info, j, draws) {
  const { seed, band, attempt } = info
  const b = j.party.build
  const flaws = b.skills.filter((p) => p.fn === 'Flaw')
  let clean = j.party
  for (const p of flaws) clean = relieve(clean, p.name)
  assert.equal(powerValue(clean.build), powerValue(b))
  const stats = checkpointStats(j, band, attempt)
  const trials = []
  const ceiling = band === 200 ? 'Heroic Boss' : 'Heroic Elite'
  const lower = band === 200 ? 'Heroic Elite' : 'Basic Boss'
  for (const draw of draws) {
    for (const [arm, party, tier] of [
      ['ceiling', j.party, ceiling],
      ['lower', j.party, lower],
      ['relieved', clean, ceiling],
    ]) {
      const result = duel(j, draw, tier, party)
      trials.push({ seed, band, draw, arm, tier, ...result })
    }
  }
  return { stats, trials }
}
if (import.meta.main) {
  const [source, out, start = '0', stride = '1', each = '3'] = process.argv.slice(2)
  mkdirSync(out, { recursive: true })
  const samples = checkpoints(source),
    draws = schedule(+each)
  for (let idx = +start; idx < samples.length; idx += +stride) {
    const info = samples[idx],
      file = join(out, info.key + '.json.gz')
    if (existsSync(file)) continue
    const j = readCheckpoint(info),
      result = study(info, j, draws)
    writeFileSync(file, gzipSync(JSON.stringify(result)))
    console.log(
      info.key,
      result.stats.player,
      ...['ceiling', 'lower', 'relieved'].map(
        (a) => result.trials.filter((t) => t.arm === a && t.won).length
      )
    )
  }
}

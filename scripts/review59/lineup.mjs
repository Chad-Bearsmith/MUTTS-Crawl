// Different seed per archetype at each of three late budgets. Match each
// player exactly once per budget in a neutral, single-opponent encounter.
import { Worker, parentPort } from 'node:worker_threads'
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { fixture, players } from '../review27/fixtures.mjs'
import { equip } from '../review58/pacing.mjs'
import { enemyPlan, enemyPlans } from '../../src/rules/enemy.ts'
import { stream } from '../../src/rules/construction.ts'
import { expedition } from '../../src/encounters/generate.ts'
import { fight } from './cases.mjs'
import { revise } from './variant.mjs'
import assert from 'node:assert/strict'
const folder = '.artifacts/review59/'
const replay = process.env.REPLAY
const file =
  folder +
  (replay
    ? 'lineup-' + replay + (process.env.REVIEW_JOB ? '-zone' + process.env.DEPLOY_ZONE : '')
    : 'lineup') +
  '.jsonl'
const jobs = []
const r = stream(0x59dd16)
for (const [tier, bp] of [
  ['Heroic Boss', 200],
  ['Legendary Boss', 250],
  ['Mythic Boss', 300],
]) {
  const byPlan = new Map()
  while (byPlan.size < 64) {
    const seed = r.draw(2 ** 32)
    const key = enemyPlan(stream(seed).draw(2 ** 32))
    if (!byPlan.has(key)) byPlan.set(key, seed)
  }
  for (const [k, plan] of enemyPlans.entries())
    jobs.push({ id: jobs.length, plan, seed: byPlan.get(plan), bp, tier, i: (17 * k + bp / 2) % 64 })
}
if (replay) {
  const job = jobs[Number(replay)]
  assert(job)
  jobs.splice(0, jobs.length, job)
}
if (!parentPort) {
  mkdirSync(folder, { recursive: true })
  writeFileSync(file, '')
  let done = 0
  const t = Date.now()
  for (let n = 0; n < (replay ? 1 : Number(process.env.WORKERS ?? 4)); n++) {
    const w = new Worker(new URL(import.meta.url))
    w.on('message', (v) => {
      if (v !== null) {
        appendFileSync(file, JSON.stringify(v) + '\n')
        for (const [arm, q] of Object.entries(v))
          if (q.outcome === 'cap') console.log('limit', arm, q.id, q.lead)
        if (++done % 16 === 0) console.log(done, (Date.now() - t) / 1000)
      }
      w.postMessage(jobs.shift() ?? null)
    })
  }
  process.on('exit', () => {
    if (done !== (replay ? 1 : 192)) process.exitCode = 1
  })
} else {
  parentPort.on('message', (job) => {
    if (!job) return parentPort.close()
    const { id, plan, bp, tier, seed, i } = job
    const base = fixture(i, bp)
    const player = equip(base, bp, false)
    const spec = expedition(
      { seed, choice: 0, tier, kind: 'Boss' },
      player,
      undefined,
      true,
      false,
      true
    )
    const data = {},
      cache = new Map()
    for (const arm of ['live', 'innate', 'paired', 'manual', 'full']) {
      const m = {
        id,
        player: players[i].plan,
        bp,
        tier,
        site: {},
        power: bp,
        ceiling: bp,
        role: 'solo',
        spec: structuredClone(spec),
      }
      if (arm !== 'live') revise(m, arm)
      const b = m.spec.enemies[0].build
      const key = JSON.stringify(b)
      if (!cache.has(key)) cache.set(key, fight(m, replay ? 2500 : 120))
      const gs = b.skills.filter((x) => x.labels.includes('Defend'))
      data[arm] = {
        ...cache.get(key),
        auto: gs.some((x) => x.labels.includes('Automatic')),
        double: gs.length > 1,
        changed: key !== JSON.stringify(spec.enemies[0].build),
      }
      assert.equal(data[arm].lead, plan)
    }
    parentPort.postMessage(data)
  })
  parentPort.postMessage(null)
}

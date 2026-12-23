import { Worker, parentPort } from 'node:worker_threads'
import { readFileSync, appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { standard, fight } from './cases.mjs'
import { gunzipSync } from 'node:zlib'
import { matchup } from '../review58/pacing.mjs'
import { stream } from '../../src/rules/construction.ts'
import { powerBand } from '../../src/encounters/scaling.ts'

const folder = '.artifacts/review59/'
const [arm = 'live', sample = 'main'] = process.argv.slice(2)
const file = folder + arm + '-' + sample + '.jsonl'
const checkpoints = [
  '3-train-stock-100',
  '3-split-stock-100',
  '3-stamina-stock-100',
  '3-stamina-stock-130',
  'bank-58-saved',
  'bank-61-saved',
]
const builds = ['earned', 'additional', 'custom'].includes(sample)
  ? JSON.parse(gunzipSync(readFileSync(new URL('./earned.json.gz', import.meta.url))))
  : null
function earned(id) {
  const name = checkpoints[Math.floor((id - 4000) / 32)]
  // Only the historical purchases. Combat is rebuilt at full Health under SRD 42.
  const b = builds[name]
  const m = matchup(b, stream((id ^ 0x59a572) >>> 0).draw(2 ** 32), 'final', undefined, b)
  return { ...m, id, bp: powerBand(b), player: name }
}
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const guardians = range(832, (i) => 2496 + i)
const world = range(13, (j) => range(16, (i) => 192 * j + 12 * i + (j % 12))).flat()
const jobs =
  sample === 'main'
    ? [...guardians, ...world]
    : sample === 'earned'
      ? range(128, (i) => 4000 + i)
      : sample === 'additional'
        ? range(64, (i) => 4128 + i)
        : sample === 'pilot'
          ? guardians.filter((id) => id >= 2880 && id % 4 === 0)
          : process.argv.slice(4).map(Number)
if (!parentPort) {
  mkdirSync(folder, { recursive: true })
  const total = jobs.length
  let count = 0
  const t = Date.now()
  writeFileSync(file, '')
  for (let n = 0; n < Math.min(total, Number(process.env.WORKERS ?? 4)); n++) {
    const w = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2) })
    w.on('message', (v) => {
      if (v !== null) {
        appendFileSync(file, JSON.stringify(v) + '\n')
        if (v.outcome === 'cap') console.warn('limit', v.id)
        if (++count % 50 === 0 || count === total) console.log(count, total, (Date.now() - t) / 1000)
      }
      w.postMessage(jobs.shift() ?? null)
    })
  }
  process.on('exit', () => {
    if (count !== total) process.exitCode = 1
  })
} else {
  const revise = arm === 'live' ? null : (await import('./variant.mjs')).revise
  const prev =
    revise && sample !== 'custom'
      ? new Map(
          readFileSync(folder + 'live-' + (sample === 'pilot' ? 'main' : sample) + '.jsonl', 'utf8')
            .trim()
            .split('\n')
            .map((line) => {
              const p = JSON.parse(line)
              return [p.id, p]
            })
        )
      : null
  parentPort.on('message', (id) => {
    if (id === null) return parentPort.close()
    const m = id >= 4000 ? earned(id) : standard(id)
    const changed = revise ? revise(m, arm) : false
    const prior = prev?.get(id)
    if (prior) assert.equal(prior.seed, m.spec.seed)
    const row = prior && !changed ? prior : fight(m, Number(process.env.LIMIT ?? 120))
    parentPort.postMessage({ ...row, changed })
  })
  parentPort.postMessage(null)
}

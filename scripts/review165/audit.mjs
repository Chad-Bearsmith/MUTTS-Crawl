// Build Design Guide, SRD 35 Character Creation, Enemy Rules and Flaws.
import { writeFileSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { draft, plans, generateBuild } from '../../src/rules/starters.ts'
import { enemyPlans, enemyPlan, generateEnemy } from '../../src/rules/enemy.ts'
import { budget, enemyPackages } from '../../src/rules/creation.ts'
import { funding, checkDefaultStarter } from '../../src/rules/packages.ts'
import { hasDamagePlan, checkDistinctChoices } from '../../src/rules/buildPolicy.ts'
import { journey, encode, restore } from '../../src/journey/journey.ts'
import { schedule } from './fresh.mjs'
import { retry } from './retry.mjs'
import { playerNotes } from './players.ts'
import { foeNotes } from './foes.ts'
const { ps, es } = schedule()
assert.equal(plans.length, 64)
assert.equal(enemyPlans.length, 64)
const old = {}
for (const num of ['08', '09']) {
  for (const row of readFileSync('docs/BUILD-REVIEW-' + num + '.md', 'utf8')
    .split('\n')
    .filter((row) => row.startsWith('| '))) {
    const cells = row.split('|').map((c) => c.trim())
    old[cells[1]] = cells[num === '09' ? 4 : 3]
  }
}
const output = [],
  firstSeen = new Set()
const sig = (b) =>
  [...b.skills, ...b.independent.flatMap((c) => c.skills)].filter((p) => p.fn !== 'Flaw')
const shapes = (b) =>
  sig(b)
    .map((p) =>
      p.bindings
        .map((t) => t.id)
        .sort()
        .join(',')
    )
    .sort()
    .join('/')
const exact = (b) => JSON.stringify(sig(b).map((p) => p.bindings))
function support(b, plan) {
  const skills = sig(b)
  const paid = new Set()
  for (const p of skills) {
    assert(!p.labels.some((l) => /Expertise|Fatigue/.test(l)))
    if (p.fn !== 'Passive') continue
    for (const l of p.labels) {
      const x = /^(Boost|Fortune) (.+)$/.exec(l)?.[2]
      if (x && (plan in playerNotes || plan in foeNotes)) {
        assert(!paid.has(l), plan + ' duplicate ' + l)
        paid.add(l)
      }
      if (!x || ['Move', 'Health', 'Stamina', 'Initiative'].includes(x)) continue
      assert(
        skills.some((s) => s.fn !== 'Passive' && s.labels.includes(x)),
        plan + ' unsupported ' + l
      )
    }
  }
}
const stock = [...plans, ...enemyPlans]
for (const name of stock) {
  const pc = ps.has(name)
  const notes = (pc ? playerNotes : foeNotes)[name]
  const [seed, slot] = pc ? ps.get(name) : [es.get(name), null]
  const b = pc ? generateBuild(seed, slot) : generateEnemy(seed)
  const role = notes?.at(-1) ?? old[name]
  assert(role, name)
  output.push({
    name,
    pc,
    seed,
    slot,
    role,
    added: !!notes,
    min: 100,
    draws: 0,
    alt: new Set(),
    designs: new Set(),
    signature: new Set(),
    example: b,
  })
  if (pc) {
    const j = journey(seed, slot)
    assert.deepEqual(j.party.build, b)
    assert.deepEqual(restore(encode(j)).party.build, b)
    assert.throws(() => restore(JSON.stringify({ ...JSON.parse(encode(j)), version: 'unknown' })))
  }
}
function score(name, b) {
  const r = output.find((t) => t.name === name)
  r.draws++
  const full = exact(b),
    shape = shapes(b)
  r.designs.add(shape)
  r.alt.add(full)
  if (!firstSeen.has(full)) {
    firstSeen.add(full)
    support(b, name)
    if (r.pc) {
      const ten = retry(b)
      assert(ten >= 60, name + ' ' + ten)
      r.min = Math.min(r.min, ten)
    }
  }
}
let parties = 0
const slots = [0, 0, 0],
  trios = new Set(),
  N = 2048
for (let i = 1; i <= N; i++) {
  const seed = Math.imul(i, 0x9e3779b9) >>> 0
  const cards = draft(seed)
  assert.deepEqual(cards, draft(seed))
  assert.equal(new Set(cards.map((s) => s.plan)).size, 3)
  trios.add(
    cards
      .map((c) => c.plan)
      .sort()
      .join('/')
  )
  const names = new Set()
  let n = 0
  for (const [j, c] of cards.entries()) {
    const b = generateBuild(seed, j)
    checkDefaultStarter(b)
    score(c.plan, b)
    for (const p of b.skills) {
      assert(!names.has(p.name), p.name)
      names.add(p.name)
    }
    n += b.independent.length
    slots[j] += b.independent.length
  }
  assert(n <= 1)
  parties += n
}
console.log({ N, parties, slots, trios: trios.size })
const tiers = {}
for (const tier of enemyPackages) {
  const samples = new Set()
  for (let i = 0; i < 1024; i++) {
    const name = enemyPlan(i)
    const b = generateEnemy(i, tier)
    samples.add(name)
    assert.deepEqual(funding(tier, b).left, {
      expertise: budget(tier).expertise,
      defend: 0,
      general: 0,
      earned: 0,
    })
    checkDistinctChoices(b)
    assert(hasDamagePlan(b, 'enemy'), tier + ' ' + name)
    assert.equal(new Set(b.skills.map((s) => s.name)).size, b.skills.length)
    const damage = b.skills[0].bindings.findIndex((t) => t.id.startsWith('damage.'))
    assert(damage >= 0)
    assert(
      b.skills.some(
        (p) => p.fn === 'Passive' && p.labels.includes('Boost ' + b.skills[0].labels[damage])
      ),
      name
    )
    if (tier === 'Basic Foe') score(name, b)
  }
  assert.equal(samples.size, 64)
  tiers[tier] = samples.size
  console.log(tier, samples.size)
}
const stats = { N, parties, slots, trios: trios.size, tiers }
for (const pc of [true, false]) {
  const list = output.filter((v) => v.pc === pc)
  const keys = new Map()
  for (const row of list) {
    assert(row.draws)
    row.signature = shapes(row.example)
    for (const key of row.designs) {
      if (keys.has(key) && keys.get(key) !== row.name)
        console.log('Shared shape', keys.get(key), row.name)
      keys.set(key, row.name)
    }
  }
  const summary = {
    shapes: keys.size,
    exact: new Set(list.flatMap((t) => [...t.alt])).size,
    draws: list.reduce((s, v) => s + v.draws, 0),
    min: Math.min(...list.map((t) => t.min)),
  }
  stats[pc ? 'player' : 'foe'] = summary
  console.log(summary)
}
for (const t of output) {
  delete t.signature
  t.alt = t.alt.size
  t.designs = t.designs.size
}
writeFileSync(process.argv[2], JSON.stringify({ stats, output }))

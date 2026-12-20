// Headless only. Evaluate formations independently at each top-five threshold.
// node scripts/review11-groups.mjs 100 [first] [stride] > groups.csv
import assert from 'node:assert/strict'
import { groupOptions } from './review11-formations.ts'
import { generateEnemy, generateBuild } from '../src/rules/build.ts'
import { stream } from '../src/rules/construction.ts'
import { combat, finished, reportStep } from '../src/rules/combat.ts'
import { decision } from '../src/encounters/decisions.ts'
import { informedChoice } from './reviewPolicy.mjs'
import { party, stepParty } from '../src/rules/party.ts'
import { bonus } from '../src/journey/goods.ts'
import { powerValue } from '../src/encounters/scaling.ts'
const [count = 100, first = 0, stride = 1] = process.argv.slice(2).map(Number)
assert([count, first, stride].every((v) => Number.isSafeInteger(v) && v >= 0) && stride > 0 && count > 0)
const scenarios = {
  125: ['ff', 'e'],
  140: ['fff', 'ef'],
  150: ['fff', 'ef', 'ee', 'ffff', 'b'],
  165: ['ee', 'ffff'],
  175: ['ee', 'ffff'],
}
function boost(p, n) {
  p.points += n
  if (p.fn === 'Passive') {
    p.magnitude = Math.floor((p.points - p.cost) / 5)
    p.remainder = (p.points - p.cost) % 5
  } else p.total += n
}
function grow(base, n) {
  const b = structuredClone(base)
  const q = Math.floor(n / 3)
  boost(b.skills[0], q + Number(n % 3 > 0))
  boost(
    b.skills.find((p) => p.fn === 'Passive'),
    q
  )
  const u = q + Number(n % 3 > 1)
  boost(b.universal[0], Math.floor(u / 2))
  boost(b.universal[1], Math.ceil(u / 2))
  return b
}
function threshold(base, target) {
  let min = 0,
    max = 5 * (target - 100)
  while (min < max) {
    const mid = Math.floor((min + max) / 2)
    if (powerValue(grow(base, mid)) < target) min = mid + 1
    else max = mid
  }
  const result = grow(base, min)
  assert(powerValue(result) >= target)
  return result
}
function trial(player, enemies, seed) {
  let c = combat({ player, enemies, seed }),
    turn = 0
  const used = {}
  while (!finished(c) && turn++ < 3000 && c.state.time.round <= 45) {
    const d = decision(c),
      a = d.auto ?? informedChoice(c, d, used, seed).cmd
    if (a.type === 'activate') used.activation = true
    if (a.type === 'use' && !a.id.startsWith('enemy'))
      used[a.name] = used[a.name + c.state.time.round] = true
    c = reportStep(c, a).next
  }
  return [finished(c) ? c.stage : 'limit', c.state.time.round]
}
const tiers = { f: 'Basic Foe', e: 'Basic Elite', b: 'Basic Boss' }
for (let i = first; i < count; i += stride) {
  const r = stream(0x81b50000 + 107 * i),
    draw = () => r.draw(2 ** 32)
  const pc = generateBuild(draw(), i % 3),
    seed = draw()
  const seeds = Array.from({ length: 4 }, draw)
  let s = party(pc, draw())
  s.live = true
  for (let n = 0; n < 3; n++) {
    const grant = bonus(s, { kind: 'Tag', tier: 'Basic Foe', seed: draw() })
    assert(grant)
    s = stepParty(s, grant)
  }
  for (const [path, b] of [
    ['direct', pc],
    ['mixed', s.build],
  ]) {
    for (const [limit, forms] of Object.entries(scenarios)) {
      const p = threshold(b, +limit)
      for (const form of forms) {
        if (form.length > 1) assert(groupOptions(p).includes(form))
        const enemies = [...form].map((t, k) => ({
          id: 'enemy' + k,
          build: generateEnemy(seeds[k], tiers[t]),
        }))
        console.log([i, path, limit, form, powerValue(p), ...trial(p, enemies, seed)].join(','))
      }
    }
  }
}

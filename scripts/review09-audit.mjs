// Replay the guide's 2,048 drafts. Measure printed overlap separately from
// interactions that survive renaming, changing elements and sorting purchases.
import { resolveRoll } from '../src/dice.ts'
import assert from 'node:assert/strict'
import { draft, assembleStarter, plans } from '../src/rules/starters.ts'
import { members } from '../src/rules/combat.ts'
import { prepare, refresh } from '../src/rules/runtime.ts'
import { lookup } from '../src/rules/library.ts'

const exact = new Set(),
  linked = new Set(),
  profiles = {},
  amounts = new Map()
const count = Number(process.argv[2] ?? 2048)
assert(Number.isSafeInteger(count) && count > 0)
const odds = Array.from(
  { length: 101 },
  (_, total) =>
    Array.from({ length: 100 }, (_, i) => resolveRoll(i + 1, total, 'advantage').degrees).filter(
      (d) => d >= 10
    ).length
)
const summary = {
  counts: count * 3,
  children: 0,
  attacks: {},
  overlap: [0, 0, 0],
  sharedNames: 0,
  sharedTags: 0,
  shared23: 0,
  legal: 0,
  soft: 0,
  approach: [0, 0, 0, 0],
  min: 200,
  max: 0,
}
function fingerprint(build) {
  const groups = [build.skills, ...build.independent.map((k) => k.skills.concat(k.flaws))]
  const types = build.skills[0].bindings
    .filter((b) => b.id.startsWith('damage.'))
    .map((b) => lookup(b.id).label)
  const stock = build.skills.flatMap((p) => p.bindings.flatMap((b) => b.x?.z ?? b.z ?? []))
  const canonical = (v) => {
    if (typeof v !== 'string') return v
    for (const z of stock) v = v.replaceAll(z, '@stock')
    return types.reduce((s, t, i) => s.replaceAll(t, '@' + i).replaceAll(t.toLowerCase(), '@' + i), v)
  }
  const key = (b, norm) => [
    b.id === 'bane.compel-x' && norm ? 'compel' : norm ? canonical(b.id) : b.id,
    b.n,
    b.id === 'bane.compel-x' && norm
      ? null
      : typeof b.x === 'object'
        ? key(b.x, norm)
        : norm
          ? canonical(b.x)
          : b.x,
    norm ? canonical(b.z) : b.z,
  ]
  const signature = (norm) =>
    JSON.stringify(
      groups.map((g) => g.map((p) => JSON.stringify(p.bindings.map((b) => key(b, norm)).sort())).sort())
    )
  exact.add(signature(false))
  linked.add(signature(true))
}
for (let i = 1; i <= count; i++) {
  const seed = Math.imul(i, 0x9e3779b9) >>> 0
  const cards = draft(seed)
  assert.equal(new Set(cards.map((c) => c.plan)).size, 3)
  const builds = cards.map((c) => assembleStarter(c, seed))
  const shared = builds.reduce((s, b) => s + b.independent.length, 0)
  assert(shared <= 1)
  summary.children += shared
  for (const [j, k] of [
    [0, 1],
    [0, 2],
    [1, 2],
  ]) {
    const a = builds[j].skills,
      b = builds[k].skills
    const n = a.filter((p) => b.some((q) => p.name === q.name)).length
    const tags = a.filter((p) => b.some((q) => p.labels.join('|') === q.labels.join('|'))).length
    summary.overlap[Math.min(2, tags)]++
    if (n) summary.sharedNames++
    if (tags) summary.sharedTags++
    if (tags && j === 1) summary.shared23++
  }
  for (const [j, b] of builds.entries()) {
    const { plan, reach } = cards[j]
    fingerprint(b)
    const n = b.skills.filter((p) => p.fn === 'Action' && p.labels.includes('Attack')).length
    summary.attacks[n] = (summary.attacks[n] ?? 0) + 1
    const entry = (profiles[plan] ??= { n: 0, min: 200, max: 0 })
    entry.n++
    // Start without an Independent or any stored stock. Where approach would
    // take more than one AP, budget a prior turn to move into reach.
    const owner = members('player', b, true)[0],
      foe = members('foe', b, false)[0]
    const p = b.skills[0]
    foe.conditions = []
    for (const gap of [0, 1, 2, 3, 4]) {
      const walk = Math.max(0, gap - reach)
      summary.approach[walk]++
      owner.zone = 1 + walk
      foe.zone = 1 + gap
      owner.ap = walk % 2 ? 1 : 2
      for (const wounded of [true, false]) {
        owner.damage = wounded ? Math.floor(owner.threshold * 0.5) : 0
        refresh(owner)
        foe.damage = wounded ? 0 : 45
        for (const tag of p.bindings.filter((b) => b.id.startsWith('damage.'))) {
          const cmd = {
            active: owner.id,
            turn: 1,
            round: 1,
            targets: [foe.id],
            damage: lookup(tag.id).label,
          }
          const { mode, total, cost } = prepare([owner, foe], owner, p.name, cmd)
          assert.equal(mode, 'advantage')
          assert.equal(cost.required, 1)
          summary.legal++
          if (gap === 0 && !wounded) {
            for (const f of [summary, entry]) {
              f.min = Math.min(f.min, total)
              f.max = Math.max(f.max, total)
            }
            amounts.set(total, (amounts.get(total) ?? 0) + 1)
            if (odds[total] < 60) summary.soft++
          }
        }
      }
    }
  }
}
if (count >= 2048) assert.equal(Object.keys(profiles).length, plans.length)
console.log(
  JSON.stringify(
    {
      summary,
      ten: [odds[summary.min], odds[summary.max]],
      exact: exact.size,
      linked: linked.size,
      amounts: Object.fromEntries(amounts),
      profiles,
    },
    null,
    2
  )
)

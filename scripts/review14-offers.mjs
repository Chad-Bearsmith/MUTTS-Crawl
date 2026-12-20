// Check the live Upgrade menus with the same dice, guards and Cooldown
// at each BP. These are constructed purchase comparisons, not Journey odds.
import assert from 'node:assert/strict'
import { journey } from '../src/journey/journey.ts'
import { item, bonus, drop, otherBonus, stock } from '../src/journey/goods.ts'
import { compile, stream } from '../src/rules/construction.ts'
import { labelOf } from '../src/rules/bindings.ts'
import { party, stepParty } from '../src/rules/party.ts'
import { generateEnemy, enemyPlan } from '../src/rules/enemy.ts'
import { generateBuild } from '../src/rules/starters.ts'
import { enemyPackages, budget } from '../src/rules/creation.ts'
import { schedule } from './review12.mjs'
import { extend } from '../src/rules/build.ts'
const n = Number(process.argv[2] ?? 200)
assert(Number.isInteger(n) && n > 0)
const stats = []
const slate = schedule(100)
for (const tier of enemyPackages) {
  const points = budget(tier).limit
  let eligible = 0,
    innate = 0
  for (const draw of slate) {
    const seed = stream(draw).draw(2 ** 32),
      plan = enemyPlan(seed)
    const b = generateEnemy(seed, tier)
    const g = b.skills.find((p) => p.labels.includes('Defend'))
    if (['Breakwater', 'Spindle', 'Harrier', 'Kiln', 'Molting'].includes(plan)) eligible++
    for (const p of b.skills)
      assert(!['Reactive', 'Self Only', 'If Targeted'].every((t) => p.labels.includes(t)))
    if (g?.labels.includes('Innate')) {
      assert(!g.labels.some((l) => l.endsWith(' Free') || l.startsWith('Cooldown')))
      innate++
    }
  }
  assert.equal(eligible, 500)
  stats.push({ tier, points, eligible, innate })
}
console.table(stats)
let starts = 0
for (let i = 0; i < 200; i++)
  for (const choice of [0, 1, 2]) {
    const b = generateBuild(i, choice)
    if (b.skills.some((p) => p.labels.includes('Innate') && p.labels.includes('Defend'))) starts++
  }
console.log('Starter Builds with Innate Defend', starts, 'of 600')
const menus = []
for (const skill of [{ name: 'Iron Gate' }, { name: 'Lock the Gate', independent: 'Latch' }]) {
  for (const bp of [100, 125, 150, 175, 200]) {
    const b = journey(196, 2).party.build
    const kit = skill.independent ? b.independent[0] : b
    const i = kit.skills.findIndex((p) => p.name === skill.name)
    kit.skills[i] = compile(skill.name, bp, kit.skills[i].bindings, {
      independent: !!skill.independent,
      context: b.skills.reduce(extend, {}),
    })
    const state = party(b, 0)
    const p = item(state, skill)
    let offers = 0
    for (let index = 1; index <= n; index++) {
      const s = stepParty(
        {
          ...state,
          live: true,
          rng: Math.imul(index, 0x9e3779b9) >>> 0,
          phase: 'improve',
          marks: [skill],
        },
        { type: 'improve', skill }
      )
      const { choices, exchanges, gain } = s.pending
      assert.equal(new Set(choices.map((t) => labelOf(t))).size, 3)
      for (const [add, t] of choices.entries()) {
        const remove = exchanges?.[add] ?? undefined
        const next = item(stepParty(s, { type: 'upgrade', add, remove }), skill)
        assert(!(next.labels.includes('Any') && next.labels.some((l) => /^[0-4]$/.test(l))))
        if (t.id !== 'unique.innate') continue
        assert.equal(p.labels[remove], '1 Free')
        assert(next.labels.includes('Innate') && !next.labels.includes('1 Free'))
        assert.equal(next.total, p.total + gain - 25)
        assert.throws(() => stepParty(s, { type: 'upgrade', add }), /exchange/)
        offers++
      }
    }
    menus.push({ skill: skill.name, bp, n, offers, rate: (100 * offers) / n })
  }
}
console.table(menus)

// Check both Reward routes, including timing variants of the same Warden.
// Their names must differ even when [1 Free] and [Innate] cost different BP.
const owner = journey(196, 2).party
const prizes = []
for (const tier of ['Basic Foe', 'Basic Elite', 'Basic Boss', 'Heroic Elite', 'Heroic Boss']) {
  const row = { tier, pairs: 0, innate: 0, guards: 0, mantles: 0 }
  for (let seed = 0; seed < 300; seed++) {
    const table = { ...drop(seed, 1, tier), kind: 'Independent' }
    const first = bonus(owner, table),
      second = otherBonus(owner, table, first)
    assert(second)
    assert.notEqual(first.independent.skills[0].name, second.independent.skills[0].name)
    row.pairs++
    for (const a of [first, second]) {
      const p = a.independent.skills[0]
      if (p.labels.includes('Defend')) row.guards++
      if (p.labels.includes('Innate')) {
        row.innate++
        assert(!p.labels.includes('1 Free'))
        stepParty(owner, a)
      }
    }
    const p = bonus(owner, { ...table, kind: 'Skill' })
    if (p.skill.name.endsWith(' Mantle') && p.skill.fn === 'Passive') {
      row.mantles++
      assert(p.skill.labels.includes('Hidden'))
      stepParty(owner, p)
    }
  }
  prizes.push(row)
}
console.table(prizes)
const tools = {}
for (let seed = 0; seed < 3000; seed++) {
  const p = stock(seed, 1, false).find(({ skill }) => skill.name === 'Tideglass Buckler')?.skill
  if (!p) continue
  const row = (tools[p.points] ??= { count: 0, innate: 0 })
  row.count++
  if (p.labels.includes('Innate')) {
    assert(!p.labels.some((l) => l.endsWith(' Free') || l.startsWith('Cooldown')))
    row.innate++
  }
}
console.table(tools)

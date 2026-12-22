import { draft, assembleStarter } from '../../src/rules/starters.ts'
import { enemyPackages } from '../../src/rules/creation.ts'
import { stream } from '../../src/rules/construction.ts'
import { party } from '../../src/rules/party.ts'
import { bonus, otherBonus } from '../../src/journey/goods.ts'
import assert from 'node:assert/strict'
const mode = process.argv.includes('--adaptive')
  ? 'adaptive'
  : process.argv.includes('--previous')
    ? true
    : 'varied'
const sample = {},
  exposure = {},
  byTier = {},
  byPlan = {}
let pair = 0,
  double = 0
const players = [
  'Drum Major',
  'Rope Maker',
  'Sun Shepherd',
  'Bone Piper',
  'Reef Keeper',
  'Beacon Keeper',
  'Lock Warden',
  'Reed Piper',
]
const s = stream(400025)
const sets = {}
function collect(key, data) {
  const to = (sets[key] ??= {
    n: 0,
    core: new Set(),
    role: new Set(),
    reaction: new Set(),
    bodyreac: new Set(),
    priced: new Set(),
    flaw: new Set(),
    combo: new Set(),
    simple: new Set(),
    style: new Set(),
    tagTypes: new Set(),
  })
  to.n++
  for (const [k, v] of Object.entries(data)) to[k].add(JSON.stringify(v))
}
function add(key, body, sk, flaws, note) {
  const role = sk.name.replace(/ \d+$/, '')
  const reaction = sk.labels
    .map((label, i) => {
      const id = sk.bindings[i].id
      if (id === 'bane.compel-x') return 'Compel X'
      if (id === 'boon.z-boon') return 'Named Boon'
      return label
    })
    .sort()
  const bodyreac = [body.labels, reaction]
  const flaw = flaws
    .map((f) => [f.magnitude, f.labels.slice(1).map((l) => l.replace(sk.name, 'SelfSkill'))])
    .sort()
  const style = reaction
    .map((t) =>
      t
        .replace(
          /^On (Fire|Cold|Electric|Psychic|Void|Radiant|Acid|Bludgeoning|Slashing|Piercing)$/,
          'On X'
        )
        .replace(/^[0-9]+ Charges$/, 'N Charges')
    )
    .sort()
  const tagTypes = sk.bindings.map((t) => t.id).sort()
  const data = {
    core: tagTypes
      .filter(
        (id) =>
          !id.startsWith('range.') &&
          !['restriction.charges', 'restriction.cooldown-1', 'restriction.cooldown-2'].includes(id)
      )
      .map((id) => (id.startsWith('damage.') ? 'damage' : id)),
    role,
    reaction,
    bodyreac,
    priced: [bodyreac, sk.total],
    flaw,
    combo: [bodyreac, flaw],
    simple: [reaction, flaw],
    style,
    tagTypes,
  }
  for (const i of [key, 'all']) collect(i, data)
  const own = body.bindings.find((t) => t.id === 'independent.autonomous-n')?.n ?? 0
  assert.equal(!!own, body.labels.includes('Self-Directed'))
  const measure = (o) => {
    o.n++
    o[own]++
  }
  const entry = () => ({ n: 0, 0: 0, 1: 0, 2: 0 })
  measure((exposure[key] ??= entry()))
  if (key === 'starter') measure((byPlan[note.plan] ??= entry()))
  else measure((byTier[note.tier] ??= entry()))
  const slot = key === 'starter' ? note.plan + ' • ' + role : role + (own === 2 ? ' II' : '')
  const take = sample[slot]
  if (!take || take.points > body.points)
    sample[slot] = {
      key,
      role,
      own,
      ...note,
      body: body.name,
      bodyTags: body.labels,
      bodyTotal: body.total,
      points: body.points,
      skill: sk.labels,
      total: sk.total,
      flaws: flaws.map((p) => [p.name, p.points, p.magnitude, ...p.labels.slice(1)]),
    }
  return !!own
}
const desired = 12000
let ct = 0
let owners = []
for (let i = 1; ct < desired || owners.length < 1000; i++) {
  const seed = Math.imul(0x9e3779b9, i) >>> 0
  const cards = draft(seed)
  if (owners.length < 1000) {
    const b = assembleStarter(cards[i % 3], seed, false, mode)
    const p = party(b, seed)
    Object.assign(p, {
      live: true,
      partners: mode,
      mandatoryTags: true,
      variedFlaws: true,
      expandedTags: true,
    })
    owners.push(p)
  }
  for (const card of cards)
    if (players.includes(card.plan)) {
      const b = assembleStarter(card, seed, false, mode)
      const c = b.independent[0]
      add(
        'starter',
        b.skills.find((a) => a.fn === 'Independent'),
        c.skills[0],
        c.flaws,
        { plan: card.plan, seed, choice: cards.indexOf(card) }
      )
      ct++
    }
}

for (let i = 0; i < 6000; i++) {
  const p = s.pick(owners)
  const m = { tier: enemyPackages[i % 12], seed: s.draw(2 ** 32), kind: 'Independent', relief: false }
  const a = bonus(p, m),
    b = otherBonus(p, m, a)
  const matches = [a, b].filter((v, i) =>
    add('reward', v.skill, v.independent.skills[0], v.independent.flaws, {
      tier: m.tier,
      plan: draft(p.build.seed)[(owners.indexOf(p) + 1) % 3].plan,
      seed: p.build.seed,
      choice: (owners.indexOf(p) + 1) % 3,
      ticket: m.seed,
      alternate: !!i,
    })
  )
  if (matches.length) pair++
  if (matches.length === 2) double++
}
const results = Object.fromEntries(
  Object.entries(sets).map(([key, s]) => [
    key,
    Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.size ?? v])),
  ])
)
console.log(
  JSON.stringify({ results, exposure, byPlan, byTier, pair, double, sample: Object.values(sample) })
)

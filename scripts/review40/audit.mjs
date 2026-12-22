// SRD Independent Skills, Flaw Rules, Changes to Skills. Adjudicated Crawl budgets.
import assert from 'node:assert/strict'
import { pool } from '../review36/pairs.mjs'
import { assembleStarter } from '../../src/rules/starters.ts'
import { party, stepParty, relieve } from '../../src/rules/party.ts'
import { bonus, otherBonus, drop } from '../../src/journey/goods.ts'
import { enemyPackages, budget } from '../../src/rules/creation.ts'
import { stream } from '../../src/rules/construction.ts'
import { quote } from '../../src/rules/library.ts'
import { funding } from '../../src/rules/packages.ts'
import { rollEffects } from '../../src/rules/conditions.ts'
import { refresh } from '../../src/rules/runtime.ts'
import { hasDamagePlan } from '../../src/rules/buildPolicy.ts'
import { recovery } from '../../src/dungeon/downtime.ts'
import { rival } from '../../src/encounters/situations.ts'
import { members } from '../../src/rules/combat.ts'
import { partnerOptions } from '../../src/rules/partnerRoles.ts'
const adaptive = process.argv.includes('--adaptive')
const varied = adaptive || process.argv.includes('--varied')
const mode = adaptive ? 'adaptive' : varied ? 'varied' : true
const cases = pool(8).pc,
  rng = stream(400004)
const summary = {},
  samples = [],
  inc = (o, k) => (o[k] = (o[k] ?? 0) + 1)
const sum = (ps) => ps.reduce((a, p) => a + p.points, 0)
const pick = () => rng.draw(2 ** 32)
function inspect(s, key, points, modern, meta) {
  const c = s.build.independent.at(-1),
    u = s.field.at(-1),
    owner = s.field[0],
    p = c.skills[0]
  assert.equal(u.body.name, c.ownerSkill)
  assert.equal(c.skills.length, 1)
  assert.equal(sum(c.flaws), points)
  assert.equal(u.body.points, points)
  assert.equal(sum(c.skills), points)
  if (varied && u.body.labels.includes('Self-Directed')) {
    assert(p.fn === 'Action' && u.body.labels.some((l) => l.startsWith('Autonomous ')))
    assert.equal(recovery(p), p.labels.includes('Recover'))
  } else {
    assert(!recovery(p))
    assert(p.labels.includes('1 Free') || p.labels.includes('Innate'))
  }
  const data = (summary[key] ??= {
    n: 0,
    count: {},
    kinds: {},
    roles: {},
    m: {},
    shapes: new Set(),
    patterns: new Set(),
    opening: 0,
    short: 0,
    shared: 0,
    min: 999,
    max: 0,
  })
  data.n++
  inc(data.count, c.flaws.length)
  inc(data.roles, p.name)
  const triggers = p.bindings.filter((t) => t.id === 'trigger.on-x')
  for (const t of triggers) {
    const shots = s.build.skills.filter(
      (q) =>
        q.fn === 'Action' &&
        q.labels.includes('Attack') &&
        q.labels.includes(t.x) &&
        !q.labels.some((l) => ['Unreactable', 'Shared Only'].includes(l))
    )
    if (!shots.length) data.opening++
    if (
      (p.labels.includes('Support') || (varied && p.labels.includes('Recipient Only'))) &&
      !p.labels.includes('Any') &&
      !(
        adaptive &&
        u.body.labels.includes('Stationary') &&
        u.body.labels.includes('Detached') &&
        p.labels.includes('2')
      ) &&
      shots.some(
        (q) =>
          q.labels.includes('Any') ||
          [0, 1, 2, 3, 4].some((n) => q.labels.includes(String(n)) && !p.labels.includes(String(n)))
      )
    )
      data.short++
  }
  if (modern) {
    assert.equal(data.opening + data.short, 0)
    if (!varied) assert(!p.labels.includes('Attack'))
    assert.equal(p.fn, u.body.labels.includes('Self-Directed') ? 'Action' : 'Reaction')
  }
  const mods = c.flaws.map((f) =>
    f.bindings.slice(1).map((b) => [b.id, b.n, b.x === p.name ? 'own' : b.x])
  )
  data.shapes.add(JSON.stringify(mods.map((m) => m.map((t) => t[0])).sort()))
  data.patterns.add(JSON.stringify(mods.map((m, i) => [c.flaws[i].magnitude, m]).sort()))
  const seen = new Set()
  for (const f of c.flaws) {
    assert.equal(f.points, f.magnitude * 5 + f.bindings.reduce((n, b) => n + quote(b), 0))
    assert.equal(f.remainder, 0)
    assert(!owner.catalog.some((i) => i.purchase.name === f.name))
    assert(u.catalog.some((i) => !i.inherited && i.purchase.name === f.name))
    assert(!seen.has(f.labels.at(-1)))
    seen.add(f.labels.at(-1))
    for (const b of f.bindings.slice(1)) {
      inc(data.kinds, b.id)
      if (b.id.startsWith('flaw.n-')) assert.equal(f.magnitude, 5)
      if (b.id.startsWith('flaw.n-when-x')) assert.equal(b.x, p.name)
    }
    data.min = Math.min(data.min, f.magnitude)
    data.max = Math.max(data.max, f.magnitude)
    inc(
      data.m,
      f.magnitude <= 7 ? '5–7' : f.magnitude <= 12 ? '8–12' : f.magnitude <= 19 ? '13–19' : '20+'
    )
    if (modern) assert(f.magnitude <= 19 && f.magnitude >= 5)
  }
  if (modern) {
    const kit = u.catalog.filter((q) => q.inherited).map((q) => q.purchase.name)
    assert.deepEqual(
      kit,
      s.build.skills
        .filter((t) => t.labels.includes('Shared') || t.labels.includes('Shared Only'))
        .map((q) => q.name)
    )
    if (kit.length) data.shared++
    const copy = structuredClone(u)
    const effect = () => rollEffects(copy.conditions, [p.name, ...p.labels], true)
    const before = effect()
    for (let j = 0; j < 3; j++) {
      copy.damage += 1
      refresh(copy, [{ type: 'receive', kind: 'Damage', labels: ['Fire'], success: true }])
      refresh(copy, [{ type: 'use', labels: [p.name, ...p.labels] }])
      refresh(copy, [{ type: 'resolve', labels: [p.name, ...p.labels], success: true }])
      if (adaptive) {
        refresh(copy, [{ type: 'resolve', labels: [p.name, ...p.labels], success: false }])
        refresh(copy, [{ type: 'receive', kind: 'Bane', labels: ['Blind'], success: true }])
      }
      assert.deepEqual(effect(), before)
    }
    for (const f of c.flaws) {
      const g = f.bindings.find((t) => t.id.startsWith('flaw.n-'))
      const cond = copy.conditions.find((z) => z.origin === f.name)
      const matched = g?.id !== 'flaw.n-on-x' || g.x === 'Fire'
      assert.equal(cond.magnitude, f.magnitude + (matched ? (g?.n ?? 0) : 0) * 3)
      if (!adaptive || g) assert(!cond.inactive)
    }
    const attack = s.build.skills.find((q) => q.fn === 'Action' && q.labels.includes('Attack'))
    samples.push({
      key,
      shared: kit,
      shot: [attack.name, ...attack.labels],
      health: u.threshold,
      boost: before.delta,
      advantage: !!before.fortune.length,
      role: p.name,
      points,
      ...meta,
      body: u.body.name,
      labels: u.body.labels,
      skill: p.labels,
      total: p.total,
      flaws: c.flaws.map((f) => [f.name, f.points, f.magnitude, ...f.labels.slice(1)]),
    })
  }
}
let solo = 0,
  trained = 0,
  fused = 0,
  grants = 0,
  twins = 0,
  followups = 0
const job = (p) => ['Support', 'Defend', 'Recover'].find((label) => p.labels.includes(label))
for (const [plan, group] of cases) {
  for (const { card, seed, choice } of group) {
    const b = assembleStarter(card, seed, false, false),
      v = assembleStarter(card, seed, false, mode)
    if (!v.independent.length) {
      assert.deepEqual(v, b)
      solo++
      continue
    }
    if (varied) {
      const purchases = (build) =>
        build.skills.map((p) => [p.name, p.fn, p.points, p.fn === 'Independent' ? undefined : p.cost])
      assert.deepEqual(purchases(b), purchases(v))
    } else assert.deepEqual(b.skills, v.skills)
    assert.deepEqual(b.universal, v.universal)
    assert(hasDamagePlan(v, 'player'))
    const ledger = funding('Flexible Basic', v)
    assert.equal(ledger.left.general + ledger.left.earned + Object.values(ledger.unused)[0], 0)
    assert.equal(ledger.spent.at(-1).independent, 100)
    assert.deepEqual(assembleStarter(card, seed, false, mode), v)
    inspect(party(b, seed), 'originalStarts', 100, false)
    const s = {
      ...party(v, seed),
      live: true,
      partners: mode,
      mandatoryTags: true,
      expandedTags: true,
      variedFlaws: true,
    }
    inspect(s, 'starts', 100, true, { plan, seed, choice })
    const child = v.independent[0],
      name = child.ownerSkill
    assert.throws(() => relieve(s, child.flaws[0].name, true))
    const skill = { independent: name, name: child.skills[0].name }
    const training = stepParty(s, { type: 'training', train: [skill] })
    const upgrade = stepParty(training, { type: 'improve', skill })
    const finish = stepParty(upgrade, {
      type: 'upgrade',
      add: 0,
      remove: upgrade.pending.exchanges?.[0] ?? undefined,
    })
    assert.deepEqual(finish.build.independent[0].flaws, child.flaws)
    assert.deepEqual(finish.build.skills, s.build.skills)
    trained++
    const table = { tier: 'Basic Foe', seed: pick(), kind: 'Independent', relief: false }
    const newBody = bonus(s, table)
    const next = stepParty(s, newBody)
    const cmd = {
      type: 'fuse',
      primary: { name },
      secondary: { name: newBody.skill.name },
      pairs: [{ primary: skill.name, secondary: newBody.independent.skills[0].name }],
    }
    let joined = stepParty({ ...next, wealth: 100000 }, cmd)
    while (joined.pending) joined = stepParty(joined, { type: 'upgrade' })
    assert.equal(joined.build.independent.length, 1)
    assert.deepEqual(joined.build.independent[0].flaws, child.flaws)
    assert.equal(joined.build.independent[0].skills[0].points, 125)
    fused++
  }
  const { card, seed, choice } = group[0]
  const s = party(assembleStarter(card, seed, false, mode), seed)
  Object.assign(s, {
    live: true,
    partners: mode,
    mandatoryTags: true,
    variedFlaws: true,
    expandedTags: true,
  })
  const old = party(assembleStarter(card, seed, false, false), seed)
  for (const tier of enemyPackages) {
    const table = { tier, seed: pick(), kind: 'Independent', relief: false }
    const bp = budget(tier).limit
    const orig = bonus(old, table)
    inspect(stepParty(old, orig), 'originalRewards', bp, false)
    const a = bonus(s, table),
      b = otherBonus(s, table, a)
    assert(b)
    if (varied) {
      const classify = (gift) => {
        const p = gift.independent.skills[0]
        const el =
          p.bindings.find((t) => t.id === 'trigger.on-x')?.x ??
          s.build.skills
            .find(
              (q) =>
                q.fn === 'Action' &&
                q.labels.includes('Attack') &&
                !q.labels.includes('Unreactable') &&
                !q.labels.includes('Undefendable')
            )
            ?.labels.find((l) =>
              [
                'Fire',
                'Cold',
                'Electric',
                'Slashing',
                'Bludgeoning',
                'Acid',
                'Psychic',
                'Piercing',
                'Void',
                'Radiant',
              ].includes(l)
            ) ??
          'Fire'
        const option = partnerOptions(s.build.skills, table.seed, bp, el, adaptive).find(
          (x) => x.title === p.name.replace(/ \d+$/, '')
        )
        assert(option, p.name + ' on ' + plan)
        return option.job
      }
      assert.notEqual(classify(a), classify(b))
    } else assert.notEqual(job(a.independent.skills[0]), job(b.independent.skills[0]))
    assert.deepEqual(a, bonus(s, table))
    assert.deepEqual(b, otherBonus(s, table, a))
    for (const gift of [a, b]) {
      const v = stepParty(s, gift)
      inspect(v, gift === a ? 'rewards' : 'alternates', bp, true, {
        tier,
        plan,
        seed,
        choice,
        ticket: table.seed,
      })
      const child = v.build.independent.at(-1)
      const t = { ...table, kind: 'Skill', seed: pick() }
      const first = bonus(v, t, child.ownerSkill)
      const second = otherBonus(v, t, first)
      assert(second)
      for (const more of [first, second]) {
        const grown = stepParty(v, more)
        assert.deepEqual(grown.build.skills, v.build.skills)
        assert.deepEqual(grown.build.independent.at(-1).flaws, child.flaws)
        assert.equal(grown.build.independent.at(-1).skills[1].points, bp)
        followups++
      }
      grants++
    }
  }
  if (s.build.independent.length) {
    for (const role of ['Twin Puppeteer', 'Salt Puppeteer'])
      for (const tier of ['Basic Elite', 'Basic Boss']) {
        const e = rival(role, pick(), tier, s.build, 3)
        const [lead, ...minions] = members('enemy0', e, false)
        assert.equal(
          lead.conditions.some((q) => q.origin === 'Salt Thread'),
          role === 'Twin Puppeteer'
        )
        assert(minions.every((u) => u.conditions.some((q) => q.origin === 'Salt Thread')))
        twins++
      }
  }
}
const odds = {}
for (let i = 0; i < 100000; i++) inc(odds, drop(i, 1).kind)
console.log(
  JSON.stringify(
    {
      solo,
      trained,
      fused,
      grants,
      followups,
      twins,
      odds,
      summary,
      samples: process.argv.includes('--summary') ? undefined : samples,
    },
    (_, x) => (x instanceof Set ? x.size : x)
  )
)

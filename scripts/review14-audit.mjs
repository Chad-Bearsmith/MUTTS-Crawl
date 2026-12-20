// Construction and offer probes only. The characters used for proposal checks
// already have their saved BP. Improvement marks below are synthetic.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { writeFileSync } from 'node:fs'
import { high, redundant, clean, context, purchase } from './review14.mjs'
import { doctrine, focus } from './review14-builds.mjs'
import { schedule } from './review12.mjs'
import { load, parties } from './review13.mjs'
import { guard } from './review13-guards.mjs'
import { reactionTarget } from '../src/rules/events.ts'
import { compile, stream } from '../src/rules/construction.ts'
import { generateBuild, draft, plans } from '../src/rules/starters.ts'
import { generateEnemy, enemyPlan } from '../src/rules/enemy.ts'
import { enemyPackages } from '../src/rules/creation.ts'
import { solo, partners, starter, matchups, rival } from '../src/encounters/situations.ts'
import { stepParty } from '../src/rules/party.ts'
import { powerValue, powerBand } from '../src/encounters/scaling.ts'
import { unit } from '../src/rules/runtime.ts'
import { rollEffects } from '../src/rules/conditions.ts'
import { outcome } from '../src/rules/effects.ts'

const [root, out] = process.argv.slice(2)
const report = {}
// SRD 35, Trigger events, Restriction and Range Tags. The response here
// is always directed to the owner. Exercise self, ally and Enemy sources,
// every subset of recipients and two exceptions to the ordinary target list.
const guardTags = ['Reaction', 'On Attack', 'Defend', 'Innate', 'Reactive', 'Self Only']
let cases = 0
for (const source of ['owner', 'ally', 'other'])
  for (let mask = 0; mask < 8; mask++) {
    const targets = ['owner', 'ally', 'other'].filter((_, i) => mask & (1 << i))
    const e = { kind: 'Action', tags: ['Attack'], effects: [], source, targets }
    const accepts = (tags) => reactionTarget(e, tags, 'owner', 'owner')
    assert.equal(accepts(guardTags), accepts([...guardTags, 'If Targeted']))
    assert.equal(accepts(guardTags), source !== 'owner' && targets.includes('owner'))
    cases++
  }
const example = { kind: 'Action', tags: ['Attack'], source: 'other', targets: ['ally'], effects: [] }
for (const [tags, t] of [
  [['Reactive', 'Source Only'], 'other'],
  [['Reactive', 'Dynamic'], 'owner'],
  [['Reactive', 'Target Self'], 'owner'],
]) {
  assert(reactionTarget(example, tags, 'owner', t))
  assert(!reactionTarget(example, [...tags, 'If Targeted'], 'owner', t))
}
report.eventCases = cases
const stone = compile(
  'Stone Guard',
  200,
  [
    'function.reaction',
    'trigger.on-attack',
    'opposition.defend',
    'unique.innate',
    'restriction.reactive',
    'range.self-only',
  ].map((id) => ({ id }))
)
const ash = compile('Ash Mantle', 200, [
  { id: 'function.passive' },
  { id: 'boon.boost-x-universal-or-category', x: 'Defend' },
  { id: 'boon.fortune-x-universal-or-category', x: 'Defend' },
  { id: 'boon.hidden' },
  { id: 'boon.reduce-x', x: 'Fire' },
])
const u = unit(
  { id: 'owner', allied: true, zone: 1, damage: 0, threshold: 300, defeated: false, conditions: [] },
  0,
  [stone, ash]
)
const modifiers = rollEffects(u.conditions, stone.labels, false)
const actual = ['Fire', 'Cold'].map(
  (label) =>
    outcome(
      u.conditions,
      {
        initial: 180,
        critical: false,
        opposition: [105],
        support: [],
        own: false,
        tags: ['Action', 'Attack', label],
      },
      { kind: 'Damage', label }
    ).final
)
assert.deepEqual(
  [
    stone.cost,
    stone.total,
    ash.magnitude,
    stone.total + modifiers.delta,
    modifiers.fortune.length,
    ...actual,
  ],
  [70, 130, 25, 155, 1, 25, 50]
)
report.example = { stone, ash, adjustedTotal: 155, fire: actual[0], cold: actual[1] }
const kit = (b) => [...b.skills, ...b.independent.flatMap((i) => i.skills)]
const names = {}
function audit(b, group) {
  const q = (names[group] ??= { builds: 0, guards: 0, innate: 0, redundant: {}, counters: 0 })
  q.builds++
  for (const p of kit(b)) {
    if (redundant(p)) q.redundant[p.name] = (q.redundant[p.name] ?? 0) + 1
    if (p.labels.includes('Defend')) {
      q.guards++
      q.innate += Number(p.labels.includes('Innate'))
    }
    if (['If Targeted', 'Source Only', 'Reactive'].every((t) => p.labels.includes(t))) q.counters++
  }
}
const examples = new Map(),
  roles = new Map()
for (let seed = 1; seed <= 200; seed++) {
  for (const [i, card] of draft(seed).entries()) {
    const b = generateBuild(seed, i)
    examples.set(card.plan, b)
    audit(b, 'current')
    assert(!kit(b).some(redundant))
  }
}
assert.equal(examples.size, plans.length)
for (const role of [...solo, ...partners]) {
  const b = starter(role, 3)
  audit(b, 'priorStudy')
  examples.set(role, b)
}
for (const b of examples.values())
  for (const tier of ['Basic Foe', 'Basic Elite', 'Basic Boss']) {
    for (const role of matchups(b, tier, 1).roles) {
      if (roles.has(role + '/' + tier)) continue
      const rivalBuild = rival(role, 7, tier, b, 1)
      roles.set(role + '/' + tier, rivalBuild)
      audit(rivalBuild, 'situational')
    }
  }
for (const tier of enemyPackages) {
  for (const draw of schedule(10)) {
    const seed = stream(draw).draw(2 ** 32),
      b = generateEnemy(seed, tier)
    audit(b, tier)
    clean({ player: { skills: [] }, enemies: [{ build: b }] })
    doctrine(b, enemyPlan(seed), tier, true)
    assert(!kit(b).some(redundant))
    audit(b, 'trial ' + tier)
  }
}
report.builds = names
report.journeys = []
const rng = stream(138443)
const menus = []
for (const f of parties(root).filter((f) => f.endsWith('-200.gz'))) {
  const j = load(f),
    owner = j.party,
    b = owner.build
  const before = powerValue(b),
    clone = structuredClone(b)
  const lost = []
  for (const p of clone.skills.filter(
    (p) => p.labels.includes('Attack') && ['Reaction', 'Action'].includes(p.fn)
  )) {
    const after = p.bindings.filter(
      (t) =>
        t.id !== 'unique.unopposable' &&
        !(p.labels.includes('Any') && t.id.startsWith('range.') && t.id !== 'range.any')
    )
    if (p.bindings.length === after.length) continue
    const delta = p.cost - purchase(p, after, context(b)).cost
    const q = compile(p.name, p.points - delta, after, {
      purpose: p.purpose,
      context: context(b),
      uncredited: p.uncredited,
    })
    assert.equal(q.total, p.total)
    lost.push({ name: p.name, delta, tags: p.labels.filter((l) => !q.labels.includes(l)) })
    Object.assign(p, q)
  }
  const r = {
    seed: j.seed,
    priority: j.stats.priority,
    plan: j.stats.player,
    before,
    after: powerValue(clone),
    band: powerBand(clone),
    lost,
  }
  report.journeys.push(r)
  for (const p of b.skills.filter(
    (p) => p.labels.includes('Defend') && !p.labels.includes('No Improvement')
  )) {
    const ref = { name: p.name }
    const free = p.bindings.findIndex((t) => t.id === 'unique.n-free')
    const cd = p.bindings.findIndex((t) => t.id.startsWith('restriction.cooldown'))
    assert(free !== -1)
    if (high(p)) {
      const g = guard(p, context(b))
      const strong = purchase(
        p,
        g.bindings.filter(
          (t) =>
            ![
              'unique.unreducable',
              'unique.unreactable',
              'unique.unerring',
              'unique.unopposable',
            ].includes(t.id)
        ),
        context(b)
      )
      const first = b.skills.find((t) => t.fn === 'Action' && t.labels.includes('Attack'))
      const a = focus(structuredClone(b))
      const reach = focus(structuredClone(b), true)
      assert.equal(a.total - reach.total, 50)
      r.comparison = {
        defend: p.name,
        points: p.points,
        old: p.total,
        swap: g.total,
        focused: strong.total,
        attack: first.name,
        oldAttack: first.total,
        pressure: a.total,
        bypass: reach.total,
      }
    }
    for (let n = 0; n < 8; n++) {
      const s = {
        ...owner,
        phase: 'improve',
        marks: [ref],
        rng: rng.draw(2 ** 32),
        live: true,
        wealth: 100,
      }
      const menu = stepParty(s, { type: 'improve', skill: ref })
      const { choices, exchanges } = menu.pending
      assert.equal(choices.length, 3)
      const i = choices.findIndex((t) => t.id === 'unique.innate')
      if (i >= 0) stepParty(menu, { type: 'upgrade', add: i, remove: free })
      const rec = {
        seed: j.seed,
        priority: j.stats.priority,
        skill: p.name,
        high: high(p),
        cd: cd >= 0,
        offered: i >= 0,
        required: i >= 0 && exchanges?.[i] === free,
      }
      menus.push(rec)
      if (!high(p)) continue
      // Try both paths from the same mark. The staged path drops one optional
      // effect per Improvement until it can afford the trade at the old Total.
      function improveAgain(before, remove) {
        const after = stepParty(before, { type: 'upgrade', remove })
        return stepParty({ ...after, phase: 'improve', marks: [ref] }, { type: 'improve', skill: ref })
      }
      function offer(next) {
        next = structuredClone(next)
        const current = next.build.skills.find((t) => t.name === p.name)
        const from = current.bindings.findIndex((t) => t.id === 'unique.n-free')
        assert(from >= 0)
        const index = next.pending.choices.findIndex((t) => t.id === 'unique.innate')
        const pick = index >= 0 ? index : 0
        next.pending.choices[pick] = { id: 'unique.innate' }
        next.pending.exchanges ??= [null, null, null]
        next.pending.exchanges[pick] = from
        assert.equal(new Set(next.pending.choices.map((t) => JSON.stringify(t))).size, 3)
        for (let add = 0; add < 3; add++)
          stepParty(next, { type: 'upgrade', add, remove: next.pending.exchanges[add] ?? undefined })
        stepParty(next, { type: 'upgrade' })
        const upgraded = stepParty(next, { type: 'upgrade', add: pick, remove: from }).build.skills.find(
          (t) => t.name === p.name
        )
        assert(
          upgraded.labels.includes('Innate') &&
            !upgraded.labels.some((l) => l.includes('Cooldown') || l.endsWith(' Free'))
        )
        return upgraded
      }
      const fast = offer(cd >= 0 ? improveAgain(menu, cd) : menu)
      let planned = menu
      const cuts = []
      for (const id of [
        'unique.unopposable',
        'unique.unreactable',
        'unique.unreducable',
        'unique.unerring',
      ]) {
        const q = planned.build.skills.find((t) => t.name === p.name)
        if (q.total >= p.total + 25 + (cd >= 0 ? 10 : 0)) break
        const cut = q.bindings.findIndex((t) => t.id === id)
        if (cut === -1) continue
        cuts.push(q.labels[cut])
        planned = improveAgain(planned, cut)
      }
      const lock = planned.build.skills
        .find((t) => t.name === p.name)
        .bindings.findIndex((t) => t.id.startsWith('restriction.cooldown'))
      if (lock >= 0) planned = improveAgain(planned, lock)
      const deliberate = offer(planned)
      assert(deliberate.total >= p.total)
      Object.assign(rec, {
        // Each mark may add BP. Also compare the two finished Tag lists at
        // the starting BP so extra rolls cannot explain their difference.
        originalBP: p.points,
        fastGain: fast.points - p.points,
        stagedGain: deliberate.points - p.points,
        fastFixed: purchase(p, fast.bindings, context(b)).total,
        stagedFixed: purchase(p, deliberate.bindings, context(b)).total,
        after: fast.total,
        before: p.total,
        steps: cd < 0 ? 1 : 2,
        cuts: cuts.join(' + '),
        staged: deliberate.total,
        stagedSteps: cuts.length + (cd < 0 ? 1 : 2),
      })
    }
  }
}
assert.equal(menus.length, 240)
report.menus = menus
writeFileSync(join(out, 'audit.json'), JSON.stringify(report))
console.log(names)
console.log(
  'Player plans',
  examples.size - partners.length - solo.length,
  'rival/tier pairs',
  roles.size,
  'menus',
  menus.length
)

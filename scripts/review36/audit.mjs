// SRD Flaw Rules, Enemy Rules, Independent Skills and Crawl designer decisions.
import assert from 'node:assert/strict'
import { tags, lookup } from '../../src/rules/library.ts'
import { enemyPackages, budget } from '../../src/rules/creation.ts'
import { generateEnemy } from '../../src/rules/enemy.ts'
import { assembleStarter } from '../../src/rules/starters.ts'
import { funding } from '../../src/rules/packages.ts'
import { stream } from '../../src/rules/construction.ts'
import { prize } from '../../src/journey/prizes.ts'
import { party, relieve, takeConsequence } from '../../src/rules/party.ts'
import { consequence } from '../../src/rules/combat.ts'
import { rollEffects } from '../../src/rules/conditions.ts'
import { contexts } from '../review22/audit.mjs'
import { rival } from '../../src/encounters/situations.ts'
import { pool, attacks } from './pairs.mjs'
const rng = stream(36001)
const { pc, en } = pool()
const inc = (o, k, v = 1) => (o[k] = (o[k] ?? 0) + v)
const sum = (ps) => ps.reduce((s, x) => s + x.points, 0)
const modifiers = {},
  banes = {},
  entries = {},
  references = {}
function record(path, fs) {
  for (const f of fs) {
    assert.equal(f.fn, 'Flaw')
    assert.equal(f.remainder, 0)
    inc(entries, path)
    for (const t of f.bindings) {
      let k = lookup(t.id).category
      if (k === 'Flaw' || k === 'Bane') inc(((k === 'Flaw' ? modifiers : banes)[path] ??= {}), t.id)
      if (t.x) inc((references[path] ??= {}), t.x)
    }
  }
}
const tiers = []
for (const tier of enemyPackages) {
  const shapes = new Set(),
    concrete = new Set(),
    counts = {},
    remainders = {},
    growth = new Set()
  let fp = 0,
    typed = 0,
    links = 0,
    growing = 0
  for (const seed of [...en.values()].flat()) {
    const e = generateEnemy(seed, tier)
    const fs = e.skills.filter((p) => p.fn === 'Flaw')
    assert.equal(sum(fs), budget(tier).flaws)
    const { left } = funding(tier, e)
    assert.equal(left.earned + left.general, 0)
    record('standard', fs)
    fp += sum(fs)
    inc(counts, fs.length)
    for (const f of fs) {
      const t = f.bindings.find((t) => t.id === 'bane.amplify-x')
      if (t) typed += f.points
      if (f.bindings.some((b) => b.x && e.skills.some((p) => p.fn !== 'Flaw' && p.name === b.x))) links++
      const g = f.bindings.find((t) => t.id.startsWith('flaw.n-'))
      if (g) {
        growth.add(g.n)
        assert(f.magnitude <= 5)
        growing += f.points
      } else if (tier !== 'Basic Foe') inc(remainders, f.name)
    }
    shapes.add(
      fs
        .map((f) =>
          f.bindings
            .map((t) => t.id)
            .sort()
            .join('.')
        )
        .sort()
        .join('/')
    )
    concrete.add(
      fs
        .map((f) => f.points + f.labels.join('.'))
        .sort()
        .join('/')
    )
  }
  tiers.push({
    tier,
    fp: budget(tier).flaws,
    shapes: shapes.size,
    concrete: concrete.size,
    counts,
    growth: [...growth].sort(),
    typed: typed / fp,
    growing: growing / fp,
    links,
    remainders,
  })
}
const specials = {}
for (const { role, player, tier } of contexts()) {
  for (let n = 0; n < 8; n++) {
    const b = rival(role, rng.draw(2 ** 32), tier, player, 3)
    const fs = b.skills.filter((p) => p.fn === 'Flaw')
    record('specialist', fs)
    for (const child of b.independent) record('specialistChild', child.flaws)
    assert.equal(sum(fs), budget(tier).flaws)
    specials[role + ' / ' + tier] = fs.map(
      (p) => p.points + ' ' + p.name + ' ' + p.magnitude + ' ' + p.labels.slice(1).join(' · ')
    )
  }
}
const newChildren = {},
  childTypes = {},
  bodyCount = {},
  targets = {},
  frailty = {},
  invalid = [],
  hits = {},
  costs = {}
let fresh = 0,
  armed = 0,
  combos = 0,
  named = 0,
  sole = 0,
  onlyDefend = 0,
  twice = 0,
  ineffective = 0,
  incident
for (const [plan, list] of pc)
  for (const [idx, { seed, card, choice }] of list.entries()) {
    const b = assembleStarter(card, seed),
      state = party(b, seed)
    const a = attacks(b)
    fresh++
    if (a.bane) armed++
    inc(hits, a.elements.size)
    assert(!b.skills.some((p) => p.fn === 'Flaw'))
    for (const child of b.independent) {
      record('starterChild', child.flaws)
      inc(childTypes, plan)
      assert.equal(sum(child.flaws), 100)
    }
    if (!idx)
      for (const tier of enemyPackages) {
        const points = budget(tier).limit
        const r = prize(state, rng.draw(2 ** 32), points, true)
        const child = r.independent
        assert.equal(sum(child.flaws), points)
        record('rewardChild', child.flaws)
        inc(bodyCount, child.flaws.length)
        for (const f of child.flaws) inc(frailty, f.magnitude)
        inc(newChildren, child.skills[0].fn)
      }
    const u = state.field[0]
    const skillList = b.skills.filter((p) => ['Reaction', 'Action'].includes(p.fn))
    for (let k = 0; k < 8; k++) {
      const key = rng.draw(2 ** 32)
      const f = consequence(u, key)
      assert.equal(f.points, 55)
      record('personal', [f])
      const name = f.bindings.find((t) => t.id === 'flaw-bane.hinder-x')?.x
      const p = skillList.find((s) => s.name === name)
      inc(targets, p?.fn ?? 'fallback')
      if (p?.labels.includes('Unerring')) invalid.push({ plan, seed, choice, key, name })
      if (
        p?.labels.includes('Attack') &&
        skillList.filter((q) => q.labels.includes('Attack')).length === 1
      )
        sole++
      if (
        p?.labels.includes('Defend') &&
        skillList.filter((q) => q.labels.includes('Defend')).length === 1
      )
        onlyDefend++
      if (p) named++
      if (k === 0) {
        const s = structuredClone(state)
        takeConsequence(s, f)
        const second = consequence(s.field[0], rng.draw(2 ** 32))
        takeConsequence(s, second)
        combos++
        if (second.bindings.some((t) => t.x === name && name)) {
          twice++
          const weak = relieve(s, f.name, true)
          const penalty = (x) => rollEffects(x.field[0].conditions, [name], true).delta
          if (penalty(s) === penalty(weak)) ineffective++
          incident ??= {
            plan,
            name,
            key,
            seed,
            choice,
            before: penalty(s),
            after: penalty(weak),
            one: penalty(relieve(s, f.name)),
            clean: penalty(state),
          }
        }
      }
    }
  }
function coverage(cat, paths) {
  const lib = tags.filter((t) => t.contexts.includes('Flaw') && t.category === cat)
  const all = [...new Set(Object.values(paths).flatMap((v) => Object.keys(v)))]
  return { lib: lib.length, used: all, unused: lib.filter((t) => !all.includes(t.id)).map((t) => t.id) }
}
console.log(
  JSON.stringify(
    {
      tiers,
      entries,
      modifiers,
      banes,
      specials,
      starter: { fresh, armed, hits, childTypes },
      rewards: { bodyCount, newChildren, frailty },
      personal: {
        targets,
        named,
        sole,
        onlyDefend,
        combos,
        twice,
        ineffective,
        incident,
        invalid: invalid.length,
      },
      mods: coverage('Flaw', modifiers),
      effects: coverage('Bane', banes),
    },
    null,
    2
  )
)

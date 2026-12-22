// Local Review 46. No UI, downloads or access to player save storage.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import starters from './starters.json' with { type: 'json' }
import { stock, price, resale } from '../../src/journey/goods.ts'
import { townSeed } from '../../src/world/region.ts'
import { restock, townOffers, fixedCompanion } from '../../src/journey/market.ts'
import { asEquipment, linkedTool } from '../../src/journey/merchandise.ts'
import { generateBuild } from '../../src/rules/starters.ts'
import { powerValue } from '../../src/encounters/scaling.ts'
import { allowedInCrawl } from '../../src/rules/bindings.ts'
import { lookup, tags } from '../../src/rules/library.ts'
import { stepParty, party } from '../../src/rules/party.ts'

const dir = process.argv[2] ?? '.artifacts/review46'
mkdirSync(dir, { recursive: true })
const signatures = new Set(),
  fixedKits = new Set(),
  fixedStarters = new Set()
const groups = {},
  observed = new Map(),
  examples = [],
  totals = {
    shelves: 0,
    bought: 0,
    sold: 0,
    transfers: 0,
    portables: 0,
    body: 0,
    partners: 0,
    linked: 0,
    unweave: 0,
  },
  problems = []
const kinds = ['Charm', 'Tonic', 'Tool']
function count(b, kind) {
  const usage = observed.get(b.id) ?? new Set()
  usage.add(kind)
  observed.set(b.id, usage)
  if (typeof b.x === 'object') count(b.x, kind)
}
function fingerprint(p, family) {
  function key(b) {
    if (!family) return JSON.stringify(b)
    if (lookup(b.id).category === 'Damage') return 'damage'
    return [
      b.id,
      typeof b.x === 'object'
        ? key(b.x)
        : b.id.endsWith('damage-bane-boon') || b.id.includes('attached-to')
          ? ''
          : b.x,
    ].join('/')
  }
  return p.bindings.map(key).sort().join('|')
}
function trial(s, o, label) {
  const name = o.skill.name
  try {
    const p = powerValue(s.build)
    const b = stepParty(s, { type: 'buyEquipment', ...o })
    assert.equal(s.wealth - b.wealth, o.price)
    assert.equal(powerValue(b.build), p)
    totals.bought++
    const ref = { name }
    const cost = resale(b, ref).price
    assert.equal(cost, Math.ceil(o.price / 4))
    const after = stepParty(b, { type: 'sell', skill: ref, price: cost })
    assert.equal(powerValue(after.build), p)
    assert.deepEqual(after.build, s.build)
    totals.sold++
    if (!o.independent && s.field[1]) {
      const moved = stepParty(b, { type: 'transfer', from: 'player', to: s.field[1].id, name })
      assert.equal(powerValue(moved.build), p)
      const back = stepParty(moved, { type: 'transfer', from: s.field[1].id, to: 'player', name })
      assert.equal(powerValue(back.build), p)
      totals.transfers++
    }
  } catch (e) {
    problems.push([label, name, e.message.slice(0, 110)])
  }
}
assert.equal(new Set(starters.map((t) => t.plan)).size, 64)
for (const { seed, choice, plan } of starters) {
  const build = generateBuild(seed, choice),
    s = party(build, seed, 1000)
  const snapshot = restock(s, 0)
  const start = powerValue(build)
  assert.equal(start, 100)
  for (const p of build.skills) {
    if (p.fn === 'Independent') {
      totals.body++
      continue
    }
    try {
      const as = asEquipment(
        p,
        p.name,
        p.points,
        build.skills.filter((q) => q !== p)
      )
      assert.equal(as.cost, p.cost - 5)
      if (p.total !== undefined) assert.equal(as.total, p.total + 5)
      else assert.equal(as.magnitude, p.magnitude + 1)
      totals.portables++
    } catch (e) {
      problems.push([plan, 'wrap ' + p.name, e.message.slice(0, 140)])
    }
  }
  for (const bp of [100, 125, 150])
    trial(s, fixedCompanion((seed ^ bp) >>> 0, bp, true, build.skills), plan)
  for (let k = 0; k < 4; k++) trial(s, linkedTool(k, k % 2 === 0), plan)
  for (let t = 0; t < 16; t++) {
    const last = {},
      mill = !!(t % 2),
      salt = townSeed(seed, t, true)
    for (let cycle = 0; cycle < 8; cycle++) {
      const snap = { ...snapshot, cycle }
      const a = stock(salt, cycle, mill, snap, true),
        b = townOffers(salt, mill, snap, true)
      assert.deepEqual(
        a.map((w) => w.price),
        b.map((w) => w.price)
      )
      assert.equal(a[2].skill.name === 'Unweave', b[2].skill.name === 'Unweave')
      if (b[2].independent) {
        totals.partners++
        fixedStarters.add(plan)
        const partner = b[2].independent
        signatures.add(partner.skills[0].name.replace(/ \d+$/, ''))
        fixedKits.add([b[2].skill, ...partner.skills].map((p) => fingerprint(p, false)).join(';'))
        assert.equal(
          partner.flaws.reduce((n, f) => n + f.points, 0),
          b[2].skill.points
        )
      }
      if (b[2].attachments) totals.linked++
      if (b[2].skill.name === 'Unweave') totals.unweave++
      if (mill && b[2].skill.labels.includes('Attack')) assert(b[2].skill.labels.includes('Fire'))
      assert(b[1].skill.bindings.some((q) => q.id === 'reward.uses' && q.n === 5))
      totals.shelves++
      for (const [mode, items] of Object.entries({ prior: a, review: b })) {
        for (const [index, o] of items.entries()) {
          const parts = [o.skill, ...(o.attachments ?? []), ...(o.independent?.skills ?? [])]
          const kind = kinds[index],
            id = mode + ' ' + kind
          const group = (groups[id] ??= {
            names: new Set(),
            bindings: new Set(),
            families: new Set(),
            repeat: 0,
          })
          const fp = parts.map((p) => fingerprint(p, true)).join(';')
          group.names.add(o.skill.name)
          group.bindings.add(parts.map((p) => fingerprint(p, false)).join(';'))
          group.families.add(fp)
          if (fp === last[id]) group.repeat++
          last[id] = fp
          if (mode === 'prior') continue
          assert.equal(
            price(o.skill.points) + (o.attachments ?? []).reduce((n, p) => n + price(p.points), 0),
            o.price
          )
          for (const p of parts) {
            assert(p.labels.includes('No Improvement'))
            for (const tag of p.bindings)
              count(tag, o.independent ? 'Independent' : o.attachments ? 'Linked' : kind)
          }
          for (const p of o.independent?.flaws ?? []) for (const tag of p.bindings) count(tag, 'Flaws')
          if (t < 2 && cycle < 2)
            examples.push({
              plan,
              town: t,
              cycle,
              kind,
              price: o.price,
              items: [...parts, ...(o.independent?.flaws ?? [])].map(
                ({ name, points, labels, total, magnitude, fn }) => ({
                  name,
                  points,
                  labels,
                  total,
                  magnitude,
                  fn,
                })
              ),
            })
          if (t < 2 || o.attachments || o.independent) trial(s, o, plan)
        }
      }
    }
  }
}
const classify = (t) => {
  if (!allowedInCrawl(t.id) || ['bane.control', 'unique.versatile', 'function.universal'].includes(t.id))
    return 'Excluded from generation'
  if (t.id.startsWith('flaw')) return 'Independent Flaw only'
  if (t.id.startsWith('reward')) return 'Ownership or lifetime'
  if (t.id.startsWith('independent') || t.id === 'function.independent') return 'Independent body'
  if (
    [
      'unique.shared',
      'unique.shared-only',
      'restriction.use-n-x',
      'restriction.x-activation',
      'boon.z-boon',
      'bane.z-bane',
      'trigger.on-x',
    ].includes(t.id)
  )
    return 'Verify owner or linked prerequisite'
  return 'Candidate on a legal Skill'
}
const table = tags.map((t) => [
  t.id,
  t.label,
  classify(t),
  [...(observed.get(t.id) ?? [])].join(' / ') || 'Unseen',
])
writeFileSync(dir + '/examples.json', JSON.stringify(examples))
writeFileSync(
  dir + '/tags.csv',
  [['ID', 'Tag', 'Policy', 'Observed in'], ...table]
    .map((r) => r.map((x) => JSON.stringify(x)).join(','))
    .join('\n') + '\n'
)
const tally = Object.fromEntries(
  Object.entries(groups).map(([k, v]) => [k, [v.names.size, v.bindings.size, v.families.size, v.repeat]])
)
const report = {
  totals,
  signatures: signatures.size,
  fixedKits: fixedKits.size,
  fixedStarters: fixedStarters.size,
  tally,
  tags: tags.length,
  observed: observed.size,
  categories: Object.entries(Object.groupBy(table, (r) => r[2])).map(([k, v]) => [
    k,
    v.length,
    v.filter((t) => t.at(-1) !== 'Unseen').length,
  ]),
  problems,
}
writeFileSync(dir + '/audit.json', JSON.stringify(report, null, 2))
console.log({ ...report, problems: problems.length }, problems.slice(0, 6))
assert.equal(problems.length, 0)

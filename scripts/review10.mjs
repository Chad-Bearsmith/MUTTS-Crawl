// Controlled contents, not campaign incidence. Repeat with "prior" for Review 09.
import assert from 'node:assert/strict'
import { journey } from '../src/journey/journey.ts'
import { drop, bonus, item, inventory, otherBonus, stock } from '../src/journey/goods.ts'
import { stepParty } from '../src/rules/party.ts'
import { labelOf } from '../src/rules/bindings.ts'
import { prepare } from '../src/rules/runtime.ts'
import { lookup } from '../src/rules/library.ts'
import { resolveRoll } from '../src/dice.ts'
const prior = process.argv[3] === 'prior',
  size = Number(process.argv[2] ?? 256)
const r = {
  size,
  prior,
  starts: 0,
  alternatives: { Skill: {}, Tag: {}, Independent: {}, recipient: {} },
  shelf: {},
  extraMenus: 0,
  previews: [],
  menus: 0,
  n: [0, 0, 0, 0],
  companionMenus: [0, 0, 0, 0],
  options: 0,
  exchanges: 0,
  allLower: 0,
  below25: 0,
  funded: 0,
  steady: 0,
  recipient: 0,
  partners: {},
  skills: {},
  totals: {},
  gifts: {},
  upgrades: {},
  tags: {},
  visible: [],
  cases: [],
  attacks: 0,
  hits: 0,
}
const inc = (o, k, n = 1) => (o[k] = (o[k] ?? 0) + n)
const value = (p) => p.total ?? p.magnitude
const description = (p) => [p.name, p.labels, value(p)]
function inspect(p, group) {
  const counts = (r.totals[group] ??= { n: 0, min: Infinity, max: 0 })
  counts.n++
  counts.min = Math.min(counts.min, value(p))
  counts.max = Math.max(counts.max, value(p))
}
function menu(s, ref, seed, cohort) {
  const q = item(s, ref)
  const f = stepParty(
    { ...stepParty(s, { type: 'training', train: [ref] }), rng: seed },
    { type: 'improve', skill: ref }
  )
  const list = f.pending.choices
  assert.ok(list.length <= 3)
  assert.equal(new Set(list.map((b) => labelOf(b))).size, list.length)
  if (!cohort) r.companionMenus[list.length]++
  const outputs = list.map((tag, add) => {
    const remove = f.pending.exchanges?.[add] ?? undefined
    const next = stepParty(f, { type: 'upgrade', add, remove })
    const result = item(next, ref)
    assert.ok(result.labels.includes(labelOf(tag)))
    assert.equal(next.rng, f.rng)
    if (cohort) {
      r.options++
      r.exchanges += +(remove !== undefined)
      inc(r.upgrades, labelOf(tag))
    } else inspect(result, 'partner body · ' + labelOf(tag))
    return result
  })
  if (!cohort) return
  if (r.cases.length < 12 && f.pending.exchanges)
    r.cases.push([
      description(q),
      f.pending.gain,
      list.map((b, i) => [labelOf(b), q.labels[f.pending.exchanges[i]], value(outputs[i])]),
    ])
  if (list.some((b) => /^(damage\.|effect\.remove-|boon\.(hidden|reduce-x))/.test(b.id))) r.extraMenus++
  r.menus++
  r.n[list.length]++
  r.allLower += +(outputs.length > 0 && outputs.every((x) => value(x) < value(q)))
  r.below25 += +outputs.some((x) => x.total < 25)
}
for (let k = 0; k < size; k++) {
  const i = Math.imul(k + 1, 0x9e3779b9) >>> 0,
    table = drop(i, 1)
  for (const idx of [0, 1, 2]) {
    const s = journey(i, idx).party
    if (prior) s.priorOffers = true
    r.starts++
    const seed = (table.seed ^ Math.imul(idx, 0x1000007)) >>> 0
    const grant = (kind) => bonus(s, { ...table, kind, seed })
    const a = grant('Skill'),
      p = a.skill
    const after = stepParty(s, a)
    const kind = p.fn === 'Action' ? p.labels[1] : p.fn
    inc(r.skills, kind)
    inspect(p, kind)
    if (p.labels.includes('Attack')) {
      const pc = after.field[0]
      pc.zone = 1
      pc.ap = 2
      const gaps = [1, 2, 3, 4].filter((d) => p.labels.includes(String(d)))
      if (!prior) {
        const earlier = s.build.skills.filter((q) => q.fn === 'Action' && q.labels.includes('Attack'))
        assert.deepEqual(
          gaps,
          [1, 2, 3, 4].filter(
            (d) => !earlier.some((q) => q.labels.includes('Any') || q.labels.includes(String(d)))
          )
        )
        assert.ok(gaps.length > 0 && !p.labels.includes('Any') && !p.labels.includes('0'))
      }
      const foe = {
        ...structuredClone(pc),
        id: 'dummy',
        allied: false,
        conditions: [],
        zone: 1 + (gaps[0] ?? 1),
      }
      const dm = p.bindings.find((t) => t.id.startsWith('damage.'))
      const info = prepare([pc, foe], pc, p.name, {
        active: 'player',
        round: 1,
        turn: 1,
        targets: ['dummy'],
        damage: lookup(dm.id).label,
      })
      r.attacks++
      for (let die = 1; die <= 100; die++)
        r.hits += +(resolveRoll(die, info.total, info.mode).degrees >= 10)
    }
    const b = grant('Independent')
    const group = stepParty(s, b),
      name = b.skill.name
    const own = b.independent.skills[0]
    inc(r.partners, own.name)
    inspect(own, 'Partner')
    if (!prior) {
      const gift = bonus(group, { ...table, kind: 'Skill', seed }, name)
      const given = stepParty(group, gift)
      assert.equal(given.build.independent.at(-1).skills.length, 2)
      r.recipient++
      const other = (state, kind, first) => {
        const v = otherBonus(state, { ...table, kind, seed }, first)
        if (!v) return
        const target = first.recipient ? 'recipient' : kind
        stepParty(state, v)
        assert.equal(v.skill.points, first.skill.points)
        assert.notEqual(v.skill.name, first.skill.name)
        const q = v.independent?.skills[0] ?? v.skill
        inc(r.alternatives[target], q.name)
        return description(q)
      }
      const second = other(s, 'Skill', a),
        nextPartner = other(s, 'Independent', b)
      const companion = other(group, 'Skill', gift)
      const gear = stock(i, 1, idx === 1, s)
      for (const { skill: q } of gear) (inspect(q, 'Gear · ' + q.name), inc(r.shelf, q.name))
      if (r.previews.length < 24)
        r.previews.push({
          seed: i,
          slot: idx,
          skill: description(p),
          second,
          partner: description(own),
          nextPartner,
          gift: description(gift.skill),
          companion,
          gear: gear.map(({ skill: q, price }) => [...description(q), q.points, price]),
        })
      inc(r.gifts, gift.skill.labels[1])
      if (r.visible.length < 18)
        r.visible.push([i, idx, description(p), name, description(own), description(gift.skill)])
    }
    menu(group, { name }, seed, false)
    const t = grant('Tag')
    if (t) {
      r.funded++
      if (!prior) {
        const v = otherBonus(s, { ...table, kind: 'Tag', seed }, t)
        if (v) {
          const result = item(stepParty(s, v), v.skill)
          assert.equal(value(result), value(item(s, v.skill)))
          inc(r.alternatives.Tag, labelOf(v.tag))
          assert.notDeepEqual(v, t)
        }
      }
      inc(r.tags, labelOf(t.tag))
      const before = item(s, t.skill),
        applied = item(stepParty(s, t), t.skill)
      r.steady += +(value(applied) === value(before))
    }
    let j = 0
    for (const { ref, p } of inventory(s)) {
      if (['Universal', 'Flaw'].includes(p.fn) || p.labels.includes('No Improvement')) continue
      menu(s, ref, (i ^ (idx << 8) ^ Math.imul(0xf00201, ++j)) >>> 0, true)
    }
  }
}
console.log(JSON.stringify(r, null, 2))

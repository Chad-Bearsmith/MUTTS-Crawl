// SRD Wealth & Rewards, Independent Skills, Skill Costs and Tag Requirements.
// Review 46 designer rulings on fixed purchased companions and difficulty.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { powerValue } from '../src/encounters/scaling.ts'
import { journey, advance, encode, restore, townStock, playAction } from '../src/journey/journey.ts'
import { decodeState, encodeState } from '../src/journey/direct.ts'
import { resale, bonus, price, stock } from '../src/journey/goods.ts'
import { fixedCompanion, restock, townOffers } from '../src/journey/market.ts'
import { linkedTool, asEquipment } from '../src/journey/merchandise.ts'
import { compile } from '../src/rules/construction.ts'
import { independentGear } from '../src/rules/equipment.ts'
import { party, stepParty, collect } from '../src/rules/party.ts'
import { generateBuild } from '../src/rules/starters.ts'
import { fusionQuote } from '../src/rules/progression.ts'
import { finish, useSkill, unit, prepare, grant } from '../src/rules/runtime.ts'
import { handover } from '../src/rules/rewards.ts'
import { townSeed } from '../src/world/region.ts'

test('46 · Independent Equipment has its own FP, fixed body and fixed personal Skill, no Shared copies or grants', () => {
  const s = party(generateBuild(106), 1, 1000)
  assert(s.build.independent.length && s.field[1].catalog.some((c) => c.inherited))
  const offer = fixedCompanion(4, 150, false, s.build.skills)
  const own = offer.independent!
  const name = offer.skill.name
  const body = { name },
    ref = { name: own.skills[0].name, independent: name }
  assert(independentGear(offer.skill))
  assert.deepEqual(
    offer.skill.bindings.filter((t) => t.id.startsWith('reward')).map((t) => t.id),
    ['reward-independent.no-improvement']
  )
  assert.equal(
    own.flaws.reduce((n, p) => n + p.points, 0),
    150
  )
  assert.equal(own.skills[0].points, 150)
  assert(own.skills[0].bindings.some((t) => t.id === 'reward-restriction.no-improvement'))
  const buy = { type: 'buyEquipment' as const, ...offer }
  assert.throws(() => stepParty(s, { ...buy, independent: { ...own, flaws: [] } }), /Flaw Points/)
  assert.throws(
    () => stepParty(s, { ...buy, independent: { ...own, skills: [s.build.skills[0]] } }),
    /fixed/
  )
  const b = stepParty(s, buy)
  assert.equal(b.wealth, 300)
  assert.equal(powerValue(b.build), 100)
  const member = b.field.at(-1)!
  assert(!member.catalog.some((c) => c.inherited && c.purchase.fn !== 'Flaw'))
  assert(b.field[1].catalog.some((c) => c.inherited))
  member.marks.push('Health', ref.name)
  collect(b)
  assert.deepEqual(b.marks, [])
  for (const skill of [body, ref]) {
    assert.throws(() => stepParty(b, { type: 'training', train: [skill] }), /Ineligible/)
    assert.throws(
      () => stepParty(b, { type: 'awardTag', skill, tag: { id: 'unique.lucky' } }),
      /Ineligible/
    )
  }
  assert.throws(
    () => fusionQuote(b.build, body, { name: s.build.independent[0].ownerSkill }),
    /Ineligible/
  )
  assert.throws(() => stepParty(b, { type: 'sell', skill: ref, price: 175 }), /whole/)
  const skill = compile(
    'Deep Breath',
    150,
    ['function.action', 'effect.recover', 'range.self'].map((id) => ({ id })),
    { purpose: 'Reward' }
  )
  assert.throws(
    () => stepParty(b, { type: 'awardSkill', recipient: name, skill }),
    /Invalid Independent Reward/
  )
  const earned = stepParty(b, {
    type: 'awardSkill',
    recipient: s.build.independent[0].ownerSkill,
    skill,
  })
  assert.equal(powerValue(earned.build), 110)
  assert.equal(powerValue(earned.build, true), 110)
  assert.throws(
    () => bonus(b, { seed: 20, kind: 'Skill', tier: 'Basic Foe', relief: false }, name),
    /recipient/
  )
  const item = stock(17, 0)[1],
    withGear = stepParty(b, { type: 'buyEquipment', ...item })
  const [player, , companion] = withGear.field
  assert.throws(
    () =>
      stepParty(withGear, {
        type: 'transfer',
        from: player.id,
        to: companion.id,
        name: item.skill.name,
      }),
    /fixed/
  )
  player.ap = 2
  assert.throws(() => handover(player, companion, item.skill.name, player, withGear.field), /fixed/)
  assert.equal(player.ap, 2)
  assert.equal(resale(b, body).price, 175)
  const after = stepParty(b, { type: 'sell', skill: body, price: 175 })
  assert.equal(after.wealth, 475)
  assert.deepEqual(after.build, s.build)
  assert.equal(after.field.length, s.field.length)
})

test('46 · A purchased Self-Directed companion can use its own Action in combat', () => {
  const s = party(generateBuild(106), 1, 1000)
  const offer = fixedCompanion(4, 100, false, s.build.skills)
  const b = stepParty(s, { type: 'buyEquipment', ...offer })
  const player = b.field[0],
    pet = b.field.at(-1)!
  const foe = unit(
    { id: 'foe', zone: 2, conditions: [], threshold: 200, allied: false, defeated: false, damage: 0 },
    1,
    []
  )
  const field = [...b.field, foe]
  player.zone = pet.zone = 1
  assert(pet.body!.labels.includes('Self-Directed'))
  grant(pet, 1)
  const cmd = { active: 'player', round: 1, turn: 1, targets: ['foe'], ownAP: 1 }
  const result = useSkill(field, pet, offer.independent!.skills[0].name, cmd, 21)
  finish(field, result.frame!)
  assert(foe.damage > 0)
  assert.equal(player.ap, 0)
})

test('46 · stored defense powers the attached Attack. Sale and transfer keep the set together', () => {
  const kit = linkedTool(0, false)
  const primary = kit.skill,
    child = kit.attachments![0]
  assert.equal(primary.total, 60)
  assert.equal(child.total, 60)
  assert.equal(price(primary.points) + price(child.points), kit.price)
  const s = party(generateBuild(106), 1, 1000)
  const bought = stepParty(s, { type: 'buyEquipment', ...kit })
  const [a, partner] = bought.field
  a.ap = 3
  const hit = compile(
    'Hit',
    100,
    ['function.action', 'effect.attack', 'damage.cold', 'range.any'].map((id) => ({ id }))
  )
  const b = unit(
    { id: 'foe', zone: 1, conditions: [], threshold: 200, allied: false, defeated: false, damage: 0 },
    2,
    [hit]
  )
  a.zone = 1
  const field = [...bought.field, b],
    time = { active: b.id, round: 1, turn: 1 }
  const reply = { active: a.id, round: 1, turn: 2, targets: [b.id] }
  assert.throws(() => prepare(field, a, child.name, reply))
  const shot = useSkill(field, b, hit.name, { ...time, targets: [a.id] }, 23).frame!
  const guard = useSkill(
    field,
    a,
    primary.name,
    { ...time, targets: [a.id], free: true },
    18,
    shot
  ).frame!
  finish(field, guard, {}, shot)
  finish(field, shot)
  const amount = () => a.conditions.find((c) => c.x === 'Undertow')!.magnitude
  const prior = amount()
  const strike = useSkill(field, a, child.name, reply, 23).frame!
  finish(field, strike)
  assert.equal(amount(), prior - 1)
  assert(b.damage > 0)
  assert.throws(
    () => stepParty(bought, { type: 'sell', skill: { name: child.name }, price: 10 }),
    /sale/
  )
  const moved = stepParty(bought, { type: 'transfer', from: a.id, to: partner.id, name: primary.name })
  const ref = { name: primary.name, independent: partner.body!.name }
  assert(moved.build.independent[0].skills.some((p) => p.name === child.name))
  assert.equal(powerValue(moved.build), powerValue(s.build))
  assert.equal(resale(moved, ref).price, 50)
  assert.deepEqual(stepParty(moved, { type: 'sell', skill: ref, price: 50 }).build, s.build)
})

test('46 · direct save preserves the companion, visible price, sold flags, party art and resale', () => {
  const j = journey(15, 0)
  j.party.wealth = 300
  const list = townStock(j)
  const item = list[2]
  assert(item.independent)
  const after = playAction(j, { type: 'buy', index: 2 })
  const saved = decodeState(encodeState(after))
  const name = item.skill.name
  assert.deepEqual(saved.party.build, after.party.build)
  assert(saved.looks['player/' + name])
  assert.deepEqual(townStock(saved), list)
  assert.equal(saved.party.wealth, 100)
  const next = playAction(saved, { type: 'resell', skill: { name } })
  assert.equal(next.party.wealth, 150)
  assert.deepEqual(next.party.build, j.party.build)
  assert(!next.looks['player/' + name])
  assert.throws(() => playAction(next, { type: 'buy', index: 2 }), /Unavailable/)
  assert.deepEqual(townStock(next), list)
  assert.deepEqual(decodeState(encodeState(next)).sold, [2])
})

test('46 · a v17 index still buys its recorded tonic. A v18 legacy shelf survives until restock', () => {
  const j = journey(17, 0)
  const bought = advance(j, { type: 'buy', index: 1 })
  const modern = encode(bought)
  assert.deepEqual(townStock(restore(modern)), townStock(j))
  const before = JSON.parse(modern)
  delete before.equipmentFrom
  const old = restore(JSON.stringify(before))
  const expected = stock(townSeed(j.seed, 0, true), 0, false, j.party, true)
  assert.deepEqual(townStock(old), expected)
  assert.equal(old.party.build.skills.at(-1)!.name, expected[1].skill.name)
  const resumed = decodeState(encodeState(old))
  assert.deepEqual(townStock(resumed), expected)
  assert.deepEqual(resumed.sold, [1])
  const cycle = restock(resumed.party, 1)
  assert(cycle.owned?.some((p) => p.name === expected[1].skill.name))
})

test('46 · recipes compile with both Reward Tags. Frozen holdings rotate duplicates without a wallet reroll', () => {
  const s = party(generateBuild(106), 1, 1000)
  const shot = s.build.skills[0]
  const as = asEquipment(shot, 'Briar Rune', shot.points)
  assert.equal(as.total, shot.total! + 5)
  assert(as.labels.includes('No Improvement') && as.labels.includes('Transferable'))
  assert.throws(() => asEquipment(as, 'Copy', 100))
  const snap = restock(s, 0)
  const shelf = townOffers(4, false, snap, true)
  const held = stepParty(s, { type: 'buyEquipment', ...shelf[1] })
  assert.deepEqual(townOffers(4, false, snap, true), shelf)
  assert.notEqual(townOffers(4, false, restock(held, 0), true)[1].skill.name, shelf[1].skill.name)
})

// SRD Trigger Events, On Defend and If Target Wounded. The one signature
// left idle by the short Review 46 smoke trials needs a wounded defender.
test('46 · Thicket Cook can trigger the purchased Stitcher on Pan Lid', () => {
  const seed = 535203586
  const s = party(generateBuild(seed), seed, 1000)
  const w = fixedCompanion((seed ^ 0xbeef) >>> 0, 100, true, s.build.skills)
  const b = stepParty(s, { type: 'buyEquipment', ...w })
  const [actor, pet] = b.field
  assert.equal(w.independent!.skills[0].name, 'Stitch the Gap')
  actor.zone = pet.zone = 1
  const strike = compile(
    'Incoming',
    100,
    ['function.action', 'effect.attack', 'damage.cold', 'range.any'].map((id) => ({ id }))
  )
  const foe = unit(
    { id: 'foe', zone: 1, conditions: [], threshold: 200, allied: false, defeated: false, damage: 0 },
    2,
    [strike]
  )
  const field = [actor, pet, foe]
  const time = { active: foe.id, round: 1, turn: 1, targets: [actor.id] }
  const incoming = useSkill(field, foe, strike.name, time, 21).frame!
  const guard = useSkill(field, actor, 'Pan Lid', { ...time, free: true }, 21, incoming).frame!
  const react = () =>
    useSkill(field, pet, 'Stitch the Gap', { ...time, free: true, ownAP: 0 }, 21, guard)
  assert.throws(react)
  actor.damage = actor.threshold - 1
  const before = actor.damage
  finish(field, react().frame!, {}, guard)
  assert(actor.damage < before)
  assert.equal(actor.ap, 0)
})

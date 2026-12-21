import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { design, market, prize, funded, upgrade } from './pool.mjs'
import { insertChoice, tags } from './choices.mjs'
import { journey as start, priorOfferGenerator, encode, restore } from '../../src/journey/journey.ts'
import { inventory, item, stock, price, drop, bonus } from '../../src/journey/goods.ts'
import { stepParty } from '../../src/rules/party.ts'
import { members } from '../../src/rules/combat.ts'
import { prepare, useSkill, finish } from '../../src/rules/runtime.ts'
import { budget, enemyPackages } from '../../src/rules/creation.ts'
import { options } from '../../src/dungeon/downtime.ts'
import { affected } from '../../src/rules/events.ts'
import { powerBand } from '../../src/encounters/scaling.ts'

// Replay the original pre-expansion baseline for this study.
const journey = (seed, choice) => start(seed, choice, undefined, undefined, priorOfferGenerator)

const find = (fn) => {
  for (let i = 0; i < 256; i++) {
    const result = fn(i)
    if (result) return result
  }
  assert.fail('No eligible offer')
}
const reef = () => journey(171, 0).party
const jam = { name: 'Jam the Gear' }
const grant = (s, skill, recipient) => stepParty(s, { type: 'awardSkill', skill, recipient })
function pending(s, skill) {
  const training = stepParty(s, {
    type: 'training',
    train: s.marks.some((m) => m.name === skill.name) ? [] : [skill],
  })
  return stepParty(training, { type: 'improve', skill })
}
test('Current saves replay exactly and a third choice can be declined without losing BP, other choices or RNG', () => {
  const text = readFileSync('tests/fixtures/journey-36.json', 'utf8').trim()
  const j = restore(text)
  assert.equal(encode(j), text)
  assert.equal(powerBand(j.party.build), 125)
  const s = pending(j.party, jam)
  const { candidate, after, cmd } = find((seed) => upgrade(s, seed))
  const original = stepParty(s, { type: 'upgrade' })
  assert.deepEqual(stepParty(candidate, { type: 'upgrade' }), original)
  assert.equal(cmd.add, 2)
  assert.equal(after.rng, original.rng)
  assert.equal(item(after, jam).total, item(original, jam).total - 10)
  for (let add = 0; add < 2; add++) {
    const choice = { type: 'upgrade', add, remove: s.pending.exchanges?.[add] ?? undefined }
    assert.deepEqual(stepParty(s, choice), stepParty(candidate, choice))
  }
  let resolved = after
  while (resolved.phase === 'improve') {
    resolved = stepParty(stepParty(resolved, { type: 'improve', skill: resolved.marks[0] }), {
      type: 'upgrade',
    })
  }
  const second = pending(resolved, jam)
  for (let seed = 0; seed < 30; seed++) assert.equal(upgrade(second, seed), undefined)
  const fusion = stepParty(j.party, { type: 'fuse', primary: jam, secondary: { name: 'Mill Race' } })
  const fused = find((seed) => upgrade(fusion, seed))
  assert.equal(item(fused.after, jam).points, item(j.party, jam).points + fusion.pending.gain)
  assert.equal(fused.after.wealth, fusion.wealth)
  assert.equal(fused.candidate.pending.choices.length, 3)
  assert.equal(encode(j), text)
})
test('Tag alternatives leave the drop table, first option and the base roll intact', () => {
  const s = reef(),
    raw = structuredClone(s)
  const grants = []
  for (let n = 0; n < 1000; n++) {
    const table = drop(36, n)
    const grant = funded(s, table)
    if (!grant) continue
    assert.equal(table.kind, 'Tag')
    assert.equal(grant.skill.name, 'Tend Crest')
    assert.deepEqual(grant, funded(s, table))
    const first = bonus(s, table)
    const before = item(s, grant.skill),
      after = item(stepParty(s, grant), grant.skill)
    assert.equal(after.total, before.total)
    assert.equal(after.points, before.points + 10)
    assert.deepEqual(drop(36, n), table)
    assert.deepEqual(bonus(s, table), first)
    grants.push(grant)
  }
  assert(grants.length > 0)
  assert.deepEqual(s, raw)
})
test('The acquisition gate excludes early solo Attack, Self Only, Passive, Innate, repeated targeting and gear', () => {
  const s = journey(36, 0).party
  for (const ref of [jam, { name: 'Flywheel' }, { name: 'Mill Race' }]) {
    const t = pending(s, ref)
    for (let n = 0; n < 50; n++) assert.equal(upgrade(t, n), undefined)
  }
  const t = pending(reef(), { name: 'Tend Crest' })
  const { candidate, after } = find((seed) => upgrade(t, seed))
  assert.equal(candidate.pending.choices.length, 3)
  assert(item(after, { name: 'Tend Crest' }).labels.includes('2 Targets'))
  assert.throws(() => insertChoice(candidate, tags.pair), /Occupied slot/)
  const solo = grant(s, design('sweep', 150, 'damage.cold', undefined, true))
  for (let n = 0; n < 100; n++) assert.equal(funded(solo, { kind: 'Tag', seed: n }), undefined)
})
test('All twelve tier budgets hold for player and Independent Skill prizes and are bounded by recipient and drop kind', () => {
  const s = reef()
  for (const tier of enemyPackages) {
    for (const recipient of [undefined, 'Crest']) {
      const table = { tier, kind: 'Skill' }
      const cmd = find((seed) => prize(s, { ...table, seed }, recipient))
      const next = stepParty(s, cmd)
      assert.equal(cmd.skill.points, budget(tier).limit)
      assert.equal(cmd.recipient, recipient)
      assert.equal(item(next, { name: cmd.skill.name, independent: recipient }).total, cmd.skill.total)
      assert(!cmd.skill.labels.includes('Attack'))
    }
  }
  for (const kind of ['Independent', 'Tag', 'Wealth'])
    for (let seed = 0; seed < 50; seed++)
      assert.equal(prize(s, { kind, seed, tier: 'Basic Foe' }), undefined)
  assert.equal(inventory(s).length, 9)
})
test('Market keeps both other shelves, tier prices and stable stock after purchases', () => {
  const s = stepParty(journey(36, 0).party, { type: 'awardWealth', amount: 1000 })
  const modes = new Set()
  for (let i = 0; i < 96; i++) {
    const kiln = i % 2 === 1
    const original = stock(i, 0, kiln, s)
    const shelves = market(s, i, 0, kiln)
    assert.deepEqual(shelves.slice(0, 2), original.slice(0, 2))
    const offer = shelves[2]
    if (offer.skill.name === original[2].skill.name) continue
    const p = offer.skill
    modes.add(p.labels.includes('Multitarget 1') ? 'sweep' : 'blast')
    for (const label of [kiln ? 'Fire' : 'Electric', 'Transferable', 'No Improvement', '4 Charges'])
      assert(p.labels.includes(label))
    assert.equal(offer.price, price(original[2].skill.points))
    const purchased = stepParty(s, { type: 'buyEquipment', ...offer })
    assert.equal(purchased.wealth, s.wealth - offer.price)
    assert.deepEqual(market(purchased, i, 0, kiln), shelves)
    assert.equal(item(purchased, jam).total, item(s, jam).total)
  }
  assert.equal(modes.size, 2)
})
test('A two-patient Recovery spends one owner AP and one charge. Camp excludes unwounded targets', () => {
  const skill = design('aid', 100, undefined, 'Crest')
  const s = grant(reef(), skill, 'Crest')
  const [pc, child] = s.field
  const eligible = () => options(s, child.id, skill.name)
  assert.deepEqual(eligible(), [])
  pc.damage = 20
  assert.deepEqual(eligible(), [[pc.id]])
  child.damage = 20
  assert.deepEqual(eligible(), [[pc.id], [pc.id, child.id], [child.id]])
  pc.zone = 1
  child.zone = 2
  pc.ap = 2
  const cmd = { active: pc.id, turn: 1, round: 1, targets: [pc.id, child.id], ownAP: 0 }
  const { frame } = useSkill(s.field, child, skill.name, cmd, 12)
  finish(s.field, frame, { turn: 1 })
  assert.deepEqual([pc.ap, child.ap, pc.damage, child.damage], [1, 0, 0, 0])
  assert.equal(child.catalog.find((i) => i.purchase.name === skill.name).uses.count, 1)
})
test('One recipient-only Defend protects both actual victims without multiplying opposition on the attacker', () => {
  const guard = design('shelter', 100, undefined, 'Crest')
  const s = grant(reef(), guard, 'Crest')
  const [pc, child] = s.field
  const foe = journey(12, 0).party.build
  const attack = design('blast', 100, 'damage.fire')
  foe.skills.push(attack)
  const [f] = members('enemy', foe, false),
    field = [pc, child, f]
  pc.ap = 2
  f.ap = 3
  pc.zone = child.zone = 2
  f.zone = 3
  const cmd = { active: f.id, round: 1, turn: 1 }
  const pending = useSkill(
    field,
    f,
    attack.name,
    { ...cmd, targets: [], zones: [2], includeSelf: false },
    12
  ).frame
  assert.deepEqual(affected(pending.event, f.id), [pc.id, child.id])
  assert.throws(() => prepare(field, child, guard.name, { ...cmd, targets: [pc.id, f.id] }, pending))
  const reaction = useSkill(
    field,
    child,
    guard.name,
    { ...cmd, targets: [pc.id, child.id], ownAP: 0 },
    13,
    pending
  )
  finish(field, reaction.frame, { turn: 1 }, pending)
  for (const u of [pc, child])
    assert.deepEqual(pending.adjustments.get(u.id).opposition, [reaction.roll.degrees])
  assert.equal(pc.ap, 1)
  finish(field, pending, { turn: 1 })
  assert.equal(pc.damage, 0)
  assert.equal(child.damage, 12)
})
test('A Bolster works for both recipients with one shared AP', () => {
  const skill = design('cover', 100, undefined, 'Crest')
  const s = grant(reef(), skill, 'Crest'),
    [pc, child] = s.field
  pc.ap = 2
  pc.zone = child.zone = 1
  const { frame } = useSkill(
    s.field,
    child,
    skill.name,
    { active: pc.id, round: 1, turn: 1, targets: [pc.id, child.id], ownAP: 0 },
    12
  )
  finish(s.field, frame, { turn: 1 })
  for (const u of s.field) assert(u.conditions.some((c) => c.label === 'Hidden' && c.magnitude > 0))
  assert.equal(pc.ap, 1)
})
test('A whole-Zone blast can actually damage a companion. A sweep can spare it and reach three foes', () => {
  const blast = design('blast', 100, 'damage.acid', undefined, true),
    sweep = design('sweep', 100, 'damage.acid', undefined, true)
  const s = grant(grant(reef(), blast), sweep)
  const [pc, child] = s.field
  const enemies = [0, 1, 2].map((i) => members('enemy' + i, journey(36, 0).party.build, false)[0])
  const field = [pc, child, ...enemies]
  for (const u of field) u.zone = 2
  pc.zone = 1
  pc.ap = 3
  const cmd = { active: pc.id, turn: 1, round: 1, zones: [2] }
  const targets = enemies.map((u) => u.id)
  const selective = prepare(field, pc, sweep.name, { ...cmd, targets })
  assert.deepEqual(
    selective.use.parts.map((p) => p.id),
    targets
  )
  assert.deepEqual(
    prepare(field, pc, sweep.name, { ...cmd, targets: targets.slice(0, 1) }).use.parts.map((p) => p.id),
    targets.slice(0, 1)
  )
  const hit = useSkill(field, pc, blast.name, { ...cmd, targets: [], includeSelf: false }, 12)
  assert.deepEqual(hit.frame.event.targets, [child.id, ...targets])
  finish(field, hit.frame, { turn: 1 })
  assert(child.damage > 0)
})
test('Two chosen targets can split across Zones or focus on one for the same AP', () => {
  const grant = stepParty(journey(36, 0).party, { type: 'awardTag', skill: jam, tag: tags.pair })
  const [pc] = grant.field
  const enemies = [0, 1, 2].map((i) => members('enemy' + i, journey(36, 0).party.build, false)[0])
  const field = [pc, ...enemies]
  pc.zone = 1
  pc.ap = 2
  enemies.forEach((u, i) => {
    u.zone = 2 + i
  })
  const use = (targets) => prepare(field, pc, jam.name, { active: pc.id, turn: 1, round: 1, targets })
  for (const targets of [['enemy0'], ['enemy0', 'enemy1']]) {
    const shot = use(targets)
    assert.equal(shot.cost.required, 1)
    assert.deepEqual(
      shot.use.parts.map((t) => t.id),
      targets
    )
  }
  assert.throws(() => use(['enemy0', 'enemy1', 'enemy2']))
  enemies[1].zone = 5
  assert.throws(() => use(['enemy0', 'enemy1']))
})

// SRD Independent Skills, Flaw Rules, Trigger Events, Interpose, Summon,
// Reset, Revive, Detached, Stationary and Use N X. Review 42.
import test from 'node:test'
import assert from 'node:assert/strict'
import { journey } from '../src/journey/journey.ts'
import { prize } from '../src/journey/prizes.ts'
import { stepParty } from '../src/rules/party.ts'
import { generateBuild } from '../src/rules/starters.ts'
import { generateEnemy } from '../src/rules/enemy.ts'
import { members } from '../src/rules/combat.ts'
import { deploy, finish, finishScene, grant, prepare, refresh, useSkill } from '../src/rules/runtime.ts'
import { payMovement } from '../src/rules/rounds.ts'
import { declareUse, rolledUse } from '../src/rules/resolution.ts'
import { active, nameOf, rollEffects } from '../src/rules/conditions.ts'
import { partnerOptions, makeBody, makeResponse } from '../src/rules/partnerRoles.ts'
import { adaptiveFlaws } from '../src/rules/partnerFlaws.ts'
import { quote } from '../src/rules/library.ts'

test('Review 42 · all roles compile at their eligible prices, no invented supply or unavailable relay', () => {
  const roles = new Set<string>()
  const stock = generateBuild(1936384785, 1).skills
  const actor = generateBuild(6, 2).skills
  const absent = partnerOptions([], 1, 300, 'Fire', true)
  assert(
    !absent.some(
      (p) => ['relay', 'reserve'].includes(p.job) || ['Lockpick', 'Ballista'].includes(p.role)
    )
  )
  for (const bp of [100, 125, 150, 175, 200, 225, 250, 275, 300]) {
    for (const [owner, element] of [
      [stock, 'Slashing'],
      [actor, 'Piercing'],
    ] as const) {
      for (let seed = 0; seed < 4; seed++) {
        const options = partnerOptions(owner, seed, bp, element, true)
        assert.equal(
          options.some((p) => p.role === 'Effigy'),
          bp >= 125
        )
        assert.equal(
          options.some((p) => p.role === 'Firebird'),
          bp >= 175
        )
        for (const p of options) {
          roles.add(p.role)
          const body = makeBody(p.role, p, bp, seed, true),
            skill = makeResponse(p, bp)
          assert(body.total! > 0 && skill.cost >= 0 && skill.total! >= 50, p.role)
          assert.equal(skill.fn === 'Action', body.labels.includes('Self-Directed'))
          if (skill.fn === 'Reaction')
            assert(skill.labels.includes('Innate') || skill.labels.includes('1 Free'))
          if (p.job === 'reserve') assert(owner === stock && skill.labels.includes('Momentum Boon'))
        }
      }
    }
  }
  assert.equal(roles.size, 48)
})

test('Review 42 · exact FP for every limit, at most one growing weakness, no indirect funding or ownerless care penalties', () => {
  const signature = generateBuild(6, 2).independent[0].skills[0]
  const terms = new Set(),
    patterns = new Set()
  for (let bp = 100; bp <= 300; bp += 25)
    for (let seed = 0; seed < 96; seed++) {
      const p = { ...signature, points: bp, name: 'Spare Winch 2' }
      const fs = adaptiveFlaws(seed, p, [])
      assert.equal(
        fs.reduce((s, f) => s + f.points, 0),
        bp
      )
      assert.equal(new Set(fs.map((f) => f.labels.at(-1))).size, fs.length)
      if (bp === 300)
        patterns.add(
          fs
            .map((f) => f.bindings.map((t) => t.id).join())
            .sort()
            .join('/')
        )
      let growth = 0
      for (const f of fs) {
        assert(
          !f.labels.some((l) =>
            /Initiative|Fatigue|Hinder|Misfortune|Inherited|Reduce Recover|Reduce Boon|Reduce Remove|Amplify Remove/.test(
              l
            )
          )
        )
        assert.equal(
          f.points,
          f.bindings.reduce((s, t) => s + quote(t), f.magnitude! * 5)
        )
        for (const t of f.bindings) {
          terms.add(t.id)
          if (t.id.startsWith('flaw.n-')) {
            growth++
            assert.equal(f.magnitude, 5)
          }
          if (t.id.startsWith('flaw.n-when-x')) assert.equal(t.x, p.name)
        }
      }
      assert(growth <= 1)
    }
  assert(patterns.size > 40)
  for (const t of [
    'if-wounded',
    'under-n-10-wounded',
    'over-n-10-wounded',
    'n-on-bane',
    'n-on-x',
    'n-when-x-failure',
    'n-when-success',
    'n-when-failure',
  ])
    assert(terms.has('flaw.' + t), t)
})

test('Review 42 · failure wear and Wounded gates change the body, leave its defining roll and owner alone, and reset at scene end', () => {
  const [owner, u] = members('player', generateBuild(106, 0), true)
  const p = u.catalog.find((i) => i.purchase.name === 'Stitch the Gap')!.purchase
  const wear = u.conditions.find((c) => c.origin === 'Threadbare Ward')!
  const exposure = u.conditions.find((c) => c.x === 'Slashing' && c.label === 'Amplify X')!
  const roll = () => rollEffects(u.conditions, [p.name, ...p.labels], true)
  const before = roll()
  assert(!owner.conditions.some((c) => c.origin === wear.origin))
  assert.equal(wear.magnitude, 5)
  refresh(u, [
    { type: 'resolve', success: true, labels: [p.name] },
    { type: 'resolve', success: false, labels: ['Different'] },
  ])
  assert.equal(wear.magnitude, 5)
  assert(!exposure.inactive)
  u.damage = Math.ceil(u.threshold * 0.9)
  refresh(u, [{ type: 'resolve', success: false, labels: [p.name] }])
  assert.equal(wear.magnitude, 6)
  assert(exposure.inactive)
  assert.deepEqual(roll(), before)
  finishScene(u)
  assert.equal(wear.magnitude, 5)
})

test('Review 42 · a single Veil purchase can cover both recipients with its own AP', () => {
  const b = generateBuild(2571255623, 0)
  const field = members('player', b, true)
  const [owner, u] = field
  owner.ap = 2
  owner.zone = u.zone = 2
  grant(u, 1)
  const frame = useSkill(
    field,
    u,
    'Hide the Trail',
    { active: owner.id, round: 1, turn: 1, targets: [owner.id, u.id], free: false, ownAP: 1 },
    31
  ).frame!
  finish(field, frame)
  assert.equal(owner.ap, 2)
  assert.equal(u.ap, 0)
  for (const recipient of field) assert(active(recipient.conditions).some((c) => c.label === 'Hidden'))
})

const cmd = { active: 'player', round: 1, turn: 1, targets: ['player'], free: true, ownAP: 0 }
function encounter(seed: number, choice: 0 | 1 | 2, ticket: number, bp: number) {
  const s = journey(seed, choice).party
  const b = stepParty(s, prize(s, ticket, bp, true)).build
  const field = [...members('player', b, true), ...members('enemy0', generateEnemy(23), false)]
  const [owner, u, foe] = field
  owner.zone = u.zone = 2
  foe.zone = 3
  owner.ap = 3
  return { field, owner, u, foe }
}
function hit({ field, owner, foe }: ReturnType<typeof encounter>, degrees = 80) {
  const use = declareUse(
    ['function.action', 'effect.attack', 'damage.fire', 'range.any'].map((id) => ({ id })),
    foe,
    field,
    { targets: [owner.id] }
  )
  return rolledUse(use, JSON.stringify([foe.id, 'Strike']), { degrees, critical: false })
}

test('Review 42 · after a failed shot, Spool generates real Momentum for Spare Axle on the next shot', () => {
  const { field, owner, u, foe } = encounter(1866543247, 0, 543712413, 100)
  const fire = (die: number) =>
    useSkill(field, owner, 'Thrown Rim', { ...cmd, free: false, ownAP: 1, targets: [foe.id] }, die)
      .frame!
  const first = fire(98)
  assert.throws(() => prepare(field, u, 'Salvage the Shot', cmd, first))
  finish(field, first)
  assert(first.event.resolved?.[foe.id].some(r => !r.success))
  assert(!active(owner.conditions).some((c) => nameOf(c) === 'Momentum'))
  const result = useSkill(field, u, 'Salvage the Shot', cmd, 31, first)
  finish(field, result.frame!, {}, first)
  const stock = () => active(owner.conditions).find((c) => nameOf(c) === 'Momentum')?.magnitude ?? 0
  const before = stock()
  assert(before > 0)
  const shot = fire(32)
  useSkill(field, owner, 'Spare Axle', cmd, 31, shot)
  assert.equal(stock(), before - 1)
})

test('Review 42 · Dynamo turns a successful Defend into the owner’s spendable reserve', () => {
  const ctx = encounter(425346224, 2, 2401115486, 100)
  const { field, owner, u } = ctx
  const attack = hit(ctx)
  const guard = useSkill(field, owner, 'Spoke Guard', cmd, 31, attack).frame!
  finish(field, guard, {}, attack)
  const bank = useSkill(field, u, 'Bank the Impact', cmd, 31, guard)
  finish(field, bank.frame!, {}, guard)
  assert(active(owner.conditions).some((c) => nameOf(c) === 'Momentum'))
  assert.equal(owner.ap, 3)
})

test('Review 42 · Detached artillery covers a distant shot only with a suitable deployment and cannot walk', () => {
  const b = generateBuild(157, 2)
  const field = [...members('player', b, true), ...members('enemy0', generateEnemy(23), false)]
  const [owner, u, foe] = field
  owner.zone = 1
  foe.zone = 4
  owner.ap = 3
  deploy(owner, u, 1, 1, 0, true)
  const shot = useSkill(
    field,
    owner,
    b.skills[0].name,
    { ...cmd, free: false, ownAP: 1, targets: [foe.id] },
    21
  ).frame!
  const respond = () => prepare(field, u, 'Pin to the Bank', { ...cmd, targets: [foe.id] }, shot)
  assert.throws(respond)
  deploy(owner, u, 3, 1, 0, true)
  assert.throws(() => payMovement(u, 2, owner))
  assert.deepEqual(respond().split, { own: 0, parent: 0 })
})

test('Review 42 · Interpose transfers the hit. Only Revive repairs on deployment. Reset repairs both at scene end', () => {
  for (const revive of [false, true]) {
    const ctx = revive
      ? encounter(1173222922, 0, 3577660179, 175)
      : encounter(1164979369, 1, (2904275163 ^ 0xc3bc06ad) >>> 0, 125)
    const { field, owner, u } = ctx
    const attack = hit(ctx, 250)
    const name = revive ? 'Ashen Exchange' : 'Borrow My Shell'
    const guard = useSkill(field, u, name, { ...cmd, interpose: true }, 31, attack)
    assert.deepEqual(attack.event.targets, [u.id])
    finish(field, guard.frame!, {}, attack)
    finish(field, attack)
    assert(u.defeated)
    assert.equal(owner.damage, 0)
    deploy(owner, u, undefined, 2, 2)
    deploy(owner, u, owner.zone, 2, 2)
    assert.equal(u.defeated, !revive)
    finishScene(u)
    assert(!u.defeated && !u.damage)
    assert.equal(owner.ap, 3)
  }
})

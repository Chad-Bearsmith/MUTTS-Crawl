import assert from 'node:assert/strict'
import { test } from 'node:test'
import { allowedInCrawl, domains, validateBinding } from '../src/rules/bindings.ts'
import { combat, stepCombat, type Combat } from '../src/rules/combat.ts'
import { encounter, syncEnvironment } from '../src/rules/encounter.ts'
import { refresh } from '../src/rules/runtime.ts'
import { liveAddition } from '../src/rules/progression.ts'
import { decision, member } from '../src/encounters/decisions.ts'
import { cast } from '../src/encounters/cast.ts'
import {
  starter,
  solo,
  partners,
  rival,
  matchups,
  draft,
  type Starter,
  type Rival,
} from '../src/encounters/situations.ts'
import type { EnemyPackage } from '../src/rules/build.ts'
import type { Build } from '../src/rules/build.ts'
import { active, nameOf, reduce } from '../src/rules/conditions.ts'

// Small encounter snapshots prove individual decisions. scripts/review07.mjs
// separately exercises complete fights without overrides or artificial events.
function scene(role: Starter, enemy: Rival, tier: EnemyPackage = 'Basic Foe', actor = 'enemy0') {
  const seed = 10,
    player = starter(role, seed)
  const c = combat({
    seed,
    player,
    enemies: [{ id: 'enemy0', build: rival(enemy, seed, tier, player, 4) }],
  })
  c.state = encounter(c.state.field, { active: actor, round: 2, turn: 1 }, seed)
  c.stage = 'turn'
  c.state.stamina = true
  for (const u of c.state.field) {
    u.zone = u.allied ? 2 : 3
    u.ap = u.id === actor ? 3 : 0
  }
  return c
}
function auto(c: Combat) {
  const snapshot = structuredClone(c)
  const a = decision(c).auto
  assert.deepEqual(c, snapshot)
  assert.ok(a)
  const other = structuredClone(c)
  other.state.rng = 0xdeadbeef
  assert.deepEqual(decision(other).auto, a)
  return a
}
function automaticUse(c: Combat, name: string) {
  const a = auto(c)
  assert.equal(a.type, 'use')
  assert.equal(a.name, name)
  return a
}

test('Crawl excludes Fatigue at purchase, reference, Upgrade, and environmental boundaries', () => {
  const pc = starter('Fen Surveyor', 17)
  for (const id of ['boon.reduce-fatigue', 'flaw-bane.amplify-fatigue']) {
    assert.equal(allowedInCrawl(id), false)
    assert.throws(() => validateBinding({ id }), /Reference only/)
    assert.equal(liveAddition(pc.skills[1], { id }), false)
  }
  assert.throws(() => validateBinding({ id: 'boon.cumulative-x', x: { id: 'boon.reduce-fatigue' } }))
  assert.deepEqual(
    domains('effect.remove-specific', { banes: ['Fatigue', 'Blind'], boons: ['Reduce Fatigue'] }),
    ['Blind']
  )
  assert.throws(() =>
    validateBinding({ id: 'effect.remove-specific', x: 'Fatigue' }, { banes: ['Fatigue'] })
  )
  const c = scene('Fen Surveyor', 'Steam Crab')
  assert.throws(
    () =>
      encounter(c.state.field, c.state.time, 1, {
        Mist: {
          zones: [2],
          interactable: false,
          effects: [{ kind: 'Bane', label: 'Fatigue', magnitude: 5 }],
        },
      }),
    /Environmental Zone/
  )
})
test('Crawl Review 07 · a single counterpart supplies each specialist window', () => {
  const plain = starter('Fen Surveyor', 7)
  assert.deepEqual(matchups(plain, 'Basic Foe').roles, ['Night Heron'])
  assert.throws(() => rival('Steam Crab', 7, 'Basic Foe', plain), /context/)
  assert.throws(() => rival('Dissonant Cantor', 7, 'Basic Foe', plain), /context/)
  assert.throws(() => rival('Twin Puppeteer', 7, 'Basic Foe', plain), /context/)
  for (const role of ['Glasswing Examiner', 'Dawn Optician', 'Wax Sentinel'] as const)
    assert.throws(() => rival(role, 7, 'Basic Elite', plain, 2), /context/)
  const spinner = starter('Fog Spinner', 10)
  assert.ok(matchups(spinner, 'Basic Elite').roles.includes('Dawn Optician'))
  const team = starter('Net of Stars', 5)
  const glass = rival('Glasswing Examiner', 18, 'Basic Elite', team)
  const type = matchups(team, 'Basic Elite').damage[0]
  for (const t of ['Hinder', 'Misfortune']) assert.ok(glass.skills[0].labels.includes(t + ' ' + type))
  for (let i = 0; i < 128; i++) {
    const cards = draft(i)
    assert.deepEqual(draft(i), cards)
    assert.equal(new Set(cards.map((o) => o.role)).size, 3)
    assert(cards.filter((o) => partners.some((p) => p === o.role)).length <= 1)
  }
})
test('Crawl Review 07 · one Zone hits two targets, a trapped Steam Crab steps out to fire', () => {
  const c = scene('Net of Stars', 'Steam Crab')
  const a = automaticUse(c, 'Scalding Vent')
  assert.deepEqual(a.choice.zones, [2])
  assert.deepEqual(stepCombat(c, a).state.stack.at(-1)?.event.targets, ['player', 'player/Tern'])
  const solo = scene('Needle Walker', 'Steam Crab')
  member(solo, 'enemy0').zone = 2
  const move = auto(solo)
  assert.equal(move.type, 'move')
  let next = stepCombat(solo, move)
  for (let i = 0; i < 2; i++) {
    const pass = auto(next)
    assert.equal(pass.type, 'pass')
    next = stepCombat(next, pass)
  }
  assert.deepEqual(automaticUse(next, 'Scalding Vent').choice.zones, [2])
  member(c, 'enemy0').zone = 2
  member(c, 'enemy0').damage = member(c, 'enemy0').threshold - 1
  assert.notEqual(auto(c).type, 'use')
})
test('Crawl Review 07 · an observer outside the targets can interrupt a Boon once without AP', () => {
  const c = scene('Net of Stars', 'Glasswing Examiner', 'Basic Elite', 'player')
  const offer = decision(c).options.find(
    (o) => o.cmd.type === 'use' && o.cmd.name === 'Spread the Sky' && o.cmd.choice.targets.length === 2
  )!
  const start = stepCombat(c, offer.cmd)
  const attack = automaticUse(start, 'Break the Pattern')
  assert.deepEqual(attack.choice.targets, ['player'])
  assert.equal(attack.choice.free, true)
  const next = stepCombat(start, attack)
  assert.equal(member(next, 'enemy0').ap, 0)
  assert.notDeepEqual(decision(next).auto, attack)
})
test('Crawl Review 07 · even with empty AP, Stamina → Support → Oppose → targeted answer', () => {
  const c = scene('Choir of Reeds', 'Dissonant Cantor', 'Basic Foe', 'player')
  c.state.stamina = false
  member(c, 'player').ap = 0
  const roll = stepCombat(c, auto(c))
  const support = decision(roll).options.find((o) => o.skill?.name === 'Carry the Note')!
  const next = stepCombat(roll, support.cmd)
  const oppose = automaticUse(next, 'Dissonance')
  assert.equal(oppose.choice.free, true)
  const opposed = stepCombat(next, oppose)
  assert.ok(decision(opposed).options.some((o) => o.skill?.name === 'Falling Reed'))
})
test('Crawl Review 07 · a defeated Passenger supports its own Health roll, the owner keeps normal Defeat', () => {
  const c = scene('Last Ferryman', 'Night Heron', 'Basic Foe', 'player')
  const pet = member(c, 'player/Passenger')
  assert(!decision(c).options.some((o) => o.skill?.name === 'Fare Paid'))
  pet.damage = pet.threshold
  pet.defeated = true
  refresh(pet)
  c.state.recovery.add(pet.id)
  const next = stepCombat(c, auto(c))
  const payment = automaticUse(next, 'Fare Paid')
  assert.equal(payment.id, pet.id)
  assert.equal(payment.choice.free, true)
  assert.equal(stepCombat(next, payment).state.stack.length, 2)
})
test('Crawl Review 07 · only the legal rescuer can redirect or revive the wounded companion', () => {
  const c = scene('Bridge Warden', 'Night Heron')
  const pet = member(c, 'player/Moorhen')
  pet.damage = pet.threshold - 1
  const attacked = stepCombat(c, automaticUse(c, 'Dusk Needle'))
  const redirect = decision(attacked).options.find(
    (o) => o.cmd.type === 'use' && o.cmd.choice.interpose
  )!
  const response = stepCombat(attacked, redirect.cmd)
  assert.deepEqual(response.state.stack[0].event.targets, ['player'])
  const b = scene('Lifeboat Keeper', 'Night Heron', 'Basic Foe', 'player')
  const otter = member(b, 'player/Otter')
  const offered = (name: string) => [
    ...new Set(
      decision(b)
        .options.filter((o) => o.skill?.name === name)
        .map((o) => o.target)
    ),
  ]
  assert.deepEqual(offered('Haul Aboard'), [])
  assert.deepEqual(offered('Patch the Hull'), [otter.id])
  otter.damage = otter.threshold
  otter.defeated = true
  refresh(otter)
  assert.deepEqual(offered('Haul Aboard'), [otter.id])
  assert.deepEqual(offered('Patch the Hull'), [])
})
test('Crawl Review 07 · remove Blind when present, leave environmental Blind alone', () => {
  const c = scene('Fog Spinner', 'Dawn Optician', 'Basic Elite')
  const u = member(c, 'enemy0')
  automaticUse(c, 'Concentrate Light')
  u.conditions.push({ kind: 'Bane', label: 'Blind', magnitude: 12, environment: true })
  automaticUse(c, 'Concentrate Light')
  u.conditions.push({ kind: 'Bane', label: 'Blind', magnitude: 12 })
  const wash = automaticUse(c, 'Wash Eyes')
  assert.equal(wash.choice.remove, undefined)
  assert.deepEqual(wash.choice.targets, [u.id])
})
test('Crawl Review 07 · pay for activation and Summon once, deliver both Flaws, distinguish inherited scope and portraits', () => {
  for (const role of ['Salt Puppeteer', 'Twin Puppeteer'] as const) {
    const c = scene('Light Eater', role, 'Basic Boss')
    const art = cast(c, 'Boss')
    assert.equal(Object.values(art).filter((a) => a.form.family === 'golem').length, 1)
    const actor = member(c, 'enemy0')
    const gull = member(c, 'enemy0/Gull')
    const fire = (u: typeof actor) => active(u.conditions).some((k) => nameOf(k) === 'Amplify Fire')
    assert.equal(fire(actor), role === 'Twin Puppeteer')
    assert.equal(fire(gull), true)
    gull.removed = true
    const on = auto(c)
    assert.equal(on.type, 'activate')
    const next = stepCombat(c, on)
    assert.equal(member(next, actor.id).damage, 8)
    const summon = auto(next)
    assert.equal(summon.type, 'summon')
    assert.equal(summon.id, gull.id)
    const after = stepCombat(next, summon)
    const changed = member(after, actor.id)
    assert(changed.damage > 8)
    assert.equal(member(after, gull.id).removed, false)
    for (const [name, amount] of [
      ['Cold', 1],
      ['Electric', 5],
    ] as const) {
      const mag = (u: typeof actor) =>
        u.conditions.find((k) => k.kind === 'Bane' && k.x === name)!.magnitude
      assert.equal(mag(changed) - mag(actor), amount)
    }
    assert.equal(auto(after).type, 'use')
  }
})

test('Crawl Review 07 · all 43 situational Tags occur in funded legal packages', () => {
  const tags = new Set<string>()
  function collect(b: Build) {
    for (const p of [...b.skills, ...b.independent.flatMap((i) => [...i.skills, ...i.flaws])]) {
      for (const binding of p.bindings) {
        assert(!binding.id.includes('fatigue'))
        tags.add(binding.id)
      }
    }
  }
  for (const role of [...solo, ...partners]) {
    const b = starter(role, 7)
    collect(b)
    for (const tier of ['Basic Foe', 'Basic Elite', 'Basic Boss'] as const)
      for (const name of matchups(b, tier, 4).roles) collect(rival(name, 11, tier, b, 4))
  }
  const expected = [
    'trigger.on-action',
    'trigger.on-reaction',
    'trigger.on-oppose',
    'trigger.on-remove',
    'trigger.on-support',
    'trigger.on-remove-bane',
    'trigger.on-remove-boon',
    'trigger.on-remove-x',
    'trigger.on-health',
    'bane.amplify-remove-boon',
    'bane.amplify-remove-x',
    'bane.hinder-x-damage-bane-boon',
    'bane.misfortune-x-damage-bane-boon',
    'bane.reduce-boon',
    'bane.reduce-x',
    'bane.reduce-remove-bane',
    'boon.amplify-remove-bane',
    'boon.amplify-remove-x',
    'boon.reduce-remove-boon',
    'boon.reduce-environmental-bane',
    'unique.explosive-n',
    'unique.multitarget-n',
    'unique.n-targets',
    'unique.dynamic',
    'unique.target-self',
    'unique.interpose',
    'unique.permanent',
    'unique.stackable',
    'restriction.if-defeated',
    'restriction.if-not-defeated',
    'restriction.if-target-defeated',
    'restriction.if-target-not-defeated',
    'restriction.others',
    'restriction.self-destructive',
    'restriction.minimal',
    'restriction.x-activation',
    'independent.x-summon',
    'flaw.n-when-summon',
    'flaw.n-when-summon-x',
    'flaw.if-not-defeated',
    'flaw.inherited',
    'flaw.inherited-only',
    'flaw-bane.amplify-environmental-bane',
  ]
  assert.deepEqual(
    expected.filter((t) => !tags.has(t)),
    []
  )
})

test('Crawl Review 07 · the outer ward stacks when wounded and can be stripped without erasing the core', () => {
  const c = scene('Mirror Diver', 'Wax Sentinel', 'Basic Elite')
  const enemy = member(c, 'enemy0')
  const core = enemy.conditions.find((k) => k.origin === 'Sealed Wick' && k.label === 'Reduce X')!
  assert.equal(core.permanent, true)
  const total = () => active(enemy.conditions).find((k) => nameOf(k) === nameOf(core))!.magnitude
  const base = total()
  enemy.damage = enemy.threshold - 10
  refresh(enemy)
  assert(total() > base)
  const outer = enemy.conditions.find((k) => k.origin === 'Outer Coat')!
  assert.equal(outer.stackable, true)
  reduce(enemy.conditions, 'Boon', nameOf(core), 500)
  assert.equal(total(), base)
  const shot = automaticUse(scene('Mirror Diver', 'Wax Sentinel', 'Basic Elite'), 'Wax Spike')
  assert.equal(shot.choice.remove?.player?.[0]?.kind, 'Boon')
})
test('Crawl Review 07 · partial paid activation shows Damage and switching off is free', () => {
  const c = scene('Needle Walker', 'Steam Crab', 'Basic Foe', 'player')
  const paid = decision(c).options.find(
    (o) => o.cmd.type === 'activate' && o.cmd.enable && o.cmd.boons.length === 1
  )!
  assert.match(paid.label, / · (5|8|10) Damage · /)
  const next = stepCombat(c, paid.cmd)
  const debt = member(next, 'player').damage
  assert.ok(debt > 0 && paid.label.includes(debt + ' Damage'))
  const off = decision(next).options.find((o) => o.cmd.type === 'activate' && !o.cmd.enable)!
  assert.doesNotMatch(off.label, /Damage/)
  assert.equal(member(stepCombat(next, off.cmd), 'player').damage, debt)
})
test('Crawl Review 07 · a weak Summon can withdraw from Mist without a free redeploy loop', () => {
  const c = scene('Mirror Diver', 'Twin Puppeteer', 'Basic Elite')
  const seal = member(c, 'enemy0/Seal')
  seal.damage = seal.threshold - 1
  c.state.environments.Mist = {
    zones: [seal.zone],
    interactable: false,
    effects: [{ kind: 'Bane', label: 'Blind', magnitude: 5 }],
  }
  syncEnvironment(c.state)
  const a = auto(c)
  assert.equal(a.type, 'summon')
  assert.equal(a.zone, null)
  assert.equal(a.id, seal.id)
  const next = stepCombat(c, a)
  assert.equal(member(next, seal.id).removed, true)
  assert.equal(auto(next).type, 'use')
})

// SRD Independent Skills, Skill Tags (On Stamina, Support, Unreactable),
// Flaw Tags and the designer's 100 BP partner and Recovery rulings.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  journey,
  encode,
  restore,
  advance,
  currentGenerator,
  variedPartnerGenerator,
  partnerGenerator,
  variedFlawGenerator,
  dungeonGenerator,
} from '../src/journey/journey.ts'
import { parseSave } from '../src/journey/saves.ts'
import { bonus, otherBonus } from '../src/journey/goods.ts'
import { prize } from '../src/journey/prizes.ts'
import { generateBuild } from '../src/rules/starters.ts'
import { funding } from '../src/rules/packages.ts'
import { refresh, prepare, useSkill, finish } from '../src/rules/runtime.ts'
import { members } from '../src/rules/combat.ts'
import { generateEnemy } from '../src/rules/enemy.ts'
import { stepParty, party, relieve, collect } from '../src/rules/party.ts'
import { rollEffects } from '../src/rules/conditions.ts'
import { budget, enemyPackages } from '../src/rules/creation.ts'
import { hasDamagePlan } from '../src/rules/buildPolicy.ts'
import { inRange } from '../src/rules/events.ts'
import { exportRun, importRun } from '../src/encounters/run.ts'
import { visit } from '../scripts/play-route.ts'
import { pick } from '../scripts/policy.ts'
import { labelOf } from '../src/rules/bindings.ts'
import { lookup, quote } from '../src/rules/library.ts'
import { blockedByDamage } from '../src/rules/declaration.ts'
import { tagText, thresholdText } from '../src/tagText.ts'

test('Review 40 · all eight starter roles retain independent funding, range, Shared purchases and viable owners', () => {
  const names = new Set<string>()
  const patterns = new Set<string>()
  for (let seed = 0; seed < 800 && names.size < 8; seed++)
    for (const choice of [0, 1, 2] as const) {
      const old = generateBuild(seed, choice, false, false)
      if (!old.independent.length) continue
      const b = generateBuild(seed, choice, false, true)
      const c = b.independent[0],
        p = c.skills[0]
      names.add(c.ownerSkill)
      const shot = b.skills.find((q) => q.fn === 'Action' && q.labels.includes('Attack'))!
      const ledger = funding('Flexible Basic', b)
      assert.equal(ledger.unused[c.ownerSkill], 0)
      assert.equal(ledger.spent.at(-1)!.independent, 100)
      assert.deepEqual(b.skills, old.skills)
      assert(hasDamagePlan(b, 'player'))
      assert(p.labels.includes('1 Free'))
      if (p.labels.includes('Support'))
        for (let d = 0; d < 5; d++)
          if (inRange(shot.labels, d, false)) assert(inRange(p.labels, d, false))
      const s = party(b, seed)
      const [owner, u] = s.field
      const before = rollEffects(u.conditions, [p.name, ...p.labels], true)
      const common = u.catalog.find((i) => i.inherited && i.purchase.labels.includes('Defend'))!
      assert(common)
      u.marks.push(common.purchase.name, p.name, 'Health')
      collect(s)
      assert.deepEqual(s.marks, [
        { name: common.purchase.name },
        { name: p.name, independent: c.ownerSkill },
        { name: c.ownerSkill },
      ])
      assert.throws(() => relieve(s, c.flaws[0].name, true))
      for (let i = 0; i < 3; i++) {
        u.damage++
        refresh(u, [
          { type: 'receive', kind: 'Damage', success: true, labels: ['Fire'] },
          { type: 'use', labels: [p.name] },
          { type: 'resolve', success: true, labels: [p.name] },
        ])
      }
      assert.deepEqual(rollEffects(u.conditions, [p.name, ...p.labels], true), before)
      const rested = stepParty(s, { type: 'townRest' })
      assert.equal(rested.field[1].damage, 0)
      patterns.add(c.flaws.map((f) => f.bindings.map((b) => b.id).join()).join('/'))
      for (const f of c.flaws) {
        assert(!owner.conditions.some((t) => t.origin === f.name))
        const growth = f.bindings.find((b) => b.id.startsWith('flaw.n-'))
        if (growth) assert.equal(f.magnitude, 5)
        assert.equal(
          u.conditions.find((t) => t.origin === f.name)!.magnitude,
          f.magnitude! + 3 * (growth?.n ?? 0)
        )
        assert.equal(rested.field[1].conditions.find((t) => t.origin === f.name)!.magnitude, f.magnitude)
      }
    }
  assert.equal(names.size, 8)
  assert(patterns.size > 5)
})

test('Review 40 · the Mirror Monk has no Action window for On X. Both grants work without one, even after later growth', () => {
  const s = journey(38, 0, undefined, undefined, partnerGenerator).party
  assert(s.build.skills.some((p) => p.fn === 'Action' && p.labels.includes('Unreactable')))
  for (const [i, tier] of enemyPackages.entries()) {
    const table = { kind: 'Independent' as const, tier, seed: i + 60, relief: false }
    const first = bonus(s, table)!
    const other = otherBonus(s, table, first)!
    assert(other)
    const jobs = new Set()
    for (const award of [first, other]) {
      if (award.type !== 'awardSkill' || !award.independent) throw Error('Missing body')
      const c = award.independent,
        p = c.skills[0],
        bp = budget(tier).limit
      assert.equal(
        c.flaws.reduce((n, f) => n + f.points, 0),
        bp
      )
      assert.equal(p.points, bp)
      assert.equal(award.skill.points, bp)
      assert(!p.bindings.some((t) => t.id === 'trigger.on-x'))
      assert(p.labels.includes('Innate') || p.labels.includes('1 Free'))
      jobs.add(p.labels.includes('Defend') ? 'guard' : 'heal')
      for (const f of c.flaws) {
        assert(f.magnitude! >= 5 && f.magnitude! <= 19)
        assert.equal(f.magnitude! * 5 + f.bindings.reduce((n, t) => n + quote(t), 0), f.points)
      }
      const v = stepParty(s, award)
      const more = prize(v, 42, bp, false, award.skill.name)
      const after = stepParty(v, more)
      assert.deepEqual(after.build.independent[0].flaws, c.flaws)
      assert.equal(after.build.independent[0].skills.length, 2)
      assert.deepEqual(after.build.skills, v.build.skills)
    }
    assert.equal(jobs.size, 2)
  }
})

test('Review 40 · actual first victory, two Independent Reward choices and saved v10/v11/v12 replays', () => {
  const raw = JSON.stringify({
    version: 'encounters-v14',
    seed: 16,
    choice: 2,
    kind: 'Skirmish',
    picks: [],
  })
  const oldBattle = importRun(raw)
  assert.equal(exportRun(oldBattle), raw)
  assert.deepEqual(oldBattle.combat.player, generateBuild(16, 2, false, false))
  assert.notDeepEqual(oldBattle.combat.player, generateBuild(16, 2))
  for (const v of [
    dungeonGenerator,
    variedFlawGenerator,
    partnerGenerator,
    variedPartnerGenerator,
    currentGenerator,
  ] as const) {
    const start = journey(16, 2, undefined, undefined, v)
    const mode =
      v === currentGenerator
        ? 'adaptive'
        : v === variedPartnerGenerator
          ? 'varied'
          : v === partnerGenerator
    assert.equal(start.party.partners ?? false, mode)
    assert.deepEqual(start.party.build, generateBuild(16, 2, false, mode))
    assert.deepEqual(restore(encode(start)).party, start.party)
    if (v === dungeonGenerator) continue
    let j = visit(journey(853, 0, undefined, undefined, v), 64)
    while (j.battle!.next.options.length) {
      const b = j.battle!
      assert(b.picks.length < 200)
      // Start in reach of the first foe under the longer SRD 42 fight.
      const zone = v === currentGenerator ? 2 : 4
      const deployment = b.next.options.find((o) => o.cmd.type === 'deploy' && o.cmd.zone === zone)
      j = advance(j, { type: 'pick', index: b.next.options.indexOf(deployment ?? pick(b)) })
    }
    const pending = advance(j, { type: 'finish' })
    assert.equal(pending.wins, 1)
    const raw = encode(pending)
    assert.equal(JSON.parse(raw).generator, v)
    const loaded = parseSave(raw)
    assert.deepEqual(loaded.offer, pending.offer)
    assert.deepEqual(loaded.otherOffers, pending.otherOffers)
    for (const alternate of [undefined, true] as const) {
      const taken = advance(loaded, { type: 'reward', accept: true, alternate })
      assert.equal(taken.party.build.independent.length, 1)
      assert.deepEqual(parseSave(encode(taken)).party, taken.party)
    }
    const declined = advance(loaded, { type: 'reward', accept: false })
    assert.deepEqual(declined.party, pending.party)
    assert.deepEqual(parseSave(encode(declined)).party, declined.party)
  }
})

// SRD Restriction and Flaw Tags. Both thresholds include equality. The
// unbound library, raw N, FP price, command labels and roll checks are unchanged.
test('Wounded labels and rules show concrete percentages, even inside Activation and Summon', () => {
  for (const group of ['restriction', 'flaw'])
    for (const side of ['under', 'over'])
      for (let n = 1; n <= 10; n++) {
        const b = { id: group + '.' + side + '-n-10-wounded', n }
        const t = lookup(b.id)
        const name = side === 'under' ? 'Under' : 'Over'
        assert.equal(tagText(labelOf(b)), name + ' ' + n * 10 + '% Wounded')
        assert.equal(tagText(labelOf(b, true)), t.label)
        assert(thresholdText(t.ruleText, n).includes(n * 10 + '% of your Defeat Threshold'))
        assert(!blockedByDamage(t.label, n * 10, 100, false, n))
        assert(blockedByDamage(t.label, n * 10 + (side === 'under' ? 1 : -1), 100, false, n))
        if (group === 'restriction')
          for (const id of ['restriction.x-activation', 'independent.x-summon'])
            assert(tagText(labelOf({ id, x: b })).includes(name + ' ' + n * 10 + '% Wounded'))
      }
  const tag = { id: 'restriction.under-n-10-wounded', n: 7 }
  assert.match(thresholdText(lookup('flaw.if-wounded').ruleText), /Over …% Wounded/)
  assert.equal(quote(tag), -15)
  assert.equal(tagText('[' + labelOf(tag) + ']'), '[Under 70% Wounded]')
})

// SRD N Free, Independent Skill AP and owner defeat. Flare is a limited
// reserve on this card, so a second trigger in the same round is legal.
test('Review 40 · Wisp can support the first shot for free, the second competes with a third Attack', () => {
  const b = generateBuild(16, 2, false, true)
  const field = [...members('player', b, true), ...members('enemy0', generateEnemy(23), false)]
  const [owner, pet, foe] = field
  owner.zone = pet.zone = 2
  foe.zone = 3
  owner.ap = 3
  const cmd = { active: 'player', round: 1, turn: 1, targets: ['enemy0'] }
  const shoot = () => useSkill(field, owner, b.skills[0].name, cmd, 31).frame!
  const f = shoot()
  const react = (parent: typeof f, free: boolean) =>
    prepare(field, pet, 'Flare', { ...cmd, free, ownAP: 0 }, parent)
  assert.deepEqual(react(f, true).split, { own: 0, parent: 0 })
  const response = useSkill(field, pet, 'Flare', { ...cmd, free: true, ownAP: 0 }, 32, f)
  finish(field, response.frame!, {}, f)
  assert(f.adjustments.get('enemy0')!.support[0] > 0)
  finish(field, f)
  assert.equal(owner.ap, 2)
  const second = shoot()
  assert.equal(owner.ap, 1)
  assert.throws(() => react(second, true), /free uses/)
  assert.deepEqual(react(second, false).split, { own: 0, parent: 1 })
  owner.defeated = true
  assert.throws(() => react(second, false), /Owner Defeated/)
  owner.defeated = false
  pet.defeated = true
  assert.throws(() => react(second, false), /Cannot act/)
  assert.equal(prepare(field, owner, b.skills[0].name, cmd).cost.required, 1)
})

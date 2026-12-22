// Designer review only. SRD 35 Flaw Rules, Flaw Tags, R18/R22/R26/R28.
import assert from 'node:assert/strict'
import { compile } from '../../src/rules/construction.ts'
import { members, consequence } from '../../src/rules/combat.ts'
import { refresh, finishScene } from '../../src/rules/runtime.ts'
import { adjustment, rollEffects } from '../../src/rules/conditions.ts'
import { funding, checkDefaultStarter } from '../../src/rules/packages.ts'
import { generateEnemy, enemyPlan } from '../../src/rules/enemy.ts'
import { generateBuild } from '../../src/rules/starters.ts'
import { party, relieve, takeConsequence, stepParty } from '../../src/rules/party.ts'

const x = (id, x, n) => ({ id, x, ...(n ? { n } : {}) })
const when = (skill, n) => x('flaw.n-when-x', skill, n)
const succeeds = (skill, n) => x('flaw.n-when-x-success', skill, n)
const hinder = (name) => x('flaw-bane.hinder-x', name)
const slow = 'flaw-bane.hinder-initiative'
const recipes = {
  'Chain Hound': [
    ['Heavy Links', 45, slow],
    ['Twisted Collar', 55, when('Backlash', 5), hinder('Collar Twist')],
  ],
  Spindle: [['Fraying Spool', 100, succeeds('Wind the Bobbin', 12), 'bane.reduce-recover']],
  Kiln: [['Warped Valve', 100, when('Boil Over', 7), 'flaw.permanent', hinder('Shut the Vent')]],
  Molting: [['Tender Shell', 100, { id: 'flaw.over-n-10-wounded', n: 5 }, 'bane.amplify-bane']],
  Leech: [['Blood Debt', 100, succeeds('Feed', 7), 'flaw.permanent', 'bane.reduce-recover']],
}
export const cases = Object.keys(recipes)
function buy(skills, [name, points, ...list], independent = false) {
  const result = compile(
    name,
    points,
    ['flaw.function', ...list].map((t) => (typeof t === 'string' ? { id: t } : t)),
    { independent, context: { skills: skills.map((p) => p.name) } }
  )
  assert.equal(result.remainder, 0)
  return result
}
export function proposed(seed, revised = false) {
  const b = generateEnemy(seed)
  const skills = b.skills.filter((p) => p.fn !== 'Flaw')
  const variant = {
    Spindle: [['Fraying Spool', 100, when('Wind the Bobbin', 6), 'bane.reduce-recover']],
    Kiln: [
      ['Cold Start', 45, slow],
      ['Warped Valve', 55, succeeds('Boil Over', 5), 'flaw.permanent', hinder('Shut the Vent')],
    ],
    Leech: [['Blood Debt', 100, when(skills[0].name, 6), 'bane.reduce-recover']],
  }
  if (revised === 'gate')
    variant.Leech = [
      ['Clotted Blood', 100, { id: 'flaw.over-n-10-wounded', n: 6 }, 'bane.reduce-recover'],
    ]
  const fs = ((revised && variant[enemyPlan(seed)]) || recipes[enemyPlan(seed)]).map((row) =>
    buy(skills, row)
  )
  b.skills = [...skills, ...fs]
  assert.equal(
    fs.reduce((s, f) => s + f.points, 0),
    100
  )
  assert.equal(funding('Basic Foe', b).left.earned, 0)
  assert.equal(funding('Basic Foe', b).left.general, 0)
  return b
}
if (import.meta.main) {
  const rows = []
  for (const seed of [2858865328, 1091989333, 1035486403, 3598498473, 387276957]) {
    const e = proposed(seed),
      fs = e.skills.filter((p) => p.fn === 'Flaw'),
      [u] = members('enemy0', e, false)
    const f = fs.at(-1),
      trigger = f.bindings.find((b) => b.id.startsWith('flaw.n-'))
    const status = () => u.conditions.find((c) => c.origin === f.name)
    const result = () =>
      f.labels.includes('Amplify Bane')
        ? adjustment(u.conditions, 'Bane', 'Blind', false)
        : f.labels.includes('Reduce Recover')
          ? adjustment(u.conditions, 'Recover', 'Recover', true)
          : rollEffects(u.conditions, [f.bindings.at(-1).x, 'Defend'], true).delta
    const before = result(),
      start = status().magnitude
    if (trigger) {
      const event = {
        type: trigger.id.endsWith('success') ? 'resolve' : 'use',
        labels: [trigger.x],
        success: true,
      }
      refresh(u, [{ ...event, labels: ['No such source'] }])
      if (event.type === 'resolve') refresh(u, [{ ...event, success: false }])
      assert.equal(status().magnitude, start)
      refresh(u, [event])
      const one = result()
      refresh(u, [event, event])
      assert.equal(status().magnitude, start + 3 * trigger.n)
      rows.push([
        enemyPlan(seed),
        fs.map((p) => [p.labels, p.magnitude, p.points]),
        before,
        one,
        result(),
      ])
      finishScene(u)
      assert.equal(status().magnitude, start)
    } else {
      u.damage = Math.ceil(u.threshold / 2)
      refresh(u)
      rows.push([enemyPlan(seed), fs.map((p) => [p.labels, p.magnitude, p.points]), before, result()])
    }
  }
  const player = generateBuild(1035486403, 1)
  const child = player.independent[0]
  child.flaws = [
    buy(child.skills, ['Spent Wick', 100, succeeds('Guide the Flame', 7), 'bane.reduce-recover'], true),
  ]
  checkDefaultStarter(player)
  const [owner, ally] = members('player', player, true)
  const recovery = (u) => adjustment(u.conditions, 'Recover', 'Recover', false)
  const first = recovery(ally)
  refresh(ally, [{ type: 'resolve', success: true, labels: ['Guide the Flame'] }])
  assert.equal(recovery(owner), 0)
  assert.equal(recovery(ally), first - 7)
  rows.push(['Flicker', first, recovery(ally)])
  const p = party(player, 1)
  for (const row of [
    ['Jangled Nerves', 55, slow],
    ['Aftershock', 55, x('flaw.n-on-x', 'Electric', 5), x('bane.amplify-x', 'Electric')],
  ]) {
    const s = structuredClone(p),
      f = buy(s.build.skills, row)
    takeConsequence(s, f)
    const weak = relieve(s, f.name, true)
    assert.equal(weak.build.skills.at(-1).magnitude, f.magnitude - 1)
    assert.deepEqual(relieve(weak, f.name).build, p.build)
    rows.push([f.name, f.labels, f.magnitude, weak.build.skills.at(-1).magnitude])
  }
  // Review 35 protects durable purchases but eligibility also needs a real penalty.
  const s = stepParty(party(generateBuild(1, 0), 1), {
    type: 'awardTag',
    skill: { name: 'Ink Blot' },
    tag: { id: 'unique.unerring' },
  })
  const ink = s.build.skills.find((t) => t.name === 'Ink Blot')
  const offer = consequence(s.field[0], 5)
  assert(offer.labels.includes('Hinder Ink Blot'))
  const mod = () => rollEffects(s.field[0].conditions, [ink.name, ...ink.labels], true).delta
  const before = mod()
  takeConsequence(s, offer)
  assert.equal(before, mod())
  rows.push(['Ink Blot', offer.labels, before, mod()])
  const [leech] = members('enemy0', proposed(387276957, 'gate'), false)
  assert.equal(recovery(leech), 0)
  leech.damage = Math.ceil(0.6 * leech.threshold)
  refresh(leech)
  assert.equal(recovery(leech), -24)
  leech.damage--
  refresh(leech)
  assert.equal(recovery(leech), 0)
  rows.push(['Clotted Blood', 0, -24, 0])
  console.log(JSON.stringify(rows))
}

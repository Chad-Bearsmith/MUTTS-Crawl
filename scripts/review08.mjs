// Offline only. One ordinary Basic Foe, no specialist selector or progression.
// node scripts/review08.mjs [cycles] [first cycle] [review|standard|both] [direct|tactical]
import assert from 'node:assert/strict'
import { stream } from '../src/rules/construction.ts'
import { enemyPlan, enemyPlans } from '../src/rules/enemy.ts'
import { generateEnemy } from '../src/rules/build.ts'
import { checkDefaultStarter, funding } from '../src/rules/packages.ts'
import { checkDistinctChoices, hasDamagePlan } from '../src/rules/buildPolicy.ts'
import { combat, reportStep, finished, previewUse } from '../src/rules/combat.ts'
import { decision } from '../src/encounters/decisions.ts'
import { expedition } from '../src/encounters/generate.ts'
import { solo, partners, starter } from '../src/encounters/situations.ts'
import { pick } from './policy.ts'
import { choose } from './reviewPolicy.mjs'

const [count = '2', first = '0', pool = 'both', policy = 'tactical'] = process.argv.slice(2)
assert(['both', 'standard', 'review'].includes(pool) && ['direct', 'tactical'].includes(policy))
assert(Number.isSafeInteger(+count) && +count > 0 && Number.isSafeInteger(+first) && +first >= 0)
const players = [...solo, ...partners, 0, 1, 2]
const plans = new Set()
for (let seed = 0; plans.size < enemyPlans.length && seed < 1000; seed++) plans.add(enemyPlan(seed))
assert.equal(plans.size, enemyPlans.length)
function fight(player, foe, seed, mist) {
  checkDefaultStarter(player)
  checkDistinctChoices(foe)
  assert(hasDamagePlan(foe, 'enemy'))
  assert.deepEqual(funding('Basic Foe', foe).left, { expertise: 100, defend: 0, general: 0, earned: 0 })
  const enemies = [{ id: 'enemy0', build: foe }]
  const environments = mist
    ? {
        Mist: {
          zones: [mist],
          interactable: false,
          effects: [{ kind: 'Bane', label: 'Blind', magnitude: 5 }],
        },
      }
    : undefined
  let c = combat({ seed, player, enemies, environments })
  assert.equal(c.state.field.filter((u) => !u.allied).length, 1)
  assert(c.state.field.every((u) => !u.damage && !u.defeated))
  const used = {},
    uses = {},
    rolls = {}
  let steps = 0,
    moves = 0,
    firstAttack = 0,
    damage = 0
  while (!finished(c)) {
    if (++steps > 3000)
      throw Error('Unfinished fight ' + [seed, player.seed, foe.seed, c.state.time.round].join('/'))
    const d = decision(c)
    const a =
      d.auto ?? (policy === 'direct' ? pick({ combat: c, next: d }) : choose(c, d, used, seed)).cmd
    if (a.type === 'activate') used.activation = true
    if (a.type === 'move' && a.id === 'enemy0') moves++
    const result = reportStep(c, a)
    if (a.type === 'use' && a.id !== 'enemy0') {
      used[a.name] = used[a.name + c.state.time.round] = true
    }
    if (a.type === 'use' && a.id === 'enemy0') {
      const p = foe.skills.find((p) => p.name === a.name)
      uses[p.name] = (uses[p.name] ?? 0) + 1
      if (p.labels.includes('Attack')) {
        firstAttack ||= c.state.time.round
        const kind = p === foe.skills[0] ? 'primary' : p.fn === 'Reaction' ? 'counter' : 'second'
        const { total, ap } = previewUse(c, a)
        const raw = total - (result.next.critical?.roll ?? result.result).used
        assert(Number.isFinite(raw))
        const r = (rolls[kind] ??= { n: 0, ap: 0, one: 0, ten: 0, quarter: 0 })
        r.n++
        r.ap += ap
        r.one += +(raw >= 1)
        r.ten += +(raw >= 10)
        r.quarter += +(raw >= 25)
      }
    }
    damage += Math.max(0, result.next.state.field[0].damage - c.state.field[0].damage)
    c = result.next
  }
  return { won: c.stage === 'won', rounds: c.state.time.round, firstAttack, moves, damage, uses, rolls }
}
// Same fresh draft, dice and Mist across plans in a block. Branching moves
// diverge naturally. Sample the generator until its seeded plan matches.
for (let i = +first; i < +first + +count; i++) {
  for (const [index, role] of players.entries()) {
    const standard = typeof role === 'number'
    if (pool !== 'both' && standard !== (pool === 'standard')) continue
    const r = stream((0x80710000 + 16 * i + index) >>> 0)
    const draw = () => r.draw(2 ** 32)
    const seed = draw(),
      pcSeed = draw(),
      mist = (i + index) % 2 === 0 ? 1 + r.draw(5) : 0
    const pc = standard
      ? expedition({ seed: pcSeed, choice: role, kind: 'Skirmish' }).player
      : starter(role, pcSeed)
    for (const plan of plans.keys()) {
      let foeSeed
      do {
        foeSeed = draw()
      } while (enemyPlan(foeSeed) !== plan)
      const foe = generateEnemy(foeSeed)
      console.log(
        JSON.stringify({
          i,
          role,
          plan,
          policy,
          seed,
          pcSeed,
          foeSeed,
          mist,
          ...fight(pc, foe, seed, mist),
        })
      )
    }
  }
}

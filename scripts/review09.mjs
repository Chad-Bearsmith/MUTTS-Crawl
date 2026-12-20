// One fresh character, one standard Basic Foe, through the playable decisions.
// node scripts/review09.mjs 8 0 matrix informed > results.jsonl
import assert from 'node:assert/strict'
import { generateEnemy, generateBuild } from '../src/rules/build.ts'
import { enemyPlans, enemyPlan } from '../src/rules/enemy.ts'
import { plans, draft } from '../src/rules/starters.ts'
import { stream } from '../src/rules/construction.ts'
import { combat, finished, reportStep, previewUse } from '../src/rules/combat.ts'
import { decision } from '../src/encounters/decisions.ts'
import { choose, informedChoice } from './reviewPolicy.mjs'
import { pick } from './policy.ts'
const [cycles = '2', first = '0', pool = 'matrix', policy = 'informed', formation = 'together'] =
  process.argv.slice(2)
assert(['together', 'apart'].includes(formation))
assert(
  ['matrix', 'matched', 'partners'].includes(pool) && ['tactical', 'direct', 'informed'].includes(policy)
)
assert(Number.isSafeInteger(+cycles) && +cycles > 0 && Number.isSafeInteger(+first) && +first >= 0)

// Only score legal visible options. No inspecting the foe's Build or dice.
function informed(c, d, used, seed) {
  // Use the same legal owner Zone in both formation trials. On an edge,
  // an occupied neighboring Zone can make separation impossible from there.
  if (pool === 'partners' && c.stage === 'deploy') {
    const child = c.state.field.find((u) => u.owner === 'player')
    const apart = d.options.filter((o) => Math.abs(o.cmd.zone - o.cmd.independents[child.id]) === 1)
    const placement = choose(c, { ...d, options: apart }, used, seed, true)
    if (formation === 'apart') return placement
    return d.options.find(
      (o) => o.cmd.zone === placement.cmd.zone && o.cmd.independents[child.id] === placement.cmd.zone
    )
  }
  return informedChoice(c, d, used, seed)
}
function fight(player, foe, seed, mist) {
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
  assert(c.state.field.every((u) => u.damage === 0 && !u.defeated))
  const used = {},
    uses = {},
    trace = [],
    counts = { n: 0, one: 0, ten: 0, quarter: 0, ap: 0 }
  const moves = []
  let spent = 0,
    healed = 0,
    firstHit = 0,
    steps = 0,
    damage = 0
  while (!finished(c)) {
    if (++steps > 3000)
      throw Error('No result ' + [seed, player.seed, foe.seed, c.state.time.round, trace.slice(-8)])
    const d = decision(c)
    const a =
      d.auto ??
      (policy === 'direct'
        ? pick({ combat: c, next: d })
        : policy === 'informed'
          ? informed(c, d, used, seed)
          : choose(c, d, used, seed)
      ).cmd
    const res = reportStep(c, a)
    const round = c.state.time.round
    const dealt =
      res.next.state.field.find((u) => u.id === 'enemy0').damage -
      c.state.field.find((u) => u.id === 'enemy0').damage
    if (dealt > 0) {
      damage += dealt
      firstHit ||= round
    }
    healed += Math.max(0, c.state.field[0].damage - res.next.state.field[0].damage)
    if (a.type === 'move' && a.id === 'player') spent++
    if (a.type === 'move' && a.id === 'player') moves.push('walk')
    if (a.type === 'deploy' && c.state.time.active === 'player' && player.independent.length) {
      const child = res.next.state.field.find((u) => u.owner === 'player')
      const gap = Math.abs(child.zone - res.next.state.field[0].zone)
      if (policy === 'informed')
        assert.equal(gap, formation === 'apart' && child.body.labels.includes('Detached') ? 1 : 0)
    }
    if (a.type === 'activate') used.activation = true
    if (a.type === 'move' && a.id === 'player') trace.push('walk')
    if (a.type === 'use' && a.id !== 'enemy0') {
      used[a.name] = used[a.name + round] = true
      spent += previewUse(c, a).ap
      const p = player.skills.find((s) => s.name === a.name) ?? player.independent[0].skills[0]
      const slot = p === player.skills[0] ? 'primary' : p.name
      uses[slot] = (uses[slot] ?? 0) + 1
      trace.push(slot)
      // Preserve distinct mechanics and payer. Collapse naming and element.
      const verb = ['Attack', 'Defend', 'Recover', 'Support', 'Bolster', 'Move']
        .filter((t) => p.labels.includes(t))
        .join('+')
      const kind = p === player.skills[0] ? 'strike' : p.fn === 'Reaction' ? 'reply' : 'act'
      moves.push(
        [
          a.id === 'player' ? 'self' : 'ally',
          kind,
          verb,
          a.choice.free || p.labels.includes('Innate') ? 'free' : 'paid',
        ].join('/')
      )
      if (p === player.skills[0]) {
        const { total, ap } = previewUse(c, a)
        const raw = total - (res.next.critical?.roll ?? res.result).used
        assert(Number.isFinite(raw))
        counts.n++
        counts.ap += ap
        counts.one += +(raw >= 1)
        counts.ten += +(raw >= 10)
        counts.quarter += +(raw >= 25)
      }
    }
    c = res.next
  }
  return {
    won: c.stage === 'won',
    rounds: c.state.time.round,
    counts,
    uses,
    firstHit,
    damage,
    opening: trace.slice(0, 4),
    moves: moves.slice(0, 5),
    spent,
    healed,
  }
}
// Preserve Review 08's order of sampling, including skipped draws.
const rivals = [...new Set(Array.from({ length: 1000 }, (_, i) => enemyPlan(i)))]
assert.equal(rivals.length, enemyPlans.length)
for (let i = +first; i < +first + +cycles; i++) {
  const matched = pool === 'matched'
  for (let j = 0; j < (matched ? 3 : plans.length); j++) {
    if (pool === 'partners' && !['Beacon Keeper', 'Reed Piper'].includes(plans[j])) continue
    const r = stream(((matched ? 0x80710000 + 16 * i + 13 : 0x90710000 + 32 * i) + j) >>> 0)
    const draw = () => r.draw(2 ** 32)
    const seed = draw()
    let pcSeed = draw(),
      choice = j
    if (!matched) {
      // Use the same draft as creation, including its companion frequency rules.
      for (let n = 0; n < 10000; n++) {
        choice = draft(pcSeed).findIndex((t) => t.plan === plans[j])
        if (choice >= 0) break
        pcSeed = draw()
      }
      assert(choice >= 0)
    }
    const mist = (i + j + (matched ? 13 : 0)) % 2 === 0 ? 1 + r.draw(5) : 0
    const pc = generateBuild(pcSeed, choice),
      role = draft(pcSeed)[choice].plan
    for (const plan of rivals) {
      let foeSeed
      do {
        foeSeed = draw()
      } while (enemyPlan(foeSeed) !== plan)
      const foe = generateEnemy(foeSeed)
      console.log(
        JSON.stringify({
          i,
          plan,
          role,
          choice,
          seed,
          pcSeed,
          foeSeed,
          mist,
          policy,
          formation,
          ...fight(pc, foe, seed, mist),
        })
      )
    }
  }
}

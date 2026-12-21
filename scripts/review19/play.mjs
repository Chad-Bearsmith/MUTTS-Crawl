// Offline standard Enemies only. No edits to Journey, budgets or combat AI.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { stream } from '../../src/rules/construction.ts'
import { enemyPlan, enemyPlans, generateEnemy } from '../../src/rules/enemy.ts'
import { powerValue } from '../../src/encounters/scaling.ts'
import { combat, finished, stepCombat } from '../../src/rules/combat.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { choice } from '../review12.mjs'
import { load } from '../review13.mjs'
import { funding } from '../../src/rules/packages.ts'
import { checkDistinctChoices, hasDamagePlan } from '../../src/rules/buildPolicy.ts'
import { budget } from '../../src/rules/creation.ts'

export const pairs = [8, 16, 36, 26, 17, 75, 22, 34]
export const others = [9, 29, 51, 12, 20, 86, 102, 53, 2, 13, 21, 23]
export const tiers = {
  f: 'Basic Foe',
  e: 'Basic Elite',
  b: 'Basic Boss',
  h: 'Heroic Foe',
  j: 'Heroic Elite',
  k: 'Heroic Boss',
  l: 'Legendary Foe',
  m: 'Legendary Elite',
  n: 'Legendary Boss',
  o: 'Mythic Foe',
  p: 'Mythic Elite',
  q: 'Mythic Boss',
}
export function schedule(block) {
  const random = stream(0x190e0000 + 997 * block)
  const next = () => random.draw(2 ** 32)
  const decks = []
  for (let k = 0; k < 4; k++) {
    const list = new Map()
    while (list.size < 64) {
      const draw = next(),
        seed = k ? draw : stream(draw).draw(2 ** 32)
      const plan = enemyPlan(seed)
      if (!list.has(plan)) list.set(plan, { draw, seed, plan })
    }
    decks.push(list)
  }
  const names = [...decks[0].keys()]
  const orders = [names]
  for (let k = 1; k < 4; k++) {
    let p
    do {
      p = [...decks[k].keys()]
      for (let i = 63; i > 0; i--) {
        const j = random.draw(i + 1)
        ;[p[i], p[j]] = [p[j], p[i]]
      }
    } while (p.some((x, i) => orders.some((prev) => prev[i] === x)))
    orders.push(p)
  }
  const result = names.map((plan, i) => {
    const specs = orders.map((o, k) => decks[k].get(o[i]))
    return { draw: specs[0].draw, seeds: specs.map((v) => v.seed), plans: specs.map((v) => v.plan) }
  })
  assert.equal(new Set(result.map((v) => v.draw)).size, 64)
  for (let slot = 0; slot < 4; slot++)
    assert.equal(new Set(result.map((v) => v.plans[slot])).size, enemyPlans.length)
  return result
}
export function checkpoint(root, seed, arm, target) {
  const path = join(root, 'parties', seed + '-' + arm)
  const row = JSON.parse(readFileSync(path + '.json')).find((x) => x.thresholds.includes(target))
  assert(row)
  const j = load(path + '-' + row.attempt + '.bin.gz')
  assert.equal(powerValue(j.party.build), row.power)
  assert.equal(j.party.field[0].damage, 0)
  return j
}
const cache = new Map()
function enemy(seed, code) {
  const tier = tiers[code]
  const key = seed + '-' + code
  if (!cache.has(key)) {
    const b = generateEnemy(seed, tier)
    checkDistinctChoices(b)
    const { left } = funding(tier, b)
    assert(
      !left.earned &&
        !left.general &&
        left.expertise === budget(tier).expertise &&
        hasDamagePlan(b, 'enemy')
    )
    cache.set(key, b)
  }
  return cache.get(key)
}
export function fight(j, panel, form, config = {}) {
  const draw = panel.draw
  const orderSlots = (values) =>
    config.reverse ? values.slice(0, form.length).reverse() : values.slice(0, form.length)
  const seeds = orderSlots(panel.seeds),
    plans = orderSlots(panel.plans)
  const { cap = 45, steps = 3000 } = config
  assert(form.length >= 1 && form.length <= 4 && (config.mixed || new Set(form).size === 1))
  const enemies = Array.from(form, (code, i) => ({ id: 'enemy' + i, build: enemy(seeds[i], code) }))
  const spec = { seed: draw, enemies, player: j.party.build }
  let c = combat(spec, j.party.field)
  assert.equal(c.order.length, form.length + 1)
  const pos = c.order.findIndex((o) => o.id === 'player')
  const order = c.order.map((o) => (o.id === 'player' ? 'p' : o.id.slice(5))).join('')
  let turn = 0,
    action = 0,
    attacks = 0,
    incoming = 0,
    early = 0,
    guard = 0,
    stepsTaken = 0,
    maxDamage = 0,
    firstKO = 0,
    turns = 0,
    firstAttack = 0,
    enemyTurns = 0
  let used = {},
    opening = 0
  const damaged = new Set(),
    effect = new Set()
  const party = c.state.field[0]
  const hp = party.threshold
  const before = JSON.stringify(j.party)
  const inputs = []
  while (!finished(c) && stepsTaken < steps && c.state.time.round <= cap) {
    ++stepsTaken
    const d = decision(c),
      a = d.auto ?? choice(c, d, used).cmd
    const round = c.state.time.round
    if (d.title === 'Your Turn') {
      turn ||= round
      if (a.type !== 'end') action ||= round
    }
    if (a.type === 'end' && c.stage === 'turn') {
      if (c.state.time.active === 'player') turns++
      else enemyTurns++
    }
    if (a.type === 'use') {
      const u = c.state.field.find((v) => v.id === a.id)
      const sk = u.catalog.find((v) => v.purchase.name === a.name).purchase
      if (sk.labels.includes('Attack')) {
        if (u.allied) {
          attacks++
          firstAttack ||= round
        } else {
          incoming++
          if (!action) early++
        }
      }
      if (u.allied && sk.labels.includes('Defend')) guard++
    }
    if (config.audit) inputs.push(a)
    const prior = c
    c = stepCombat(c, a)
    config.observe?.(prior, a, c)
    const owner = c.state.field[0]
    maxDamage = Math.max(maxDamage, owner.damage)
    if (!action) opening = Math.max(opening, owner.damage)
    for (const u of c.state.field)
      if (!u.allied && !u.body) {
        if (u.removed || u.defeated) {
          firstKO ||= round
          effect.add(u.id)
        }
        if (u.damage) damaged.add(u.id)
      }
  }
  if (config.audit) config.audit(spec, inputs, c)
  assert.equal(before, JSON.stringify(j.party))
  const won = +(c.stage === 'won')
  if (won) assert.equal(effect.size, enemies.length)
  const round = c.state.time.round
  const result = finished(c) ? c.stage : 'limit'
  return {
    form,
    draw,
    plans: plans.slice(0, form.length).join('|'),
    order,
    die: c.order[pos].die,
    position: pos + 1,
    init: c.order[pos].total,
    result,
    won,
    turn,
    action,
    attacks,
    incoming,
    early,
    guard,
    firstAttack,
    enemyTurns,
    turns,
    firstKO,
    down: effect.size,
    hit: damaged.size,
    hp,
    damage: c.state.field[0].damage,
    maxDamage,
    opening,
    round,
    steps: stepsTaken,
  }
}
export const stages = {
  later: { 185: ['j', 'hh', 'hhh'] },
  laterCheck: { 185: ['j', 'hh', 'hhh'] },
  crowd: { 200: ['hhh', 'hhhh'] },
  middle: { 145: ['e', 'fff'] },
  upper: { 175: ['hh'], 200: ['k', 'hh', 'jj'] },
  reverse: { 125: ['ff'], 140: ['fff'], 150: ['ffff', 'ee'] },
  check: { 125: ['ff', 'e'], 140: ['fff', 'e'], 150: ['b', 'ffff', 'ee'] },
  growth: { 175: ['j', 'ffff', 'ee'] },
  pilot: { 125: ['f', 'ff', 'e'], 140: ['e', 'ff', 'fff'], 150: ['b', 'h', 'fff', 'ffff', 'ee'] },
}
export function assigned(block, index) {
  return block >= 20 ? others[index % others.length] : pairs[index % pairs.length]
}
export function run(root, stage, block, offset = 0, stride = 1) {
  const dir = join(
    root,
    ['crowd', 'later', 'laterCheck'].includes(stage) ? 'extension' : 'data',
    stage + '-' + block
  )
  mkdirSync(dir, { recursive: true })
  const list = schedule(block)
  const original = block >= 20
  const specs = stages[stage]
  assert(specs)
  const started = Date.now()
  for (let task = offset; task < (original ? 60 : 64); task += stride) {
    const i =
      stage === 'reverse' ||
      stage === 'growth' ||
      stage === 'upper' ||
      stage === 'middle' ||
      stage === 'crowd'
        ? (task % 8) * 8 + Math.floor(task / 8)
        : task
    const seed = assigned(block, i)
    for (const arm of original ? ['take'] : ['take', 'universal']) {
      const dest = join(dir, i + '-' + arm + '.json')
      const rows = existsSync(dest) ? JSON.parse(readFileSync(dest, 'utf8')) : []
      const previous = rows.length
      for (const [target, forms] of Object.entries(specs)) {
        const j = checkpoint(root, seed, arm, +target)
        for (const form of forms) {
          if (rows.some((r) => r.target === +target && r.form === form)) continue
          try {
            const res = fight(j, list[i], form, { reverse: stage === 'reverse' })
            const { power, plan, attempt, stamina, innate, defend } = j.info
            rows.push({
              stage,
              block,
              index: i,
              seed,
              arm,
              plan,
              target: +target,
              power,
              attempt,
              stamina,
              innate,
              defend,
              ...res,
            })
            if (res.result === 'limit') console.warn('LIMIT', stage, block, i, seed, arm, target, form)
          } catch (e) {
            console.error({ stage, block, i, seed, arm, target, form })
            throw e
          }
        }
      }
      if (rows.length === previous) continue
      writeFileSync(dest, JSON.stringify(rows))
      console.log(
        i,
        seed,
        arm,
        rows.map((r) => r.won).join(''),
        Math.round((Date.now() - started) / 1000)
      )
    }
  }
}
if (import.meta.main) {
  const [root, stage, block, offset = '0', stride = '1'] = process.argv.slice(2)
  run(root, stage, +block, +offset, +stride)
}

// Test a deliberate pairing without editing the Enemy kits. Find actual
// siblings identical in all purchases except Piercing vs Electric and
// its bound Boons. Pair each one equally often with a matching Marksman.
import assert from 'node:assert/strict'
import { existsSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { stream } from '../../src/rules/construction.ts'
import { enemyPlan, generateEnemy } from '../../src/rules/enemy.ts'
import { outcome } from '../../src/rules/effects.ts'
import { rollEffects } from '../../src/rules/conditions.ts'
import { pairs, schedule } from '../review19/play.mjs'
import { town, trial } from './study.mjs'
const elements = ['Piercing', 'Electric']
function teams() {
  const r = stream(0x20aabaee),
    shooters = [[], []],
    found = [],
    byKit = new Map()
  for (let n = 0; n < 250000; n++) {
    const seed = r.draw(2 ** 32),
      plan = enemyPlan(seed)
    if (plan === 'Marksman') {
      const attack = generateEnemy(seed, 'Basic Elite').skills[0]
      const i = elements.findIndex((x) => attack.labels.includes('Amplify ' + x))
      if (i >= 0) shooters[i].push(seed)
    }
    if (plan !== 'Copper Swarm') continue
    const { skills, universal } = generateEnemy(seed, 'Basic Foe')
    const element = elements.findIndex((x) => skills[0].labels.includes(x))
    assert(element >= 0)
    const key = JSON.stringify([
      universal,
      skills.map((p) =>
        p.fn === 'Flaw' ? p : JSON.stringify(p).replaceAll(/piercing|electric/gi, 'TYPE')
      ),
    ])
    if (!byKit.has(key)) byKit.set(key, [])
    const group = byKit.get(key)
    group[element] ??= seed
    if (group[0] !== undefined && group[1] !== undefined) {
      found.push(group)
      byKit.delete(key)
    }
    if (found.length >= 16 && shooters.every((x) => x.length >= 16)) return { found, shooters }
  }
  throw Error('Missing matched pair')
}
const [root, offset = 0, stride = 1] = process.argv.slice(2)
const { found, shooters } = teams()
const dir = join(root, 'synergy')
mkdirSync(dir, { recursive: true })
const deck = schedule(202)
for (let k = +offset; k < 64; k += +stride) {
  const file = join(dir, k + '.json')
  if (existsSync(file)) continue
  const seed = pairs[k % 8],
    j = town(root, seed, 137.5)
  if (!j) continue
  const i = k % 16,
    element = Math.floor(k / 16) % 2
  const shooter = shooters[element][i]
  const rows = [true, false].map((match) => {
    const type = elements[match ? element : 1 - element]
    const partner = found[i][elements.indexOf(type)]
    const panel = { draw: deck[k].draw, seeds: [shooter, partner], plans: ['Marksman', 'Copper Swarm'] }
    let helped = 0,
      bonus = 0,
      hindered = 0,
      marked = 0
    const observe = (before, a, after) => {
      const f = before.state.stack.at(-1),
        player = before.state.field[0]
      const conditions = player.conditions
      if (
        conditions.some(
          (c) =>
            c.label === 'Amplify X' &&
            c.x === elements[element] &&
            c.static === undefined &&
            c.magnitude > 0
        )
      )
        marked = 1
      if (!f || f.event.resolved) return
      // Count only a real penalty on a declared Defend against the other unit.
      if (a.type === 'use' && a.id === 'player' && f.event.source === 'enemy0') {
        const skill = player.catalog.find((u) => u.purchase.name === a.name).purchase
        if (skill.labels.includes('Defend')) {
          const penalty = (list) => rollEffects(list, skill.labels, false).delta
          const bare = conditions.filter(
            (c) => !(c.label === 'Hinder X' && c.x === 'Defend' && c.static === undefined)
          )
          if (penalty(conditions) < penalty(bare)) hindered++
        }
      }
      if (a.type !== 'pass' || f.event.source !== 'enemy1' || !f.event.tags.includes('Attack')) return
      const effect = f.use.parts
        .find((t) => t.id === 'player')
        ?.effects.find((t) => t.effect.kind === 'Damage')?.effect
      if (!effect) return
      assert.equal(effect.label, type)
      const bare = conditions.filter(
        (c) => !(c.label === 'Amplify X' && c.x === elements[element] && c.static === undefined)
      )
      if (bare.length === conditions.length) return
      // Compare the already rolled hit with and without the transient mark.
      // Never mutate the combat, delete a personal Flaw or credit overkill.
      const change = (list) => {
        const r = outcome(
          list,
          {
            initial: f.event.initial,
            critical: f.critical,
            own: false,
            tags: f.use.tags,
            ...f.adjustments.get('player'),
          },
          effect
        )
        return r.success ? Math.min(r.final, player.threshold - player.damage) : 0
      }
      const gain = change(conditions) - change(bare)
      if (gain > 0 && after.state.field[0].damage > player.damage) {
        assert(match)
        helped++
        bonus += gain
      }
    }
    const x = trial(j, panel, 0, 'ef', k % 16 === 0, { observe })
    return { ...x, index: k, match, shooter, partner, type, marked, helped, bonus, hindered }
  })
  assert.equal(rows[0].order, rows[1].order)
  assert.equal(rows[0].die, rows[1].die)
  writeFileSync(file, JSON.stringify(rows))
  console.log(k, seed, rows.map((r) => [r.won, r.helped, r.hindered].join('/')).join(' '))
}

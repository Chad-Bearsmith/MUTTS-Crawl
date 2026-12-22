// Compare the new signature with the preceding generator and with the same
// purchase left idle. Only player choices change. Combat always uses reportStep.
import assert from 'node:assert/strict'
import { pool } from '../review36/pairs.mjs'
import { choice } from '../review12.mjs'
import { assembleStarter } from '../../src/rules/starters.ts'
import { generateEnemy } from '../../src/rules/enemy.ts'
import { compile, stream } from '../../src/rules/construction.ts'
import { party, stepParty } from '../../src/rules/party.ts'
import { bonus } from '../../src/journey/goods.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { combat, finished, reportStep } from '../../src/rules/combat.ts'
import { active, nameOf } from '../../src/rules/conditions.ts'

const unit = (c, id) => c.state.field.find((u) => u.id === id)
const flags = (u, kind) =>
  new Map(
    active(u.conditions)
      .filter((a) => a.kind === kind)
      .map((a) => [nameOf(a), a.magnitude])
  )
function increased(a, b, kind) {
  const old = flags(a, kind)
  return [...flags(b, kind)].some(([k, n]) => n > (old.get(k) ?? 0))
}
export function fight(player, foe, seed, mute = false, apart = false, cover = 'both') {
  const child = player.independent.at(-1),
    id = 'player/' + child.ownerSkill,
    p = child.skills[0]
  const signature = JSON.stringify([id, p.name])
  const has = (t) => p.labels.includes(t)
  const mine = (a) => a.type === 'use' && a.id === id && a.name === p.name
  let c = combat({ player, seed, variedFlaws: true, enemies: [{ id: 'enemy0', build: foe }] })
  const independent = unit(c, id)
  const own = independent.body.labels.includes('Self-Directed')
  const shared = !own && p.fn === 'Action'
  let sharedTurn = -1
  const r = { role: p.name, own, used: 0, paid: 0, helped: 0, crit: 0, down: 0, apart: 0, steps: 0 }
  const used = {}
  let lastGrant = -1
  r.again = 0
  while (!finished(c) && c.stage !== 'defeat') {
    assert(++r.steps < 3000, 'unresolved ' + seed + ' ' + p.name)
    const d = decision(c),
      pet = unit(c, id),
      owner = unit(c, 'player')
    const frame = c.state.stack.at(-1),
      e = frame?.event
    let cmd = d.auto
    if (!cmd) {
      const options = d.options.filter((o) => !mine(o.cmd))
      const possible = d.options.filter(({ cmd: a }) => {
        if (!mine(a)) return false
        if (shared) {
          // Same single attempt, only with AP left over for the owner.
          if (owner.ap < 2 || sharedTurn === c.state.time.turn || a.choice.ownAP !== 0) return false
        } else if (own ? a.choice.ownAP !== 1 : !a.choice.free) return false
        const target = a.choice.targets[0]
        if (has('Hidden') && has('2 Targets'))
          return (
            a.choice.targets.includes('player') &&
            a.choice.targets.includes(id) ===
              (cover === 'both' || (cover === 'rotate' && pet.damage > 0))
          )
        if (has('Oppose'))
          return !e.resolved && e.source === 'enemy0' && target === 'enemy0' && e.initial >= 0
        if (has('Attack')) return target === 'enemy0' && !unit(c, target).defeated
        if (has('Support'))
          return (
            !e.resolved &&
            e.source === 'player' &&
            target === (e.targets.includes('enemy0') ? 'enemy0' : 'player') &&
            !(frame.critical && e.initial < 0)
          )
        if (target !== 'player') return false
        if (has('Defend')) return !e.resolved && e.initial >= 0 && e.source === 'enemy0'
        if (has('Recover')) return owner.damage > 0
        return !e || e.source === 'player' || (e.source === 'enemy0' && e.targets.includes('player'))
      })
      const pick =
        possible.find(
          (o) => o.cmd.choice.interpose && pet.threshold - pet.damage > owner.threshold - owner.damage
        ) ?? possible[0]
      if (!mute && pick) cmd = pick.cmd
      else cmd = choice(c, { ...d, options }, used).cmd
      if (cmd.type === 'deploy') {
        const gap = Number(apart && pet.body.labels.includes('Detached'))
        cmd =
          options.find(
            (o) =>
              o.cmd.zone === cmd.zone &&
              o.cmd.independents[id] != null &&
              Math.abs(o.cmd.independents[id] - cmd.zone) === gap
          )?.cmd ?? cmd
        r.apart = +(cmd.independents[id] !== cmd.zone)
      }
    }
    const { next, result } = reportStep(c, cmd)
    const after = unit(next, id),
      leader = unit(next, 'player')
    if (mine(cmd)) {
      assert(!mute)
      r.used++
      if (
        cmd.choice.interpose &&
        e?.targets.includes('player') &&
        next.state.stack.at(-2)?.event.targets.includes(id) &&
        !next.state.stack.at(-2)?.event.targets.includes('player')
      )
        r.redirected = (r.redirected ?? 0) + 1
      if (own) {
        assert(!cmd.choice.free && cmd.choice.ownAP === 1 && pet.ap > 0)
        assert.equal(owner.ap, leader.ap)
        if (!next.critical) assert(after.ap < pet.ap)
        if (lastGrant === pet.grantTurn) r.again++
        lastGrant = pet.grantTurn
        r.paid++
      } else if (shared) {
        assert.equal(cmd.choice.ownAP, 0)
        sharedTurn = c.state.time.turn
        if (!next.critical) assert(leader.ap < owner.ap)
      } else {
        assert(cmd.choice.free)
        if (leader.ap < owner.ap) {
          assert(next.state.stack.at(-1)?.critical && next.state.stack.at(-1).event.initial < 0)
          r.crit++
        }
      }
    }
    if (cmd.type === 'critical' && own && c.critical?.use?.id === id && c.critical.use.name === p.name) {
      assert.equal(leader.ap, owner.ap)
      if (cmd.effect !== 'free') assert(after.ap < pet.ap)
    }
    if (frame?.skill === signature && result?.results) {
      if (result.delayed?.length) r.scheduled = (r.scheduled ?? 0) + result.delayed.length
      let changed = false
      for (const group of result.results) {
        const t = unit(c, group.id),
          u = unit(next, group.id)
        if (!t) continue
        const ally = t.allied
        if (
          (ally ? t.damage > u.damage : t.damage < u.damage) ||
          t.zone !== u.zone ||
          increased(t, u, ally ? 'Boon' : 'Bane') ||
          increased(u, t, ally ? 'Bane' : 'Boon')
        )
          changed = true
        if (has('Support') || has('Defend') || has('Oppose')) {
          const key = has('Support') ? 'support' : 'opposition'
          const before = c.state.stack.at(-2)?.adjustments.get(t.id)?.[key] ?? []
          const added = next.state.stack.at(-2)?.adjustments.get(t.id)?.[key]?.slice(before.length)
          if (added?.some((v) => v > 0)) changed = true
        }
      }
      if (changed) r.helped++
    }
    if (after.defeated) r.down = 1
    c = next
  }
  return { ...r, won: +(c.stage === 'won'), rounds: c.state.time.round }
}

const { pc, en } = pool(8)
const plans = [...pc.entries()],
  foes = [...en.values()]
const starts = plans.filter(([, cards]) => assembleStarter(cards[0].card).independent.length)
export function draw(i, modern = true, tier = 'Basic Foe') {
  const reward = i >= 512,
    j = i % 64,
    k = Math.floor(i / 64) % 8
  const [plan, list] = reward ? plans[j] : starts[k]
  const { seed, card } = list[reward ? k : j % 8]
  const mode = modern === 'adaptive' ? modern : modern ? 'varied' : true
  let b = assembleStarter(card, seed, false, mode)
  const rng = stream(i + 40001),
    ticket = rng.draw(2 ** 32),
    dice = rng.draw(2 ** 32)
  if (reward) {
    const s = party(b, seed)
    s.partners = mode
    b = stepParty(s, bonus(s, { kind: 'Independent', tier, seed: ticket, relief: false })).build
  }
  const enemy = foes[(j + 11 * k) % 64][(j + k) % 8]
  return { plan, b, foe: generateEnemy(enemy, 'Basic Foe', undefined, false, true), dice }
}
if (import.meta.main) {
  const [mode = 'new', start = 0, end = 1024, stride = 1] = process.argv.slice(2)
  for (let i = +start; i < +end; i += +stride) {
    const { plan, b, foe, dice } = draw(i, mode.startsWith('adaptive') ? 'adaptive' : mode !== 'old')
    if (mode === 'shared') {
      const k = b.skills.findIndex((p) => p.name === b.independent.at(-1).ownerSkill)
      const body = b.skills[k]
      if (!body.labels.includes('Self-Directed')) continue
      b.skills[k] = compile(
        body.name,
        body.points,
        body.bindings.filter(
          (t) => !['independent.autonomous-n', 'independent.self-directed'].includes(t.id)
        ),
        { purpose: body.purpose }
      )
      assert.equal(b.skills[k].total - body.total, 25)
    }
    try {
      console.log(
        JSON.stringify({ i, plan, ...fight(b, foe, dice, mode.endsWith('mute'), i % 2 === 1) })
      )
    } catch (e) {
      console.error(i, plan, b.independent.at(-1).skills[0].labels)
      throw e
    }
  }
}

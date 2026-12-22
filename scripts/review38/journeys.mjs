import { valleyJourney } from '../valley-fixture.ts'
import { enterDungeon } from '../belfry.ts'
import { party } from '../../src/rules/party.ts'
import { exampleBuild } from '../../tests/workshop.ts'
// Isolated personal-offer adapter. Begin at a reproducible defeat on the
// published build. Keep unmodified saves and the prototype command log apart.
import assert from 'node:assert/strict'
import { advance, journey, encode, restore } from '../../src/journey/journey.ts'
import { parseSave } from '../../src/journey/saves.ts'
import { visit, use } from '../play-route.ts'
import { clearGuard } from '../belfry.ts'
import { pick } from '../policy.ts'
import { preview, proposal } from './personal.mjs'
import { finds } from '../../src/journey/spoils.ts'
function risk(seed) {
  let j = visit(journey(seed, 0), 16)
  if (seed === 1) for (const i of [2, 5, 4, 3]) j = use(j, i)
  return clearGuard(j, (run) => {
    while (run.battle.combat.stage !== 'defeat') {
      const b = run.battle
      if (!b.next.options.length) return null
      assert(b.picks.length < 200)
      const options = b.next.options
      const cmd =
        seed === 1
          ? pick(b)
          : (options.find((q) => q.cmd.type === 'pass') ??
            options.find((q) => q.cmd.type === 'end') ??
            options[0])
      run = advance(run, { type: 'pick', index: options.indexOf(cmd) })
    }
    return run
  })
}
function evidence(run) {
  const { combat: c, log } = run
  const seen = {
    first: c.order[0].id === 'player',
    used: [],
    boons: [],
    banes: [],
    hits: [],
    bolsters: [],
    healers: [],
    cleansers: [],
    lost: [],
  }
  for (const e of log) {
    if (e.pending) continue
    const src = c.state.field.find((u) => u.id === e.source)
    const own = c.player.skills.find((p) => (p.displayName ?? p.name) === e.title)
    if (e.source === 'player' && own) {
      seen.used.push(own.name)
      if (e.round === c.state.time.round && e.results.some((x) => x.kind === 'Defend' && !x.success))
        seen.failed = own.name
    }
    for (const q of e.results) {
      if (q.id !== 'player' || q.delayed || !q.success || q.value <= 0) continue
      const delta = e.changes.find(
        (x) => x.id === 'player' && (q.kind === 'Recover' ? x.kind === 'Damage' : x.name === q.label)
      )
      if (src && !src.allied) {
        if (q.kind === 'Damage') seen.hits.push(q.label.replace(/ Damage$/, ''))
        if (q.kind === 'Bane') seen.banes.push(q.label)
        if (q.kind === 'Remove' && delta?.kind === 'Boon' && (delta.before ?? 0) > (delta.after ?? 0)) {
          seen.stripped = true
          seen.lost.push(q.label)
        }
      }
      if (e.source !== 'player' || !own || own.labels.includes('Unreducable')) continue
      if (q.kind === 'Recover' && delta?.before > delta?.after) {
        seen.heal = true
        seen.healers.push(own.name)
      }
      if (q.kind === 'Boon' && delta?.after) {
        seen.boons.push(q.label)
        seen.bolsters.push(own.name)
      }
      if (q.kind === 'Remove' && delta?.kind === 'Bane' && (delta.before ?? 0) > (delta.after ?? 0)) {
        seen.cleansed = true
        seen.cleansers.push(own.name)
      }
    }
    if (!src || src.allied) continue
    if (e.results.some((q) => q.id === 'player' && q.kind === 'Bane' && q.success && q.value > 0))
      seen.bane = true
    const hit = e.results.find(
      (q) => q.id === 'player' && q.kind === 'Damage' && q.success && q.value > 0 && !q.delayed
    )
    const delta = e.changes.find(
      (q) => q.kind === 'Damage' && q.id === 'player' && q.after === q.threshold
    )
    if (
      hit &&
      delta &&
      hit.value >= delta.after - delta.before &&
      e.changes.some((q) => q.kind === 'Defeated' && q.id === 'player')
    ) {
      seen.type = hit.label.replace(/ Damage$/, '')
      seen.recurs = !src.defeated && !src.removed
    }
  }
  seen.otherDamage = seen.hits.filter((t) => t !== seen.type)
  return seen
}
function study(original, commands) {
  const j = parseSave(original)
  const b = j.battle
  assert.equal(b.combat.stage, 'defeat')
  b.combat.offer = proposal(b.combat.player, b.combat.seed, evidence(b)).p
  return commands.reduce(advance, j)
}
const out = []
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
  if (out.length >= 6) break
  const current = risk(seed)
  if (!current?.battle) continue
  const raw = encode(current)
  const oldOffer = current.battle.combat.offer
  assert.deepEqual(parseSave(raw).battle.combat.offer, oldOffer)
  const next = study(raw, [])
  const p = next.battle.combat.offer
  const commands = []
  function apply(cmd) {
    commands.push(cmd)
    const before = study(raw, commands.slice(0, -1))
    const result = advance(before, cmd)
    const replayed = study(raw, JSON.parse(JSON.stringify(commands)))
    assert.deepEqual(result.party, replayed.party)
    assert.deepEqual(result.battle?.combat.offer, replayed.battle?.combat.offer)
    return result
  }
  apply({ type: 'pick', index: 0 })
  const back = apply({ type: 'pick', index: 0 })
  assert.deepEqual(back.battle.combat.offer, p)
  const accepted = apply({ type: 'pick', index: 1 })
  assert.equal(accepted.battle.combat.stage, 'survived')
  const left = apply({ type: 'finish' })
  assert.equal(left.place, 'town')
  assert.equal(left.party.wealth, 100)
  assert.equal(left.party.field[0].defeated, true)
  assert(!left.dungeon && !left.training && !left.earnings)
  assert(!finds(left).length)
  assert.deepEqual(
    left.party.build.skills.find((q) => q.name === p.name),
    p
  )
  assert.throws(() => advance(left, { type: 'explore', native: true }))
  assert.throws(
    () => advance(left, { type: 'flaw', name: p.name, method: 'remove' }),
    /Insufficient Wealth/
  )
  const quote = preview(left.party, p.name)
  const treated = apply({ type: 'flaw', name: p.name, method: 'reduce' })
  assert.equal(treated.party.wealth, 100 - quote.cost)
  assert.equal(treated.party.build.skills.find((q) => q.name === p.name).magnitude, p.magnitude - 1)
  const cure = advance(
    { ...treated, party: { ...treated.party, wealth: 500 } },
    { type: 'flaw', name: p.name, method: 'remove' }
  )
  assert(!cure.party.wealth && !cure.party.build.skills.some((q) => q.name === p.name))
  const relief = advance({ ...left, relief: 1 }, { type: 'flaw', name: p.name, method: 'reward' })
  assert(
    !relief.relief &&
      relief.party.wealth === 100 &&
      !relief.party.build.skills.some((q) => q.name === p.name)
  )
  const well = apply({ type: 'townRest' })
  assert(!well.party.field[0].defeated)
  // Replay the unchanged published save via both sides of the 0.8.22 boundary.
  const old = advance(advance(parseSave(raw), { type: 'pick', index: 1 }), { type: 'finish' })
  assert.deepEqual(parseSave(encode(old)).party, old.party)
  const prior = advance(old, { type: 'flaw', name: oldOffer.name, method: 'reduce' })
  assert.deepEqual(parseSave(encode(prior)).party, prior.party)
  if (seed === 1) {
    const archived = JSON.parse(encode(old))
    delete archived.economyFrom
    const historical = restore(JSON.stringify(archived))
    assert(
      historical.party.build.skills
        .find((q) => q.name === 'Rattled')
        .labels.includes('Hinder Acid Crook')
    )
    archived.history.splice(-2)
    assert.deepEqual(restore(JSON.stringify(archived)).battle.combat.offer, oldOffer)
  }
  assert.deepEqual(encode(current), raw)
  out.push({
    seed,
    original: oldOffer.labels,
    proposal: p.name,
    tags: p.labels,
    cost: quote.cost,
    steps: commands.length,
    gear: finds(current).length,
  })
}
assert(out.length >= 4)
// Same controlled Critical Failure as tests/downtime.test.ts.
const j = enterDungeon(valleyJourney(40, 0))
j.party = party(exampleBuild(14), 43)
j.party.field[0].damage = j.party.field[0].threshold - 1
j.earnings = 13
const fallen = advance(advance(j, { type: 'beginCamp' }), { type: 'activity', actor: 'player' })
assert(fallen.camp.offer)
const t = proposal(fallen.party.build, fallen.party.rng)
assert.equal(t.family, 'Initiative')
fallen.camp.offer = t.p
assert.equal(advance(fallen, { type: 'campDefeat', choice: 'death' }).place, 'dead')
const exit = advance(fallen, { type: 'campDefeat', choice: 'consequence' })
assert.equal(exit.party.wealth, 87)
assert.equal(exit.place, 'town')
assert(exit.party.field[0].defeated)
assert.deepEqual(exit.party.build.skills.at(-1), t.p)
assert(!advance(exit, { type: 'townRest' }).party.field[0].defeated)
console.log(JSON.stringify({ combat: out, camp: t.p.labels }, null, 2))

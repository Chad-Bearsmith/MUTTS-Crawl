// Review 35. Real save replay where available, then controlled boundary cases.
// Never write to the playtest or replace the real game generator.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { journey, advance, encode, restore, townStock } from '../../src/journey/journey.ts'
import { resale, stock } from '../../src/journey/goods.ts'
import { consequence } from '../../src/rules/combat.ts'
import { here } from '../../src/dungeon/explore.ts'
import { visit, use, approach } from '../play-route.ts'
import { options } from '../../src/dungeon/downtime.ts'
import { players } from '../review27/fixtures.mjs'
const dir = '.artifacts/review35/'
const check = (j) => {
  const raw = encode(j)
  assert.equal(encode(restore(raw)), raw)
}
const out = {}
const act = (j, type, more = {}) => advance(j, { type, ...more })
const bind = (p) => p.bindings.find((b) => b.id === 'flaw-bane.hinder-x')?.x
const save = (name) => restore(readFileSync(dir + name + '.json', 'utf8'))
function linked(j) {
  const flaw = j.party.build.skills.find((p) => p.fn === 'Flaw')
  const name = bind(flaw),
    skill = { name }
  assert.throws(() => act(j, 'resell', { skill }), /Missing dependency/)
  return { name, flaw, skill }
}
{
  const j = save('blocked-3-16')
  const { name, flaw, skill } = linked(j)
  const cost = resale(j.party, skill).price
  // Controlled treatment budget. Starting survivors cannot yet afford full relief.
  const funded = { ...j, party: { ...j.party, wealth: 550 } }
  const cure = (j, method) => act(j, 'flaw', { name: flaw.name, method })
  const clear = cure(funded, 'remove')
  assert.equal(clear.party.wealth, 0)
  assert.equal(act(clear, 'resell', { skill }).party.wealth, cost)
  const reduced = cure(funded, 'reduce')
  assert.equal(reduced.party.wealth, 500)
  assert.equal(cure(reduced, 'remove').party.wealth, 0)
  assert.equal(cure({ ...j, relief: 1 }, 'reward').party.wealth, j.party.wealth)
  out.locked = {
    seed: j.seed,
    name,
    flaw: flaw.name,
    fp: flaw.points,
    sale: cost,
    wealth: j.party.wealth,
  }
}
{
  const j = save('blocked-30-17')
  const { name, skill } = linked(j)
  const [pc, child] = j.party.field
  const given = act(j, 'transfer', { name, from: pc.id, to: child.id })
  const sold = act(given, 'resell', { skill: { ...skill, independent: child.body.name } })
  check(sold)
  assert(sold.party.build.skills.some((p) => p.fn === 'Flaw' && bind(p) === name))
  out.transferred = {
    name,
    seed: j.seed,
    via: child.body.name,
    gain: sold.party.wealth - j.party.wealth,
  }
}
{
  // Only the damage and initial use counter are controlled. Declare the last
  // use through the normal Downtime command and actually reconcile inventory.
  let j = save('blocked-35-17')
  const { name, skill } = linked(j)
  j = visit(act(j, 'townRest'), 17)
  const pc = j.party.field[0],
    item = pc.catalog.find((p) => p.purchase.name === name)
  const prices = []
  for (let n = 0; n < 5; n++) {
    item.uses.permanent = n
    prices.push(resale(j.party, skill).price)
  }
  pc.damage = 20
  j = act(j, 'beginCamp')
  const targets = options(j.party, pc.id, name)[0]
  assert(targets)
  j = act(j, 'activity', { actor: pc.id, skill: name, targets })
  if (j.camp.critical) j = act(j, 'campCritical', { choice: 'double' })
  j = act(j, 'endCamp')
  assert(!j.party.build.skills.some((p) => p.name === name))
  assert(j.party.build.skills.some((p) => p.fn === 'Flaw' && bind(p) === name))
  out.consumed = { name, seed: j.seed, prices }
}
{
  let purchases = 0,
    flees = 0,
    held = 0,
    checked = 0
  const examples = []
  for (const { seed, choice } of players.slice(0, 32)) {
    for (const index of [16, 17]) {
      let j = visit(journey(seed, choice), index)
      const m = here(j.dungeon),
        merchant = m.sites.findIndex((t) => t.kind === 'merchant')
      if (merchant < 0) continue
      const slot = m.sites.findIndex((t) => t.kind === 'valve')
      j = use(j, slot)
      for (const [i, t] of m.sites.entries()) if (['secret', 'chest'].includes(t.kind)) j = use(j, i)
      const prior = j.earnings
      let item,
        paid = 0
      const list = stock(m.sites[merchant].seed, 0, false, j.party)
      const buy = list.findIndex(
        (w) => w.price <= j.party.wealth && !j.party.build.skills.some((p) => p.name === w.skill.name)
      )
      if (buy >= 0) {
        item = list[buy].skill.name
        paid = list[buy].price
        j = act(approach(j, merchant), 'useSite', { index: merchant, buy })
        assert.equal(j.earnings, Math.max(0, prior - paid))
        purchases++
        held += Math.min(paid, prior)
      }
      const foe = m.spawns.findIndex((s) => !s.guardian)
      j = act(approach(j, foe, true), 'engage', { index: foe })
      j = act(j, 'flee')
      assert(!j.earnings && !j.dungeon && j.place === 'town' && j.market.cycle === 0)
      assert.equal(j.party.wealth, 100 - Math.max(0, paid - prior))
      if (item) assert(j.party.build.skills.some((p) => p.name === item))
      flees++
      if (flees % 8 === 1) {
        check(j)
        checked++
      }
      if (paid > 0 && prior > 0)
        examples.push({ seed, choice, index, prior, paid, item, bank: j.party.wealth })
    }
  }
  out.flee = { purchases, flees, held, checked, examples }
}
{
  // Counterfactual. Preserve name order and the same consequence roll, removing only gear from its candidate list.
  let rolls = 0,
    hits = 0,
    after = 0
  for (const { seed, choice } of players) {
    const j = act(journey(seed, choice), 'buy', { index: 1 }),
      pc = j.party.field[0]
    const tonic = townStock(j)[1].skill.name
    const durable = {
      ...pc,
      catalog: pc.catalog.filter(
        (i) =>
          !i.purchase.labels.includes('Transferable') &&
          !i.purchase.bindings.some((t) => ['reward.uses', 'reward-restriction.no-reset'].includes(t.id))
      ),
    }
    for (let n = 0; n < 64; n++) {
      const x = consequence(pc, n),
        y = consequence(durable, n)
      assert.equal(x.points, y.points)
      assert.equal(y.points, 55)
      hits += Number(bind(x) === tonic)
      after += Number(bind(y) === tonic)
      rolls++
    }
  }
  assert.equal(after, 0)
  out.rattled = { rolls, hits, after }
}
writeFileSync(dir + 'probes.json', JSON.stringify(out))
console.log(out)

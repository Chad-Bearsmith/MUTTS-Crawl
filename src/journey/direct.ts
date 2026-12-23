import { fixedPersonalSkill, independentGear } from '../rules/equipment.ts'
import { decision } from '../encounters/decisions.ts'
import { townResidents } from './characters.ts'
import { validLimit } from './economy.ts'
import { budget } from '../rules/creation.ts'
import { item } from './goods.ts'
import { lookup } from '../rules/library.ts'
import type { Purchase } from '../rules/construction.ts'
import type { Unit } from '../rules/runtime.ts'
import type { Combat } from '../rules/combat.ts'
import { height, width } from '../world/scale.ts'
import { generatorOf, models, supportedGenerator, type Journey } from './journey.ts'
import { checksum, pack, unpack } from './stateCodec.ts'

// SRD 42 stores ×5 thresholds and typed per-recipient effect outcomes.
export const stateVersion = 'journey-v20'
// Applies only to external files. Playing and local Continue have no replay budget.
export const importBytes = 32_000_000

export function currentState(j: Journey): Journey {
  return { ...j, history: [], rules41From: 0, economyFrom: 0, equipmentFrom: 0, scalingFrom: 0 }
}

export function encodeState(j: Journey) {
  // Preserve the current combat and the results still awaiting confirmation.
  // Recompute legal menu options from the state on load, never from a file.
  const { history, rules41From, economyFrom, equipmentFrom, scalingFrom, ...state } = j
  const data = {
    version: stateVersion,
    generator: generatorOf(j),
    state: pack({
      ...state,
      ...(j.battle ? { battle: { ...j.battle, next: undefined } } : {}),
    }),
  }
  return JSON.stringify({ ...data, checksum: checksum(JSON.stringify(data)) })
}

function check(ok: unknown): asserts ok {
  if (!ok) throw Error('Invalid Journey state')
}
const count = (n: number) => Number.isSafeInteger(n) && n >= 0
const seed = (n: number) => count(n) && n <= 0xffffffff
function purchase(p: Purchase) {
  check(typeof p.name === 'string' && p.name && typeof p.fn === 'string' && count(p.points))
  check(Array.isArray(p.labels) && Array.isArray(p.bindings) && Array.isArray(p.uncredited))
  for (const b of p.bindings) lookup(b.id)
}
function field(units: Unit[]) {
  check(Array.isArray(units) && units.length > 0)
  const ids = new Set<string>()
  for (const u of units) {
    check(typeof u.id === 'string' && !ids.has(u.id))
    ids.add(u.id)
    check(count(u.damage) && count(u.threshold) && Array.isArray(u.conditions) && Array.isArray(u.marks))
    check(Number.isSafeInteger(u.ap) && Array.isArray(u.catalog) && Array.isArray(u.held))
    for (const item of [...u.catalog, ...u.held]) {
      purchase(item.purchase)
      check(item.uses && count(item.uses.count))
    }
  }
  check(ids.has('player'))
}
function combat(c: Combat) {
  const s = c.state
  check(Array.isArray(c.order) && c.order.length && Array.isArray(s.stack) && seed(s.rng))
  check(s.turns instanceof Map && s.lastRound instanceof Map && s.recovery instanceof Set)
  check(
    [
      'deploy',
      'deploymentSkills',
      'roundStart',
      'turn',
      'turnEnd',
      'roundEnd',
      'defeat',
      'confirm',
      'survived',
      'dead',
      'objective',
      'won',
    ].includes(c.stage)
  )
  field(s.field)
}

// Before the Crawl round change, v19 combats carried an empty ambush list,
// deployment was 1 and play started at 3. Convert a loaded battle once,
// including its pending results. Entries can be shared by several snapshots.
function restoreRounds(battle: NonNullable<Journey['battle']>) {
  if (!('surprise' in battle.combat)) return
  const round = (n: number) => Math.max(0, n - 2)
  const seen = new Set<object>()
  function shift(record: { round?: number }) {
    if (record.round === undefined || seen.has(record)) return
    seen.add(record)
    record.round = round(record.round)
  }
  function boundary(at?: { type: string; number?: number }) {
    if (!at || seen.has(at) || (at.type !== 'roundStart' && at.type !== 'roundEnd')) return
    seen.add(at)
    at.number = round(at.number!)
  }
  for (const { combat: c, log } of [battle, ...(battle.review ?? [])]) {
    log.forEach(shift)
    if (!('surprise' in c)) continue
    delete c.surprise
    const s = c.state
    shift(s.time)
    for (const [id, n] of s.lastRound) s.lastRound.set(id, round(n))
    for (const u of s.field) for (const item of [...u.catalog, ...u.held]) shift(item.uses)
    if (c.evidence?.failedRound !== undefined) c.evidence.failedRound = round(c.evidence.failedRound)
    boundary(c.critical?.use.choice.delayUntil)
    for (const item of [...s.skills, ...s.conditions]) boundary(item.due)
    for (const job of [...s.suspended, ...s.jobs]) {
      if ('at' in job) {
        boundary(job.at)
        boundary(job.item.due)
      }
    }
  }
  for (const beat of battle.review ?? []) shift(beat.entry)
}

function validate(j: Journey, generator: string) {
  check(
    seed(j.seed) &&
      [0, 1, 2].includes(j.choice) &&
      supportedGenerator(generator) &&
      generatorOf(j) === generator
  )
  const { name, model } = j.identity
  check(
    typeof name === 'string' &&
      name.trim() &&
      name.length <= 20 &&
      !/[\x00-\x1f]/.test(name) &&
      models.includes(model)
  )
  check(j.looks.player.name === name && j.looks.player.form.name === model)
  check(['town', 'world', 'belfry', 'dead'].includes(j.place) && typeof j.message === 'string')
  const { party: p, world: w, dungeon: d, battle: b } = j
  check(
    [j.visits, j.wins, j.streak, j.earnings, j.relief, p.wealth, j.market.cycle, w.completions].every(
      count
    )
  )
  check(Array.isArray(j.sold) && Array.isArray(j.market.build.skills))
  if (j.market.limit !== undefined) check(validLimit(j.market.limit))
  if (j.market.owned !== undefined) {
    const { owned, partners } = j.market
    check(Array.isArray(owned) && Array.isArray(partners))
    for (const entry of owned) check(typeof entry.name === 'string' && count(entry.points))
    for (const name of partners) check(typeof name === 'string')
    for (const x of j.market.build.skills) purchase(x as Purchase)
  }
  check(
    p.live === true && seed(p.rng) && ['play', 'improve'].includes(p.phase) && Array.isArray(p.marks)
  )
  check(
    Array.isArray(p.build.universal) &&
      Array.isArray(p.build.skills) &&
      Array.isArray(p.build.independent)
  )
  for (const u of ['Health', 'Stamina']) check(p.build.universal.some((x) => x.name === u))
  for (const x of [...p.build.universal, ...p.build.skills]) purchase(x)
  for (const partner of p.build.independent) {
    const body = p.build.skills.find((x) => x.fn === 'Independent' && x.name === partner.ownerSkill)
    check(body)
    if (independentGear(body)) {
      check(partner.skills.length > 0 && partner.skills.every(fixedPersonalSkill))
    }
    for (const x of [...partner.skills, ...partner.flaws]) purchase(x)
  }
  field(p.field)
  check(p.field[0].id === 'player' && p.field[0].allied)
  if (p.pending) {
    check(Array.isArray(p.pending.choices))
    item(p, p.pending.skill)
    for (const tag of p.pending.choices) lookup(tag.id)
  }
  if (j.evolution) {
    check(typeof j.evolution.title === 'string' && typeof j.evolution.tag === 'string')
    item(p, j.evolution.ref)
  }
  for (const offer of [j.offer, ...(j.otherOffers ?? []), ...(j.alternatives ?? [])]) {
    if (!offer) continue
    if (offer.type === 'awardSkill') purchase(offer.skill)
    else {
      check(offer.type === 'awardTag')
      item(p, offer.skill)
      lookup(offer.tag.id)
      if (offer.companion) lookup(offer.companion.id)
    }
  }
  check(
    Array.isArray(w.epochs) &&
      Array.isArray(w.cleared) &&
      Array.isArray(w.groups) &&
      Array.isArray(w.tiers) &&
      Array.isArray(w.rivals)
  )
  check(count(w.pos) && w.pos < width * height && count(w.facing) && w.facing < 4)
  if (j.place === 'world' || d) check(count(w.foot!) && w.foot! < width * height * 64)
  const residents = townResidents(j.seed, model, w.regional)
  check(
    count(w.town) &&
      w.town < residents.length &&
      JSON.stringify(residents) === JSON.stringify(j.residents)
  )
  check((j.place === 'belfry') === !!d)
  check(!j.training || j.place === 'town')
  if (d) {
    check(count(d.level) && d.level < d.depth && count(d.scenes) && d.scenes <= 3 && count(d.foot!))
    check(
      Array.isArray(d.maps) &&
        Array.isArray(d.floors) &&
        d.maps.length === d.depth &&
        d.floors.length === d.depth
    )
    if (d.wealthBP !== undefined) {
      const final = d.maps.at(-1)?.spawns.find((e) => e.guardian)
      check(final && validLimit(d.wealthBP) && budget(final.tier).limit === d.wealthBP)
      check(Array.isArray(d.traderKit?.build.skills))
      for (const p of d.traderKit!.build.skills) {
        check(Array.isArray(p.labels) && Array.isArray(p.bindings))
        for (const t of p.bindings) lookup(t.id)
      }
    } else check(!d.traderKit)
    for (const [i, map] of d.maps.entries()) {
      check(
        map.ground instanceof Set &&
          map.flood instanceof Set &&
          map.bridges instanceof Set &&
          map.vertical instanceof Set
      )
      const f = d.floors[i]
      check(Array.isArray(map.spawns) && Array.isArray(map.sites) && Array.isArray(map.rooms))
      check(
        count(f.clock) &&
          Array.isArray(f.positions) &&
          f.positions.length === map.spawns.length &&
          Array.isArray(f.seen)
      )
    }
  }
  if (j.camp) check(d && !b && Array.isArray(j.camp.log) && j.camp.used)
  if (b) {
    check(['world', 'belfry'].includes(j.place) && Array.isArray(b.log) && Array.isArray(b.picks))
    combat(b.combat)
    check(b.cast.player && b.contract && seed(b.contract.seed))
    if (b.review) {
      check(Array.isArray(b.review))
      for (const beat of b.review) {
        check(
          beat.confirm && beat.entry && Array.isArray(beat.log) && Array.isArray(beat.facing.targets)
        )
        combat(beat.combat)
      }
    }
    restoreRounds(b)
    b.next = decision(b.combat)
    check(!b.next.auto)
  }
  Object.freeze(j.identity)
  j.residents.forEach(Object.freeze)
  Object.freeze(j.residents)
}
export function decodeState(raw: string): Journey {
  const { version, generator, state, checksum: expected } = JSON.parse(raw)
  check(version === stateVersion && expected === checksum(JSON.stringify({ version, generator, state })))
  const decoded = unpack(state) as Journey
  check(
    !(
      'history' in decoded ||
      'rules41From' in decoded ||
      'economyFrom' in decoded ||
      'equipmentFrom' in decoded ||
      'scalingFrom' in decoded
    )
  )
  const j = currentState(decoded)
  validate(j, generator)
  return j
}

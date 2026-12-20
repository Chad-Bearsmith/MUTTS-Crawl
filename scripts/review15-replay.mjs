// Verify compressed command histories, including each recorded checkpoint.
// Fork the last offered exchange per tier in the keep route before seeing dice.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import { serialize } from 'node:v8'
import { journey, advance, encode } from '../src/journey/journey.ts'
import { item } from '../src/journey/goods.ts'
import { primary, summary, seeds } from './review15-earn.mjs'
import { load } from './review13.mjs'
const [out, start = '0', stride = '1', ...routes] = process.argv.slice(2)
const path = (key) => join(out, key + '.gz')
const read = (key) => gunzipSync(readFileSync(path(key))).toString()
const write = (key, data) => writeFileSync(path(key), gzipSync(data))
for (const [n, seed] of seeds.entries()) {
  if (n % +stride !== +start) continue
  for (const route of routes) {
    const key = seed + '-' + route
    if (!existsSync(path(key + '.data')) || existsSync(path(key + '.check'))) continue
    const raw = read(key + '.save'),
      { choice, identity, history } = JSON.parse(raw)
    const { rows } = JSON.parse(read(key + '.data'))
    let j = journey(seed, choice, identity)
    const byLength = new Map(rows.slice(1).map((r) => [r.commands, r]))
    const checked = new Set(),
      encounters = [],
      forks = new Map()
    let branch,
      checkedRows = 0,
      training = 0,
      paid = 0,
      fights = 0,
      escapes = []
    for (const [i, a] of history.entries()) {
      if (a.type === 'training') training += a.train.length
      if (a.type === 'flee')
        escapes.push([
          j.visits,
          j.battle.combat.seed,
          j.battle.combat.state.time.round,
          j.battle.tiers.enemy0,
        ])
      if (a.type === 'finish') {
        const c = j.battle.combat,
          foe = c.state.field.find((u) => u.id === 'enemy0')
        const plan = foe.catalog.some((i) => i.purchase.name === 'Shed Skin')
          ? 'Molting'
          : foe.catalog.some((i) => i.purchase.name === 'Shut the Vent')
            ? 'Kiln'
            : null
        fights++
        if (plan)
          encounters.push({
            seed,
            route,
            plan,
            place: j.place,
            tier: j.battle.tiers.enemy0,
            first: c.order[0].id,
            win: +(c.stage === 'won'),
          })
      }
      if (branch) {
        assert(['improve', 'upgrade', 'townRest'].includes(a.type))
        branch = advance(branch, a)
        if (branch.evolution) branch = advance(branch, { type: 'evolve', accept: false })
      }
      if (route === 'keep' && a.type === 'upgrade' && a.remove == null && a.add == null) {
        const { skill, choices, exchanges } = j.party.pending
        const add = choices.findIndex((b) => b.id === 'unique.innate')
        const remove = exchanges?.[add]
        const p = primary(j.party.build)
        if (
          add >= 0 &&
          remove != null &&
          !skill.independent &&
          p?.name === skill.name &&
          p.labels.includes('1 Free')
        ) {
          assert.equal(item(j.party, skill).bindings[remove].id, 'unique.n-free')
          branch = advance(j, { type: 'upgrade', add, remove })
          if (branch.evolution) branch = advance(branch, { type: 'evolve', accept: false })
        }
      }
      const wealth = j.party.wealth
      j = advance(j, a)
      if (a.type === 'training') paid += wealth - j.party.wealth
      if (a.type === 'townRest' && branch) {
        const s = summary(j.party.build),
          alt = summary(branch.party.build)
        assert.equal(alt.power, s.power)
        assert.equal(alt.bp, s.bp)
        assert.equal(s.total - alt.total, 25)
        assert.equal(alt.innate, 1)
        assert.equal(alt.cd, s.cd)
        const others = (v) => v.party.build.skills.filter((p) => p.name !== s.name)
        assert.deepEqual(others(j), others(branch))
        assert.deepEqual(j.party.build.universal, branch.party.build.universal)
        assert.deepEqual(j.party.build.independent, branch.party.build.independent)
        if (s.band >= 150) {
          const pack = (v, stats) => ({
            seed,
            choice,
            party: v.party,
            stats: { ...stats, priority: route, attempt: v.visits },
          })
          forks.set(s.band, [pack(j, s), pack(branch, alt)])
        }
        branch = undefined
      }
      const row = byLength.get(i + 1)
      if (row) {
        checkedRows++
        assert.equal(j.place, 'town')
        assert.equal(j.wins, row.wins)
        assert.equal(j.world.completions, row.clears)
        assert.equal(j.visits, row.attempt)
        for (const [k, v] of Object.entries(summary(j.party.build))) assert.equal(row[k], v)
        if (row.band >= 150 && !checked.has(row.band)) {
          checked.add(row.band)
          assert.deepEqual(j.party, load(path(key + '-' + row.band + '.bin')).party)
        }
      }
    }
    assert.equal(checkedRows, rows.length - 1)
    assert.equal(encode(j), raw)
    assert(!branch)
    for (const [band, pair] of forks) write(seed + '-fork-' + band + '.bin', serialize(pair))
    write(
      key + '.check',
      JSON.stringify({
        seed,
        route,
        fights,
        escapes,
        training,
        paid,
        encounters,
        checkedRows,
        commands: history.length,
        bands: [...checked],
        forks: [...forks.keys()],
      })
    )
    console.log(key, history.length, fights, checkedRows, [...forks.keys()].join(','))
  }
}

// Offline only. Every purchase, mark, exchange and rest goes through the Journey.
import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { serialize } from 'node:v8'
import { join } from 'node:path'
import { play } from './review11-play.mjs'
import { encode, journey } from '../src/journey/journey.ts'
import { powerBand, powerValue } from '../src/encounters/scaling.ts'
import { stepParty } from '../src/rules/party.ts'
import { canFlee } from '../src/rules/combat.ts'
import { item } from '../src/journey/goods.ts'
import { draft } from '../src/rules/starters.ts'

export const seeds = [8, 9, 29, 16, 51, 75, 12, 34, 26, 36, 20, 86, 102, 53, 2, 13, 21, 22, 17, 23]
export const pilot = [8, 9, 16, 29, 51, 75, 26, 36]
export const guard = (p) => p.labels.includes('Defend') && p.fn === 'Reaction'
export const cool = (p) => p.bindings.findIndex((t) => t.id.startsWith('restriction.cooldown'))
export const primary = (b) => b.skills.find(guard)
export function summary(b) {
  const p = primary(b)
  return {
    power: powerValue(b),
    band: powerBand(b),
    name: p?.name ?? '',
    bp: p?.points ?? 0,
    total: p?.total ?? 0,
    innate: +!!p?.labels.includes('Innate'),
    cd: +!!(p && cool(p) >= 0),
    guards: b.skills.filter(guard).length,
    stamina: b.universal[1].points,
  }
}
export function earn(out, seed, route, { limit = 72, ceiling = 200, observe, audit } = {}) {
  const write = (key, data) => writeFileSync(join(out, key), gzipSync(data))
  const key = seed + '-' + route
  const taken = new Set(),
    events = [],
    rows = []
  const cuts = [],
    support = []
  const start = journey(seed, seed % 3)
  const plan = draft(seed)[seed % 3].plan
  function upgrade(j) {
    const s = j.party,
      { skill, choices, exchanges, gain } = s.pending
    const p = item(s, skill)
    const keep = { type: 'upgrade' }
    if (route === 'support' && !skill.independent && p.fn === 'Passive') {
      // Spend a real slot on support, without removing an existing Boon.
      for (const target of ['Hidden', 'Boost Initiative', 'Fortune Defend', 'Boost Defend']) {
        const add = choices.findIndex(
          (x, i) =>
            exchanges?.[i] == null &&
            (x.id === 'boon.hidden'
              ? target === 'Hidden'
              : x.id === 'boon.boost-initiative'
                ? target === 'Boost Initiative'
                : x.x === 'Defend' &&
                  x.id.startsWith('boon.' + target.split(' ')[0].toLowerCase() + '-') &&
                  target.endsWith(' Defend'))
        )
        if (add === -1) continue
        const cmd = { type: 'upgrade', add }
        const after = item(stepParty(s, cmd), skill)
        assert(after.labels.includes(target))
        if (after.magnitude < 8) continue
        support.push({ skill: p.name, target, clear: j.world.completions, mag: after.magnitude })
        return cmd
      }
    }
    if (
      ['trim', 'support'].includes(route) &&
      !skill.independent &&
      (guard(p) || p.labels.includes('Attack'))
    ) {
      // Reclaim one optional protection at an actual Upgrade. Retain Unerring
      // against accumulated Hinder and never delete the build's Bane package.
      for (const id of ['unique.unopposable', 'unique.unreactable', 'unique.unreducable']) {
        const remove = p.bindings.findIndex((b) => b.id === id)
        if (remove < 0) continue
        const cmd = { type: 'upgrade', remove }
        const after = item(stepParty(s, cmd), skill)
        if (after.total <= p.total + gain) continue
        if (guard(p) && p.name === primary(s.build)?.name)
          events.push({
            ...summary(s.build),
            clear: j.world.completions,
            gain,
            offer: +choices.some((b) => b.id === 'unique.innate'),
            action: 'trim',
          })
        cuts.push({
          skill: p.name,
          role: guard(p) ? 'Defend' : 'Attack',
          id,
          clear: j.world.completions,
          delta: after.total - p.total - gain,
        })
        return cmd
      }
    }
    if (skill.independent || !guard(p) || p.name !== primary(s.build)?.name) return keep
    const i = choices.findIndex((x) => x.id === 'unique.innate')
    const e = { ...summary(s.build), clear: j.world.completions, gain, offer: +(i >= 0), action: 'keep' }
    events.push(e)
    if (i >= 0) {
      const cmd = { type: 'upgrade', add: i, remove: exchanges?.[i] ?? undefined }
      const after = item(stepParty(s, cmd), skill)
      e.projected = after.total
      if (route !== 'keep' && after.total >= 60) {
        e.action = 'exchange'
        return cmd
      }
    }
    if (cool(p) >= 0) {
      const cmd = { type: 'upgrade', remove: cool(p) }
      const after = item(stepParty(s, cmd), skill)
      if (after.total >= 60) {
        e.action = 'clear'
        return cmd
      }
    }
    return keep
  }
  function log(j, attempt) {
    const row = {
      seed,
      plan,
      route,
      attempt,
      clears: j.world.completions,
      wins: j.wins,
      commands: j.history.length,
      ...summary(j.party.build),
    }
    rows.push(row)
    return row
  }
  log(start, 0)
  play(
    seed,
    limit,
    (j, n) => {
      const row = log(j, n),
        band = row.band,
        end = band >= ceiling || n === limit
      observe?.(j, row)
      if (!taken.has(band)) {
        taken.add(band)
        assert(j.place === 'town' && !j.dungeon && !j.training && !j.battle && !j.party.pending)
        if (band >= 150)
          write(
            key + '-' + band + '.bin.gz',
            serialize({ seed, choice: j.choice, party: j.party, stats: { ...row, priority: route } })
          )
      }
      if (end) {
        write(key + '.save.gz', encode(j))
        write(key + '.data.gz', JSON.stringify({ events, rows, cuts, support }))
        console.log(
          key,
          plan,
          n,
          row.clears,
          row.power,
          row.name,
          row.total,
          events
            .filter((e) => e.action !== 'keep')
            .map((e) => e.action + '@' + e.bp)
            .join(',')
        )
      }
      return end
    },
    true,
    {
      ...audit,
      upgrade,
      flee: canFlee,
      // Review 18 changes only the order of legal Training purchases.
      // Selecting Health marks both Universal Skills for one fee. The
      // existing Improvement policy already spends that mark on Stamina.
      priority: (p) =>
        route === 'universal' && p.name === 'Health'
          ? 5
          : guard(p)
            ? 4
            : p.labels.includes('Attack')
              ? 3
              : p.fn === 'Passive'
                ? 2
                : 1,
    }
  )
}
if (import.meta.main) {
  const [out, route, idx = '0', count = '1'] = process.argv.slice(2)
  assert(['take', 'keep', 'trim', 'support'].includes(route))
  mkdirSync(out, { recursive: true })
  for (const [k, seed] of seeds.entries()) {
    if (route === 'support' && !pilot.includes(seed)) continue
    if (k % Number(count) !== Number(idx)) continue
    const key = seed + '-' + route
    if (!existsSync(join(out, key + '.data.gz'))) earn(out, seed, route)
  }
}

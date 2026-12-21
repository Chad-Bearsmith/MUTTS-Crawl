// Offline observations from real Journey commands. Use an empty output directory.
import { earn } from '../review15-earn.mjs'
import { draft, plans } from '../../src/rules/starters.ts'
import { encode } from '../../src/journey/journey.ts'
import { writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
const [dir, start = '0', step = '1', limit = '32'] = process.argv.slice(2)
mkdirSync(dir, { recursive: true })
const spread = new Map()
for (let seed = 0; spread.size < plans.length; seed++) {
  const plan = draft(seed)[seed % 3].plan
  if (!spread.has(plan)) spread.set(plan, seed)
}
const panel =
  process.argv[6] === 'plans'
    ? [...spread.values()]
    : [36, 26, 34, 8, 16, 75, 17, 22, 9, 29, 51, 12, 20, 86, 102, 53, 2, 13, 21, 23]
for (const [n, seed] of panel.entries()) {
  if (n % +step !== +start || existsSync(join(dir, seed + '-take.data.gz'))) continue
  const battles = []
  let first = true
  earn(dir, seed, 'take', {
    limit: +limit,
    ceiling: 175,
    audit: {
      groups: true,
      approach(j, i) {
        if (first) {
          writeFileSync(join(dir, seed + '-group-' + i + '.gz'), gzipSync(encode(j)))
          first = false
        }
      },
      encounter(j, type) {
        battles.push({ type, tiers: Object.values(j.battle.tiers), uses: {}, offered: {} })
      },
      decision(j, o) {
        const b = battles.at(-1)
        for (const [key, opts] of [
          ['uses', [o]],
          ['offered', j.battle.next.options],
        ]) {
          const keys = new Set(
            opts.map(({ cmd, skill }) =>
              cmd.type === 'use'
                ? [
                    cmd.id === 'player' ? 'owner' : 'independent',
                    skill?.fn,
                    ...(skill?.labels ?? []),
                  ].join('/')
                : cmd.type
            )
          )
          for (const k of keys) b[key][k] = (b[key][k] ?? 0) + 1
        }
      },
      outcome(j, won) {
        const b = battles.at(-1)
        b.won = won
        b.enemy = {}
        for (const entry of j.battle.log) {
          const u = j.battle.combat.state.field.find((u) => u.id === entry.source)
          if (!u || u.allied || entry.roll === undefined) continue
          const item = u.catalog.find(({ purchase: p }) => (p.displayName ?? p.name) === entry.title)
          if (!item) continue
          const key = [
            u.owner ? 'independent' : 'owner',
            item.purchase.fn,
            ...item.purchase.labels,
          ].join('/')
          b.enemy[key] = (b.enemy[key] ?? 0) + 1
        }
      },
    },
    observe(j, row) {
      writeFileSync(join(dir, seed + '.json'), JSON.stringify({ row, battles }))
    },
  })
}

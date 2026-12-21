import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { derive } from '../../src/dungeon/layout.ts'
import { mist } from '../../src/dungeon/explore.ts'
import { opponentTier } from '../../src/encounters/scaling.ts'
import { specialist } from '../../src/encounters/generate.ts'
import { trailSeed } from '../../src/world/region.ts'
import { generateBuild } from '../../src/rules/build.ts'
import { layout } from './routes.mjs'
import { slots, offers, dungeonOffer } from './policy.mjs'
const [root, ns = '256'] = process.argv.slice(2)
const rows = []
for (const power of [100, 125, 137.5, 150, 175, 187.5, 200, 225, 237.5, 250, 275, 287.5, 300]) {
  const band = 25 * Math.floor(power / 25)
  for (let i = 0; i < +ns; i++) {
    // Fixed party contexts only decide which sites already contain a
    // specialist. No claim these players earned the power used here.
    const seed = derive(i, 'review20/site')
    const b = generateBuild(i % 64, i % 3)
    const cycle = 1 + (i % 30)
    const d = layout(seed, cycle, i % 2 === 1, band)
    const all = d.maps.flatMap((m) => m.spawns)
    for (const s of all) s.rival = specialist(s.seed, s.tier, b, mist(d, s))
    const trail = Array.from({ length: 4 }, (_, n) => {
      const draw = trailSeed(seed, n + 8, cycle),
        tier = opponentTier(draw, band)
      return { seed: draw, tier, rival: specialist(draw, tier, b) }
    })
    for (const [area, sites] of [
      ['dungeon', all],
      ['world', trail],
    ]) {
      const row = {
        power,
        i,
        area,
        guards: sites.filter((e) => e.guardian).length,
        optional: sites.filter((e) => !e.guardian).length,
        specialist: sites.filter((e) => !e.guardian && e.rival).length,
        eligible: sites.filter((e) => slots(e, power, true).length).length,
      }
      if (area === 'dungeon') {
        const picked = dungeonOffer(sites, power, d.maps[0].seed, true)
        assert.deepEqual(picked, dungeonOffer([...sites].reverse(), power, d.maps[0].seed, true))
        assert(picked.length <= 1 && picked.length <= row.eligible)
        row.visit = picked.length
        row.crossVisit = picked.filter((x) => x.formation.code === 'adjacent').length
        row.mixedVisit = picked.filter((x) => x.formation.proposed).length
      }
      for (const chance of [10, 20, 30]) {
        const a = offers(sites, power, chance, Infinity, true)
        assert(
          a.every(
            (x) =>
              x.formation.minimum <= power &&
              !sites.find((s) => s.seed === x.seed).guardian &&
              !sites.find((s) => s.seed === x.seed).rival
          )
        )
        assert.deepEqual(a.slice(0, 1), offers([...sites].reverse(), power, chance, 1, true))
        assert.deepEqual(
          a.map((x) => x.seed),
          offers(sites, power, chance).map((x) => x.seed)
        )
        row['rate' + chance] = a.length
        if (chance === 20) row.cross20 = a.filter((x) => x.formation.code === 'adjacent').length
        if (chance === 20) row.mixed20 = a.filter((x) => x.formation.proposed).length
      }
      assert(row.rate10 <= row.rate20 && row.rate20 <= row.rate30 && row.rate30 <= row.eligible)
      assert(row.eligible <= row.optional - row.specialist)
      rows.push(row)
    }
  }
  console.log(power, rows.length)
}
writeFileSync(join(root, 'placement.json'), JSON.stringify(rows))

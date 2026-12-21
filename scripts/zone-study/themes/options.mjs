// Controlled source comparison. These extra battles have no influence
// on the randomly sampled occurrence or impact estimates.
import { writeFileSync, readFileSync } from 'node:fs'
import { trial } from '../trial.mjs'
import { generateBuild } from '../../../src/rules/starters.ts'
import { specialist, expedition } from '../../../src/encounters/generate.ts'
import { environment } from './catalog.mjs'
import { stream } from '../../../src/rules/construction.ts'
const worker = Number(process.argv[2])
const path = '.artifacts/themes/'
const data = readFileSync(path + 'active.jsonl', 'utf8')
  .trim()
  .split('\n')
  .map((x) => JSON.parse(x))
const out = []
for (const [i, s] of data
  .filter((x) => x.id === 'jet' || x.id === 'signal')
  .slice(0, 256)
  .entries()) {
  if (i % 4 !== worker) continue
  const { origin, choice, seed, tier, kind, mist, id, pattern } = s
  const player = generateBuild(origin, choice)
  const spec = expedition({ kind, choice, seed, tier }, player, specialist(seed, tier, player, mist))
  const clear = trial(spec, false)
  const base = environment(id, pattern)
  const [boost, secondary] = Object.values(base)[0].effects
  const alternatives = { base: [boost], strong: [{ ...boost, magnitude: 10 }], pair: [boost, secondary] }
  for (const [v, effects] of Object.entries(alternatives)) {
    const zones = structuredClone(base)
    Object.values(zones)[0].effects = effects
    const a = trial({ ...spec, environments: zones }, true)
    out.push({
      seed,
      id,
      pattern,
      v,
      numeric: a.signals.includes('numeric'),
      deploy: a.home.enemy0 !== clear.home.enemy0,
      won: a.win,
      plain: clear.win,
      flip: a.win !== clear.win,
      rounds: a.rounds,
      control: clear.rounds,
    })
  }
}
// Matched fixtures for the two rare Weir sources on world opponents.
for (let i = worker; i < 64; i += 4) {
  const seed = stream(310000 + i).draw(2 ** 32),
    player = generateBuild(31000 + i, i % 3)
  const spec = expedition(
    { kind: 'Skirmish', choice: i % 3, seed, tier: 'Basic Foe' },
    player,
    specialist(seed, 'Basic Foe', player)
  )
  const clear = trial(spec, false)
  for (const id of ['sluice', 'eddy']) {
    const pattern = (id === 'eddy' ? ['13', '35', '3'] : ['24', '3'])[i % (id === 'eddy' ? 3 : 2)]
    const a = trial({ ...spec, environments: environment(id, pattern) }, true)
    out.push({
      seed,
      id,
      pattern,
      v: 'weir',
      numeric: a.signals.includes('numeric'),
      deploy: a.home.enemy0 !== clear.home.enemy0,
      won: a.win,
      plain: clear.win,
      flip: a.win !== clear.win,
      rounds: a.rounds,
      control: clear.rounds,
    })
  }
}
writeFileSync(path + 'options-' + worker + '.json', JSON.stringify(out))

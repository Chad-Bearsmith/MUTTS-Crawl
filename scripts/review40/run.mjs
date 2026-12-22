import { pool } from '../review36/pairs.mjs'
import { assembleStarter } from '../../src/rules/starters.ts'
import { stream } from '../../src/rules/construction.ts'
import { party, stepParty } from '../../src/rules/party.ts'
import { generateEnemy } from '../../src/rules/enemy.ts'
import { prize } from '../../src/journey/prizes.ts'
import { fight } from './sim.mjs'
const { pc, en } = pool(8)
const foes = [...en.values()],
  owners = [...pc.entries()],
  starts = owners.filter(([, list]) => assembleStarter(list[0].card).independent.length)
export function make(i, revised = false) {
  const reward = i >= 512,
    j = i % 64,
    k = Math.floor(i / 64) % 8
  const [plan, list] = reward ? owners[j] : starts[k]
  const { card, seed } = list[reward ? k : j % 8]
  const rng = stream((i + 40001) >>> 0),
    ticket = rng.draw(2 ** 32),
    dice = rng.draw(2 ** 32)
  let b = assembleStarter(card, seed, false, revised)
  if (reward) {
    const s = party(b, seed)
    if (revised) s.partners = true
    b = stepParty(s, prize(s, ticket, 100, true)).build
  }
  const pet = b.independent.at(-1)
  const es = foes[(j + 11 * k) % 64][(j + k) % 8]
  return {
    plan,
    b,
    role: reward ? pet.skills[0].name : plan,
    foe: generateEnemy(es, 'Basic Foe', undefined, false, true),
    dice,
  }
}
if (import.meta.main) {
  const [arm = 'old', start = '0', stride = '1', count = '768'] = process.argv.slice(2)
  for (let i = +start; i < +count; i += +stride) {
    const { plan, b, role, foe, dice } = make(i, arm !== 'old')
    if (
      arm === 'repeat' &&
      !b.independent.at(-1).skills[0].bindings.some((t) => t.id === 'restriction.charges')
    )
      continue
    const r = fight(b, foe, dice, arm, i % 2 === 1)
    console.log(JSON.stringify({ i, plan, role, ...r }))
  }
}

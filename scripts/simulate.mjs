import { characterPackages } from '../src/rules/creation.ts'
import { enemyPackages, generateCharacter } from '../src/rules/build.ts'
import { setup, replayCombat } from '../src/rules/combat.ts'
import { simulate } from '../src/rules/simulation.ts'
import { deepStrictEqual } from 'node:assert'
const matrix = process.argv.includes('--matrix')
const seed = Number(process.argv[2] ?? 0)
const count = Number(process.argv[3] ?? 1)
if (!Number.isSafeInteger(count) || count < 1 || seed + count > 2 ** 32)
  throw Error('Specify a seed and positive sample size within uint32')
for (const tier of enemyPackages) {
  let wins = 0,
    longest = 0,
    reacted = 0
  for (let i = seed; i < seed + count; i++) {
    try {
      const spec = setup(i, tier)
      if (matrix) spec.player = generateCharacter(i, characterPackages[i % characterPackages.length])
      const { combat, commands } = simulate(spec)
      if (matrix) deepStrictEqual(replayCombat(spec, JSON.parse(JSON.stringify(commands))), combat)
      if (combat.stage === 'won') wins++
      longest = Math.max(longest, commands.length)
      if (commands.some((a) => a.type === 'use' && ['Shell', 'Reed Guard'].includes(a.name))) reacted++
    } catch (cause) {
      throw Error(tier + ' seed ' + i, { cause })
    }
  }
  console.log({ tier, seed, count, wins, defeats: count - wins, longest, reacted })
}

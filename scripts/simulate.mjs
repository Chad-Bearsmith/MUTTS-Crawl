import { enemyPackages } from '../src/rules/build.ts'
import { setup } from '../src/rules/combat.ts'
import { simulate } from '../src/rules/simulation.ts'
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
      const { combat, commands } = simulate(setup(i, tier))
      if (combat.stage === 'won') wins++
      longest = Math.max(longest, commands.length)
      if (commands.some((a) => a.type === 'use' && ['Shell', 'Reed Guard'].includes(a.name))) reacted++
    } catch (cause) {
      throw Error(tier + ' seed ' + i, { cause })
    }
  }
  console.log({ tier, seed, count, wins, defeats: count - wins, longest, reacted })
}

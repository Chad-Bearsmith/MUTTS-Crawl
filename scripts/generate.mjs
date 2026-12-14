import { assemble, funding } from '../src/rules/packages.ts'
// Headless generation. Use a JSON request for exact bindings and encounter context.
import { generateBuild, generateLoadout, generateCharacter, generateEnemy } from '../src/rules/build.ts'
import { generateSkill } from '../src/rules/construction.ts'
import { tags } from '../src/rules/library.ts'
import { party, stepParty } from '../src/rules/party.ts'
import { allowedInCrawl } from '../src/rules/bindings.ts'
const [, , value = '7', ...args] = process.argv
try {
  const seed = Number(value)
  function packaged() {
    const name = args[1]
    const build = (args[0] === '--enemy' ? generateEnemy : generateCharacter)(seed, name)
    return { package: name, build, ledger: funding(name, build) }
  }
  function progression() {
    const inputs = JSON.parse(args[1])
    if (!Array.isArray(inputs)) throw Error('Expected a command list')
    const { build, wealth, marks, pending } = inputs.reduce(stepParty, party(generateBuild(seed), seed))
    return { build, wealth, marks, pending }
  }
  const result =
    value === 'list'
      ? tags.map(({ id, label, category, contexts, parameters }) => ({
          id,
          label,
          category,
          contexts,
          parameters,
          enabled: allowedInCrawl(id),
        }))
      : args.length === 0
        ? generateBuild(seed)
        : args[0] === '--progress'
          ? progression()
          : ['--character', '--enemy'].includes(args[0])
            ? packaged()
            : args[0] === '--package'
              ? assemble(seed, JSON.parse(args[1]))
              : args[0] === '--loadout'
                ? generateLoadout(seed, JSON.parse(args[1]), JSON.parse(args[2] ?? '{}'))
                : generateSkill(seed, args[0] === '--request' ? JSON.parse(args[1]) : { required: args })
  console.log(JSON.stringify(result, null, 2))
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}

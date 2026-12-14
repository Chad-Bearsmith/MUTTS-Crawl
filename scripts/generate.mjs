// Headless generation. Use a JSON request for exact bindings and encounter context.
import { generateBuild, generateLoadout } from '../src/rules/build.ts'
import { generateSkill } from '../src/rules/construction.ts'
import { tags } from '../src/rules/library.ts'
import { allowedInCrawl } from '../src/rules/bindings.ts'
const [, , value = '7', ...args] = process.argv
try {
  const seed = Number(value)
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
        : args[0] === '--loadout'
          ? generateLoadout(seed, JSON.parse(args[1]), JSON.parse(args[2] ?? '{}'))
          : generateSkill(seed, args[0] === '--request' ? JSON.parse(args[1]) : { required: args })
  console.log(JSON.stringify(result, null, 2))
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}

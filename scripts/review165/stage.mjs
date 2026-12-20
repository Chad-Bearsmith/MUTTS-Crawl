// Assemble an isolated copy of the real engine. Do not patch a live checkout.
// The approved 64-plan recipes now live in src/rules/archetypes.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, cpSync, mkdirSync, symlinkSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const base = fileURLToPath(new URL('../../', import.meta.url))
const dest = resolve(process.argv[2])
assert(!dest.startsWith(base), 'Choose an empty sibling outside this checkout')
mkdirSync(dest)
for (const item of ['src', 'scripts', 'package.json', 'tsconfig.json', 'tests'])
  cpSync(join(base, item), join(dest, item), { recursive: true })
symlinkSync(join(base, 'node_modules'), join(dest, 'node_modules'), 'dir')
symlinkSync(join(base, 'docs'), join(dest, 'docs'), 'dir')
function edit(file, ...changes) {
  const path = join(dest, file)
  let src = readFileSync(path, 'utf8')
  for (const [key, repl] of changes) {
    assert.equal(src.split(key).length, 2, 'Unexpected engine revision at ' + key)
    src = src.replace(key, () => repl)
  }
  writeFileSync(path, src)
}
edit('scripts/review16-audit.mjs', ['assert.equal(pool.length, 8)', 'assert.equal(pool.length, 62)'])
// Use private save identifiers even in an isolated offline build.
edit('src/journey/journey.ts', ["'journey-v17'", "'review165-offline'"])
edit('src/encounters/run.ts', ["'encounters-v12'", "'review165-offline'"])
console.log(dest)

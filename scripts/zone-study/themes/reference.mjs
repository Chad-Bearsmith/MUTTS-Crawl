// Keep the guide's published definitions in sync with the tested catalogue.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sources, themes, outdoors } from './catalog.mjs'
import { nameOf } from '../../../src/rules/conditions.ts'
const guide = readFileSync('docs/ENVIRONMENTAL-ZONES.md', 'utf8')
const label = ({ kind, magnitude, ...c }) => magnitude + ' [' + nameOf({ ...c, kind, magnitude }) + ']'
const row = (id) => {
  const s = sources[id]
  return (
    '| ' +
    [
      s.name,
      s.effects.map(label).join(' · '),
      s.layouts.join(' / '),
      s.interactable ? 'Yes' : '—',
      s.wet ? 'Yes' : '—',
    ].join(' | ') +
    ' |'
  )
}
const fields = { ...themes['Flooded Belfry'], ...themes['Sunken Kiln'], ...outdoors }
if (process.argv.includes('--list')) {
  for (const [field, ids] of Object.entries(fields)) {
    console.log('### ' + field + '\n')
    console.log(
      '| Source | Magnitude and condition | Layouts | Target | Wet |\n| --- | --- | --- | --- | --- |'
    )
    for (const id of ids) console.log(row(id))
    console.log()
  }
} else {
  for (const [field, ids] of Object.entries(fields)) {
    const part = guide.split('### ' + field + '\n')[1]?.split('\n##')[0]
    assert(part, field)
    let index = -1
    for (const id of ids) {
      const position = part.indexOf(row(id))
      assert(position > index, 'Check ' + id + ' in ' + field)
      index = position
    }
  }
  console.log('All ' + Object.keys(sources).length + ' source definitions and layouts match the guide.')
}

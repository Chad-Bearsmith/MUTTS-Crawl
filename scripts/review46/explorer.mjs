// Standalone review of observed offers. No game state or network calls.
import { readFileSync, writeFileSync } from 'node:fs'
import { tagText } from '../../src/tagText.ts'
const dir = process.argv[2] ?? '.artifacts/review46'
const examples = JSON.parse(readFileSync(dir + '/examples.json', 'utf8'))
for (const o of examples) {
  for (const p of o.items) p.labels = p.labels.map(tagText)
  o.town = o.town ? 'Mill Town' : 'Bellwater'
  if (o.items[0].fn === 'Independent') o.kind = 'Independent'
  else if (o.items.length > 1) o.kind = 'Linked'
}
const page = readFileSync(new URL('./explorer.html', import.meta.url), 'utf8')
writeFileSync(
  dir + '/MUTTS-46-Market.html',
  page.replace('/*OFFERS*/', JSON.stringify(examples).replaceAll('<', '\\u003c'))
)

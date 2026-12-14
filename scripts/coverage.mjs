// Local inventory for the Milestone 4 suitability review. Keep "bound" narrower
// than reference coverage. A binding can still have unimplemented combinations.
import { allowedInCrawl } from '../src/rules/bindings.ts'
import { tags, conditions, chapters } from '../src/rules/library.ts'
import { tags as bindings } from '../src/catalog.ts'
import { independentTags } from '../src/independent.ts'
const bound = new Map()
for (const [name, { id }] of Object.entries({ ...bindings, ...independentTags })) {
  if (!tags.some((t) => t.id === id)) throw Error('Orphan binding ' + id)
  bound.set(id, [...(bound.get(id) ?? []), name])
}
const rows = [
  [
    'Published ID',
    'Group',
    'Label',
    'Printed cost',
    'Headless generation policy',
    'Bellwater catalog bindings',
    'Published rule',
  ],
  ...tags.map((t) => [
    t.id,
    t.category + ' Tag',
    t.label,
    t.cost.kind === 'inherent' ? 'Inherent' : (t.cost.expression ?? t.cost.amount) + ' ' + t.cost.unit,
    allowedInCrawl(t.id) ? 'Context dependent' : 'Reference only',
    bound.get(t.id)?.join(' | ') ?? '',
    t.ruleText,
  ]),
  ...conditions.map((c) => [c.id, c.kind, c.label, '', '', '', c.ruleText]),
  ...chapters.map((c) => [
    c.id,
    'Chapter',
    c.title,
    '',
    '',
    '',
    'See the full chapter in the offline reference.',
  ]),
]
for (const row of rows)
  console.log(row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(','))

import { useState } from 'react'
import { tags, conditions, chapters } from './rules/library.ts'
function plain(body: string) {
  return body
    .replace(/\[([^\]]+)\]\(tag:[\w.-]+\)/g, '[$1]')
    .replace(/\*\*/g, '')
    .replace(/^(?:> |::(?:formula|example) |#+ )/gm, '')
}
const entries = [
  ...tags.map((t) => ({
    id: t.id,
    label: '[' + t.label + ']',
    group: t.category + ' Tag',
    detail:
      t.section +
      ' · ' +
      (t.cost.kind === 'inherent'
        ? 'Inherent'
        : (t.cost.amount ?? t.cost.expression) + ' ' + t.cost.unit),
    body: t.ruleText,
  })),
  ...conditions.map((c) => ({
    id: c.id,
    label: c.label,
    group: c.kind,
    detail: c.kind,
    body: c.ruleText,
  })),
  ...chapters.map((c) => ({
    id: c.id,
    label: c.title,
    group: 'Chapter',
    detail: 'SRD 33',
    body: plain(c.body),
  })),
]
const groups = [...new Set(entries.map((e) => e.group))]
export function Reference() {
  const [term, search] = useState(''),
    [filter, select] = useState('')
  const query = term.toLowerCase().trim()
  const result = entries.filter(
    (e) =>
      (!filter || filter === e.group) &&
      [e.label, e.body, e.id].some((v) => v.toLowerCase().includes(query))
  )
  return (
    <details className="reference">
      <summary>Full MUTTS Reference · SRD 33</summary>
      <p>
        Includes tabletop rules beyond the current duel. Select a Skill or Tag in play for its effects.
      </p>
      <input
        type="search"
        placeholder="Find a Tag, condition or rule"
        aria-label="Find a Rule"
        value={term}
        onChange={(e) => search(e.target.value)}
      />
      <select aria-label="Reference Category" value={filter} onChange={(e) => select(e.target.value)}>
        <option value="">All Categories</option>
        {groups.map((g) => (
          <option key={g}>{g}</option>
        ))}
      </select>
      <p aria-live="polite">{result.length} results</p>
      {result.map((e) => (
        <details key={e.id}>
          <summary>
            {e.label} · {e.detail}
          </summary>
          <p>{e.body}</p>
        </details>
      ))}
    </details>
  )
}

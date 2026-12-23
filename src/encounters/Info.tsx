import { roundLabel } from '../rules/rounds.ts'
import { tagText, thresholdText } from '../tagText.ts'
import { Tip } from '../SkillInfo.tsx'
import { labelOf } from '../rules/bindings.ts'
import { conditions, lookup, quote, type Binding } from '../rules/library.ts'
import type { Purchase } from '../rules/construction.ts'
import { active, nameOf } from '../rules/conditions.ts'
import { Figure } from './Field.tsx'
import { afterCombat } from '../rules/combat.ts'
import { member } from './decisions.ts'
import { roman } from './generate.ts'
import type { Run } from './run.ts'

function rules(b: Binding, automatic = false): string {
  if (b.id === 'bane.compel-x' || b.id === 'bane.compel')
    return 'Applies Compel at Final Degrees of Success / 5. Before acting each turn, spend 1 AP once for all Compels and reduce each by 1. The description has no additional effect.'
  const t = lookup(b.id)
  const x = typeof b.x === 'object' ? tagText(labelOf(b.x)) : b.x
  const condition = conditions.find((c) => c.kind === t.category && c.label === t.label)
  const selection =
    b.id === 'effect.remove-specific'
      ? 'Automatically selects its named condition if eligible.'
      : b.id.startsWith('effect.remove')
        ? automatic
          ? 'Selects every eligible match automatically.'
          : 'You can select nothing and still resolve the other effects.'
        : ''
  const words = [selection, thresholdText(t.ruleText, b.n), condition?.ruleText]
    .filter(Boolean)
    .join(' ')
    .replace(/\(X specified [^)]+\)/g, (match) => x ?? match)
    .replace(/\b[NXZ]\b/g, (key) =>
      key === 'X' ? (x ?? key) : key === 'Z' ? (b.z ?? key) : String(b.n ?? key)
    )
  return typeof b.x === 'object' ? words + ' ' + rules(b.x, automatic) : words
}

export function Tags({ p }: { p: Purchase }) {
  return (
    <span className="tag-line">
      {p.bindings.map((b, i) => {
        const t = lookup(b.id)
        return (
          <Tip
            key={i}
            tag
            label={'[' + tagText(p.labels[i]) + ']'}
            help={
              rules(b, p.labels.includes('Automatic')) +
              (t.cost.kind === 'inherent' ? '' : ' (' + quote(b) + ' ' + (t.cost.unit ?? 'BP') + ')')
            }
          />
        )
      })}
    </span>
  )
}
function summary(p: Purchase) {
  const groups = (...categories: string[]) =>
    p.labels.filter((_, i) => categories.includes(lookup(p.bindings[i].id).category)).map(tagText)
  const effects = groups('Effect', 'Damage', 'Bane', 'Boon', 'Opposition', 'Independent')
  const limits = groups('Trigger', 'Unique', 'Restriction', 'Flaw')
  const range = groups('Range')
  const scope =
    range.length && range.every((r) => /^\d$/.test(r))
      ? 'Combat Zone distance ' + range.join(' or ')
      : range.join(' or ')
  return [
    p.fn,
    scope,
    effects.join(' · '),
    limits.join(' · '),
    ...p.bindings
      .filter(
        (b) =>
          ['Damage', 'Bane', 'Boon', 'Opposition'].includes(lookup(b.id).category) ||
          (lookup(b.id).category === 'Effect' && !['Attack', 'Bolster'].includes(lookup(b.id).label))
      )
      .map((b) => rules(b, p.labels.includes('Automatic'))),
    p.points + (p.fn === 'Flaw' ? ' Flaw Points' : ' BP'),
  ]
    .filter(Boolean)
    .join(' · ')
}
export function Skill({ p, previous }: { p: Purchase; previous?: Purchase }) {
  return (
    <section className="skill-info">
      <div className="skill-label">
        <Tip label={p.displayName ?? p.name} help={(p.displayName ? p.name + ' · ' : '') + summary(p)} />
        <span>
          {p.total !== undefined
            ? 'Total ' + p.total
            : 'Magnitude ' + (previous ? previous.magnitude + ' → ' : '') + p.magnitude}
        </span>
        <small>
          {p.points} {p.fn === 'Flaw' ? 'FP' : 'BP'}
        </small>
      </div>
      <Tags p={p} />
    </section>
  )
}
export function RecordSheet({ run, id }: { run: Run; id: string }) {
  const u =
      id === 'player' && run.combat.stage === 'survived'
        ? afterCombat(run.combat).find((a) => a.id === id)!
        : member(run.combat, id),
    look = run.cast[id]
  const status = active(u.conditions)
  return (
    <section className="record-sheet">
      <h3>
        <Figure look={look} enemy={!u.allied} />
        {look.name} · {u.owner ? 'Independent Skill' : u.allied ? 'Player' : 'Enemy'}
        {u.zone ? ' · ' + roman[u.zone] : ''}
      </h3>
      <p>
        Damage Value {u.damage} / Defeat Threshold {u.threshold} · {u.ap} AP{' '}
        {u.removed ? '· Removed' : u.defeated ? '· Defeated' : ''}
      </p>
      {status.map((b) => (
        <p key={b.kind + nameOf(b)}>
          {b.kind} · {nameOf(b)} · Magnitude {b.magnitude}
        </p>
      ))}
      {u.allied && u.body && <Skill p={u.body} />}
      {u.allied &&
        u.catalog.map((i) => (
          <div key={i.purchase.name}>
            <Skill p={i.purchase} />
            {i.purchase.bindings.map(
              (b) =>
                b.id === 'restriction.charges' && (
                  <small key={b.id}>{b.n! - i.uses.count} Charges Remaining · </small>
                )
            )}
            {i.purchase.bindings.map(
              (b) =>
                b.id === 'reward.uses' && (
                  <small key={b.id}>{b.n! - i.uses.permanent} Uses Remaining · </small>
                )
            )}
            {i.uses.count > 0 && (
              <small>
                Used {i.uses.count}
                {i.uses.round !== undefined && ' · Last Used in ' + roundLabel(i.uses.round)}
              </small>
            )}
          </div>
        ))}
    </section>
  )
}

import { Tip } from '../SkillInfo.tsx'
import { labelOf } from '../rules/bindings.ts'
import { conditions, lookup, quote, type Binding } from '../rules/library.ts'
import type { Purchase } from '../rules/construction.ts'
import { active, nameOf } from '../rules/conditions.ts'
import { Figure } from './Field.tsx'
import { member } from './decisions.ts'
import { roman } from './generate.ts'
import type { Run } from './run.ts'

function rules(b: Binding): string {
  const t = lookup(b.id)
  const x = typeof b.x === 'object' ? labelOf(b.x) : b.x
  const condition = conditions.find((c) => c.kind === t.category && c.label === t.label)
  const words = [t.ruleText, condition?.ruleText]
    .filter(Boolean)
    .join(' ')
    .replace(/\(X specified [^)]+\)/g, (match) => x ?? match)
    .replace(/\b[NXZ]\b/g, (key) =>
      key === 'X' ? (x ?? key) : key === 'Z' ? (b.z ?? key) : String(b.n ?? key)
    )
  return typeof b.x === 'object' ? words + ' ' + rules(b.x) : words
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
            label={'[' + p.labels[i] + ']'}
            help={
              rules(b) +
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
    p.labels.filter((_, i) => categories.includes(lookup(p.bindings[i].id).category))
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
      .map(rules),
    p.points + (p.fn === 'Flaw' ? ' Flaw Points' : ' BP'),
  ]
    .filter(Boolean)
    .join(' · ')
}
export function Skill({ p }: { p: Purchase }) {
  return (
    <section className="skill-info">
      <div className="skill-label">
        <Tip label={p.displayName ?? p.name} help={(p.displayName ? p.name + ' · ' : '') + summary(p)} />
        <span>{p.total !== undefined ? 'Total ' + p.total : 'Magnitude ' + p.magnitude}</span>
        <small>
          {p.points} {p.fn === 'Flaw' ? 'FP' : 'BP'}
        </small>
      </div>
      <Tags p={p} />
    </section>
  )
}
export function RecordSheet({ run, id }: { run: Run; id: string }) {
  const u = member(run.combat, id),
    look = run.cast[id]
  const status = active(u.conditions)
  return (
    <section className="record-sheet">
      <h3>
        <Figure look={look} />
        {look.name} ·{' '}
        {u.owner ? 'Independent Skill' : (run.tiers[id] ?? 'Build ' + (run.contract.choice + 1))}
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
      {u.body && <Skill p={u.body} />}
      {u.catalog.map((i) => (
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
              Used {i.uses.count} · Last Used in Round {i.uses.round}
            </small>
          )}
        </div>
      ))}
      {id === 'player' && run.combat.offer && run.combat.stage === 'survived' && (
        <Skill p={run.combat.offer} />
      )}
    </section>
  )
}
export function Goal({ run }: { run: Run }) {
  const g = run.combat.objectives[0]
  if (!g || !('zone' in g)) return <>Defeat All Enemies</>
  if (g.status === 'failed')
    return <>{run.belfry ? 'Sluice' : 'Mill'} Breached · Defeat All Enemies</>
  if (g.status === 'completed') return <>{g.name} · Complete</>
  return g.kind === 'task' ? (
    <>
      Beacon · Zone {roman[g.zone]} · {g.progress}/{g.points} AP
    </>
  ) : (
    <>
      Guard {roman[g.zone]} Through Round {g.kind === 'protect' ? g.throughRound : ''}
    </>
  )
}

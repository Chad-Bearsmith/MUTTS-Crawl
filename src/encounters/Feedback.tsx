import { roundLabel } from '../rules/rounds.ts'
import { groupCommands } from './choices.ts'
import { useState } from 'react'
import { Modal } from '../Modal.tsx'
import { Label, StackedLabel } from '../journey/Art.tsx'
import { coverage } from './Source.tsx'
import { Figure } from './Field.tsx'
import { Skill } from './Info.tsx'
import { member, type Option } from './decisions.ts'
import { roman } from './generate.ts'
import {
  changeValue,
  forecast,
  frameName,
  type Change,
  type Entry,
  type EffectResult,
} from './journal.ts'
import type { Run, Beat } from './run.ts'
import './feedback.css'

const name = (s: Run, id: string) =>
  s.cast[id]?.name ?? (s.combat.state.environments[id] ? id : 'Effect')
const targets = (s: Run, e: Entry) =>
  e.targets
    .filter((id) => id !== e.source)
    .map((id) => name(s, id))
    .join(', ')
function modifiers(s: Run, e: Entry) {
  const index = s.log.indexOf(e)
  return s.log.slice(index + 1).filter((t) => t.modifier && t.parent === index)
}
function effectText(t: EffectResult, e?: Entry) {
  if (!t.success) {
    if (t.kind === 'Damage')
      return e?.forecast.some((x) => x.id === t.id && x.kind === 'Damage' && x.success)
        ? 'Blocked'
        : 'Miss'
    return t.label + ' · Failed'
  }
  if (t.delayed) return t.kind + ' · [' + t.label + '] ' + Math.ceil(t.value / 5) + ' · Delayed'
  switch (t.kind) {
    case 'Damage':
      return t.value + ' ' + t.label
    case 'Recover':
      return 'Recover ' + t.value
    case 'Remove':
    case 'Bane':
    case 'Boon':
      return t.kind + ' · [' + t.label + '] ' + Math.ceil(t.value / 5)
    case 'Move':
    case 'Universal':
      return t.label
    default:
      return t.label + ' ' + t.value
  }
}
function changeLabel(c: Change) {
  if (!c.name) return c.kind
  if (c.after === undefined) return c.kind + (c.inactive ? ' inactive' : ' removed')
  if (c.before === undefined) return c.kind + (c.activated || c.kind === 'Boon' ? ' active' : ' applied')
  return c.kind
}
function Changes({ run, changes, small = false }: { run: Run; changes: Change[]; small?: boolean }) {
  const groups = new Map<string, Change[]>()
  for (const c of changes) {
    const key = c.id + ' ' + changeLabel(c)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(c)
  }
  return [...groups].map(([key, g]) => {
    const c = g[0]
    if (small && c.kind === 'Damage')
      return (
        <div key={key} className="spread">
          <span>{c.id === 'player' ? 'Damage' : name(run, c.id)}</span>
          <b>
            {c.before} → {c.after}
          </b>
        </div>
      )
    const label = changeLabel(c).replace(/^(Bane|Boon)\b/, (k) => k + (g.length > 1 ? 's' : ''))
    return (
      <div
        className={
          'delta ' +
          (c.inactive || c.after === undefined
            ? 'muted'
            : c.kind === 'Bane'
              ? 'bad'
              : c.kind === 'Boon'
                ? 'good'
                : '')
        }
        key={key}
      >
        {(!small || c.id !== 'player') && <span>{name(run, c.id)}</span>}
        <strong>{label}</strong>
        <div>
          {g.map((t, i) => (
            <span key={i}>
              {t.name && <b>[{t.name}] </b>}
              {changeValue(t)}
            </span>
          ))}
        </div>
      </div>
    )
  })
}
function Readout({ run, id }: { run: Run; id: string }) {
  const terrain = run.combat.state.environments[id]
  if (terrain)
    return (
      <div className="terrain-readout">
        <Label big>{id}</Label>
        <Label>{terrain.effects.length ? coverage(terrain.zones) : 'Cleared'}</Label>
      </div>
    )
  const u = member(run.combat, id) ?? member(run.combat, 'player')
  return (
    <div className="readout">
      <Figure look={run.cast[u.id]} enemy={!u.allied} />
      <div>
        <div className="spread">
          <StackedLabel big max={54}>
            {name(run, u.id)}
          </StackedLabel>
          <span className="good">
            <Label max={26}>{u.ap + ' AP'}</Label>
          </span>
        </div>
        <div className="damage-track">
          <i style={{ width: Math.round((100 * u.damage) / (u.threshold || 1)) + '%' }} />
        </div>
        <div className="spread">
          <span>Damage</span>
          <b>
            {u.damage} / {u.threshold}
          </b>
        </div>
      </div>
    </div>
  )
}
function heading(run: Run, id: string, title: string) {
  return (
    <>
      <div className="muted">
        <StackedLabel max={109}>{name(run, id)}</StackedLabel>
      </div>
      <div className="accent">
        <StackedLabel big max={109}>
          {title}
        </StackedLabel>
      </div>
    </>
  )
}
function Defense({ run, entry }: { run: Run; entry: Entry }) {
  return modifiers(run, entry).map((m, i) => (
    <div className="good" key={i}>
      {m.title} · {m.results.map((t) => effectText(t)).join(', ') || 'Pending'}
      {m.results.some((t) => t.kind === 'Defend') &&
        entry.results
          .filter((t) => t.kind === 'Damage' && t.id === m.source)
          .map((t, j) => {
            const was = entry.forecast.find((x) => x.kind === 'Damage' && x.id === t.id)
            return was?.success ? (
              <div key={j}>
                Damage {was.value} → {t.success ? t.value : 0}
              </div>
            ) : null
          })}
    </div>
  ))
}
function Outcome({ e, run }: { e: Entry; run: Run }) {
  const effects = e.pending ? e.forecast : e.results
  return effects.map((t, i) => {
    if (e.pending && t.kind !== 'Damage') return null
    if (
      t.success &&
      ['Bane', 'Boon', 'Remove'].includes(t.kind) &&
      e.changes.some((c) => c.id === t.id && c.name === t.label)
    )
      return null
    if (t.success && t.kind === 'Move') return null
    if (t.success && t.kind === 'Universal' && e.changes.length) return null
    return (
      <div key={i} className={t.kind === 'Damage' && t.success ? 'bad' : 'good'}>
        {e.targets.length > 1 && name(run, t.id) + ' · '}
        {effectText(t, e)}
      </div>
    )
  })
}
export function Result({ run, beat, next }: { run: Run; beat: Beat; next: () => void }) {
  const e = beat.entry
  const focus = e.changes.find((c) => c.kind === 'Damage')?.id ?? e.targets[0] ?? e.source
  const shifts = [...e.changes, ...modifiers(run, e).flatMap((t) => t.changes)]
    .filter((c) => c.kind !== 'AP' || c.id !== e.source)
    .sort((a, b) => Number(a.id !== focus) - Number(b.id !== focus))
  return (
    <div className="feedback">
      <div className="accent">
        <Label big>{e.pending ? 'Incoming' : 'Action Result'}</Label>
      </div>
      <Readout run={run} id={focus} />
      <div className="account" aria-live="polite" tabIndex={0}>
        {heading(run, e.source, e.title)}
        <div className="impact">
          <Outcome e={e} run={run} />
        </div>
        <Defense run={run} entry={e} />
        {e.delayed && <div>Delayed</div>}
        {shifts.length > 0 && (
          <>
            <hr />
            <Changes run={run} changes={shifts} small />
          </>
        )}
      </div>
      <button className="command gold" onClick={next}>
        <Label big>{beat.confirm ? 'Continue' : 'Skip Animation'}</Label>
      </button>
    </div>
  )
}
export function Reaction({
  run,
  send,
  configure,
  cost,
}: {
  run: Run
  send: (o: Option) => void
  configure: (group: Option[]) => void
  cost: (r: Run, o: Option) => string
}) {
  const [index, choose] = useState(0),
    [details, inspect] = useState(false)
  const { combat: c, next } = run
  const options = groupCommands(next.options.filter((o) => o.cmd.type !== 'pass'))
  const group = options[index] ?? options[0]
  const multiple = group.length > 1
  const o = group[0],
    p = o.skill!,
    cmd = o.cmd
  const frame = c.state.stack.at(-1)!,
    event = frame.event
  const id = cmd.type === 'use' ? cmd.id : 'player'
  const affected = event.targets.filter((t) => member(c, t)?.allied)
  const focus = affected.includes(id) ? id : (affected[0] ?? id)
  const entry = run.log.findLast(
    (e) => e.depth === c.state.stack.length - 1 && e.source === event.source
  )
  const effects = forecast(c)
  const kinds = [
    ...new Set(o.preview?.parts.flatMap((t) => t.effects.map((x) => x.effect.kind)) ?? []),
  ].filter((k) => !event.resolved || !['Defend', 'Support', 'Oppose'].includes(k))
  const defend = kinds.length === 1 && kinds[0] === 'Defend'
  const title = multiple ? (p.displayName ?? p.name) : o.label.replace(p.name, p.displayName ?? p.name)
  const to =
    !multiple && cmd.type === 'use'
      ? cmd.choice.targets
          .filter((t) => t !== id)
          .map((t) => name(run, t))
          .join(', ')
      : ''
  const mode = o.preview?.mode
  return (
    <div className="feedback">
      <div className="accent">
        <Label big>{next.title}</Label>
      </div>
      <Readout run={run} id={focus} />
      <div className="account" tabIndex={0}>
        {heading(run, event.source, entry?.title ?? frameName(frame))}
        {event.resolved && entry ? (
          <>
            <Outcome e={entry} run={run} />
            <Changes run={run} small changes={entry.changes.filter((t) => t.kind !== 'AP')} />
          </>
        ) : (
          event.targets.map((target) => {
            const u = member(c, target)
            const parts = effects.filter((x) => x.id === target)
            if (!u)
              return (
                <div key={target}>
                  {name(run, target)}
                  {parts.map((x, i) => (
                    <div key={i}>{effectText(x)}</div>
                  ))}
                </div>
              )
            const dmg = parts
              .filter((x) => x.kind === 'Damage' && x.success && !x.delayed)
              .reduce((a, x) => a + x.value, 0)
            const after = Math.min(u.threshold, u.damage + dmg)
            const fixed = parts.every((x) => x.kind !== 'Recover' || !x.success)
            return (
              <div key={target}>
                {(target !== focus || event.targets.length > 1) && <div>→ {name(run, target)}</div>}
                {!parts.length && event.initial !== undefined && <div>{event.initial} Degrees</div>}
                {parts.map((x, i) => (
                  <div key={i}>
                    <div className={x.kind === 'Damage' ? 'impact bad' : 'accent'}>{effectText(x)}</div>
                    {x.modifiers?.map((m) => (
                      <div key={m} className={m.startsWith('Bane') ? 'bad' : 'good'}>
                        {m}
                      </div>
                    ))}
                  </div>
                ))}
                {!!dmg && fixed && (
                  <>
                    <hr />
                    <div className="spread">
                      On pass{' '}
                      <b className={after === u.threshold ? 'bad' : ''}>
                        {after === u.threshold ? 'Defeat · ' : ''}
                        {after} / {u.threshold}
                      </b>
                    </div>
                  </>
                )}
              </div>
            )
          })
        )}
      </div>
      <div className="response">
        {options.length > 1 && (
          <div className="spread">
            <button
              aria-label="Previous Reaction"
              onClick={() => choose((index + options.length - 1) % options.length)}
            >
              ◂
            </button>
            {index + 1} / {options.length}
            <button aria-label="Next Reaction" onClick={() => choose((index + 1) % options.length)}>
              ▸
            </button>
          </div>
        )}
        <button className="inspect-response" onClick={() => inspect(true)}>
          <StackedLabel max={116}>
            {(id !== 'player' ? name(run, id) + ' · ' : '') + title + (to ? ' → ' + to : '')}
          </StackedLabel>
          <span>
            {kinds.map((k) => '[' + k + ']').join(' ')} · Total {o.preview?.total ?? p.total}
            {mode && mode !== 'ordinary' ? ' · ' + mode : ''}
          </span>
        </button>
      </div>
      <button className="command gold" onClick={() => (multiple ? configure(group) : send(o))}>
        <StackedLabel max={115} big>
          {(defend ? 'Defend' : 'Use') + ' · ' + (multiple ? 'Options' : cost(run, o))}
        </StackedLabel>
      </button>
      <button className="command" onClick={() => send(next.options.find((o) => o.cmd.type === 'pass')!)}>
        <Label big>Pass</Label>
      </button>
      {details && (
        <Modal title="Skill Details" close={() => inspect(false)}>
          <Skill p={p} />
        </Modal>
      )}
    </div>
  )
}

function Rolls({ run, e, compact = false }: { run: Run; e: Entry; compact?: boolean }) {
  const entries = [e, ...modifiers(run, e)]
  const rolled = entries.some((t) => t.initial !== undefined || t.roll !== undefined)
  if (!rolled && !compact) return null
  const hit = e.results.find((t) => t.kind === 'Damage')
  const incoming = e.forecast.find((t) => t.kind === 'Damage')
  const row = (
    <div className="spread">
      <b>{e.title}</b>
      {hit?.success ? (
        <b className="bad">
          {incoming?.success && incoming.value !== hit.value ? incoming.value + ' → ' : ''}
          {hit.value}
        </b>
      ) : (
        <Outcome run={run} e={e} />
      )}
    </div>
  )
  if (!rolled) return row
  return (
    <details className="combat-rolls">
      <summary aria-label={'Rolls for ' + e.title}>{compact ? row : 'Rolls'}</summary>
      {entries.map((t, i) => (
        <div key={i}>
          <b>{t.title}</b>
          {t.roll !== undefined && <span>Roll {t.roll}</span>}
          {t.initial !== undefined && <span>{t.initial} Degrees</span>}
          {t.critical && <span>{t.critical}</span>}
          {t.forecast
            .flatMap((x) => x.modifiers ?? [])
            .map((m, j) => (
              <span key={j}>{m}</span>
            ))}
        </div>
      ))}
    </details>
  )
}
export function BattleLog({ run }: { run: Run }) {
  const { log, combat: c } = run
  const id = c.state.time.active,
    unit = member(c, id)
  const events = log.filter((e) => !e.modifier).reverse()
  return (
    <>
      {unit && (
        <div className="log-who">
          <Figure look={run.cast[id]} enemy={!unit.allied} />
          <StackedLabel max={105} big>
            {name(run, id)}
          </StackedLabel>
          <Label>{roundLabel(c.state.time.round)}</Label>
          {unit.zone > 0 && <Label>{'Zone ' + roman[unit.zone]}</Label>}
          <span className="good">
            <Label>{unit.ap + ' AP'}</Label>
          </span>
        </div>
      )}
      <div role="log" tabIndex={0} className="ledger">
        {events.map((e, i) => {
          const prev = events[i - 1],
            to = targets(run, e)
          const changes = [...e.changes, ...modifiers(run, e).flatMap((t) => t.changes)]
          return (
            <article key={i} className={e.pending ? 'pending' : ''}>
              {(!prev || prev.round !== e.round || prev.turn !== e.turn) && (
                <div className="spread accent">
                  <b>{name(run, e.turn)}</b>
                  {roundLabel(e.round)}
                </div>
              )}
              <div className="event-line">
                <b>
                  {name(run, e.source)} · {e.title}
                  {to && ' → ' + to}
                </b>
                {e.pending ? <strong className="accent">Incoming</strong> : <Outcome e={e} run={run} />}
                {e.delayed && <span>Delayed</span>}
              </div>
              <Defense run={run} entry={e} />
              <Changes run={run} changes={changes} />
              <Rolls run={run} e={e} />
            </article>
          )
        })}
      </div>
    </>
  )
}

// Keep the last enemy sequence available through the next player decision.
// Exclude older turns and any action the player has already taken since then.
export function recentTurn(run: Run) {
  const log = run.log
  const end = log.findLastIndex((e) => e.action && !e.pending)
  if (end < 0 || member(run.combat, log[end].turn)?.allied !== false) return []
  if (log.slice(end + 1).some((e) => e.title === 'Move' && member(run.combat, e.source)?.allied))
    return []
  const start = log.findLastIndex((e, i) => i < end && member(run.combat, e.turn)?.allied === true)
  return log.slice(start + 1).filter((e) => e.action && !e.pending)
}
export function TurnResults({ run, items }: { run: Run; items: Entry[] }) {
  const c = run.combat,
    hero = member(c, 'player')
  const damage = items.flatMap((t) => t.changes).find((t) => t.kind === 'Damage' && t.id === 'player')
  return (
    <div className="feedback">
      <div className="accent">
        <Label big>Turn Results</Label>
      </div>
      <Readout run={run} id="player" />
      <div className="account" tabIndex={0}>
        {damage && (
          <div className="spread">
            Damage Value
            <b>
              {damage.before} → {hero.damage}
            </b>
          </div>
        )}
        {items.map((e, i) => (
          <div key={i} className="recap">
            {items[i - 1]?.source !== e.source && (
              <div className="accent">
                <StackedLabel max={111}>{name(run, e.source)}</StackedLabel>
              </div>
            )}
            <Rolls run={run} e={e} compact />
            {modifiers(run, e).map((m, j) => (
              <div className="good" key={j}>
                {m.title} · {m.results.map((t) => effectText(t)).join(', ')}
              </div>
            ))}
          </div>
        ))}
        <hr />
        {hero.defeated ? (
          <b className="bad">{name(run, 'player')} defeated</b>
        ) : (
          <div className="accent">
            {roundLabel(c.state.time.round)} · {name(run, c.state.time.active)}
            {run.log
              .slice(run.log.indexOf(items.at(-1)!) + 1)
              .filter((e) => e.title === 'Stamina')
              .flatMap((e) => e.changes)
              .map((d, i) =>
                d.kind === 'AP' && d.id === 'player' ? (
                  <div key={i} className="good">
                    Stamina · +{d.after! - d.before!} AP
                  </div>
                ) : null
              )}
          </div>
        )}
      </div>
    </div>
  )
}

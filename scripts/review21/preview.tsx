import { useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-10/latin-400.css'
import '@fontsource/nunito-sans/latin-700.css'
import '../../src/style.css'
import '../../src/bellwater.css'
import '../../src/encounters/encounters.css'
import '../../src/encounters/feedback.css'
import '../../src/journey/journey.css'
import '../../src/journey/play.css'
import './preview.css'
import { Display } from '../../src/Display.tsx'
import { Frame, Label, StackedLabel, Vitals } from '../../src/journey/Art.tsx'
import { Figure } from '../../src/encounters/Field.tsx'
import { Skill, Tags } from '../../src/encounters/Info.tsx'
import { Modal } from '../../src/Modal.tsx'
import { BattleLog } from '../../src/encounters/Feedback.tsx'
import { roman } from '../../src/encounters/generate.ts'
import { changeValue, type Entry } from '../../src/encounters/journal.ts'
import type { Run } from '../../src/encounters/run.ts'
import { exact, initial, select, status } from './target.ts'
import { Field } from './Field.tsx'
import type { Actor, Scene, Approach, Result, Command } from './types.ts'

declare global {
  interface Window {
    tape: string
    maps: Approach[]
  }
}
const hints = [
  'Four foes',
  'Range',
  'Crowded Zone',
  'Two Elites',
  'Include Self',
  'Mixed tiers',
  'Finishing blow',
]
// Seven-cell role markers from the approved UI v2 combat strip.
function RoleMark({ target = false }: { target?: boolean }) {
  const rows = target
    ? ['1112111', '1122211', '1223321', '2233322', '1443341', '1144411', '1114111']
    : ['1112111', '1123211', '1243321', '2333552', '1255621', '1126211', '1112111']
  const colors = target
    ? ['#ffad7a', '#461932', '#fc7053']
    : ['#160e20', '#88ede0', '#e9ffe2', '#5dc4b6', '#439f96']
  return (
    <svg aria-hidden viewBox="0 0 7 7" shapeRendering="crispEdges">
      {colors.map((fill, index) => (
        <path
          key={fill}
          fill={fill}
          d={rows
            .flatMap((row, y) =>
              [...row].map((n, x) => (+n === index + 2 ? 'M' + x + ' ' + y + 'h1v1h-1z' : ''))
            )
            .join('')}
        />
      ))}
    </svg>
  )
}

function impact(e: Entry, id: string) {
  const hit = e.results.find((t) => t.id === id && t.kind === 'Damage')
  const before = e.forecast.find((t) => t.id === id && t.kind === 'Damage')
  const damage = hit?.success ? hit.value + ' ' + hit.label : before?.success ? 'Blocked' : 'Miss'
  return [
    damage,
    ...e.changes.filter((c) => c.id === id && c.name).map((c) => c.name + ' ' + changeValue(c)),
  ].join(' · ')
}

function Encounter({
  scenes,
  index,
  reset,
  approach,
}: {
  scenes: Scene[]
  index: number
  reset: (i: number, scout: boolean) => void
  approach: boolean
}) {
  const s = scenes[index],
    map = window.maps[index]
  const [scout, setScout] = useState(approach)
  const [point, jump] = useState(0),
    [queue, enqueue] = useState<Result[]>([])
  const [dialog, open] = useState(''),
    [view, inspect] = useState('player')
  const [skill, rotate] = useState(0),
    [choice, choose] = useState<string[]>()
  const [list, setList] = useState<{ draft: string[]; zone?: number; page: number }>()
  const [preferred, prefer] = useState<string>()
  const n = s.nodes[point],
    q = queue[0],
    frame = s.frames[q?.frame ?? n.frame]
  const field = frame.field,
    unit = (id: string) => field.find((u) => u.id === id)!,
    name = (id: string) => s.cast[id].name
  const foes = field.filter((u) => !u.allied),
    log = frame.log.map((i) => s.events[i])
  const entry = q && s.events[q.event]
  const screen = scout ? 'Approach' : entry ? 'Result' : n.screen
  const turn = screen === 'Your Turn',
    reaction = screen === 'Reaction'
  const skills = s.skills.filter((k) => k.fn === 'Action'),
    k = skills[skill],
    guard = s.skills.at(-1)!
  const opts = n.options.filter((o) => o.type === 'use' && o.name === k.name)
  const area = k.bindings.some((b) => b.id === 'unique.explosive-n')
  const selected = choice ?? initial(opts, preferred)
  const ids = list?.draft ?? selected
  const use = exact(opts, ids),
    moves = n.options.filter((o) => o.type === 'move')
  const living = field.filter((u) => !u.defeated && !u.removed)
  const roster = [...living.filter((u) => !u.allied), ...living.filter((u) => u.allied)].filter(
    (u) => !list?.zone || u.zone === list.zone
  )
  const capacity = Math.max(0, ...opts.map((o) => o.ids.length))
  const source = entry?.source ?? (reaction ? n.source : undefined) ?? 'player'
  const targets = entry?.targets ?? (reaction ? ['player'] : turn ? ids : [])
  function close() {
    open('')
  }
  function info(id: string) {
    inspect(id)
    open('Combatant')
  }
  function changeSkill(i: number) {
    prefer(ids.find((id) => id !== 'player'))
    rotate((i + skills.length) % skills.length)
    choose(undefined)
    setList(undefined)
    close()
  }
  function commit(o: Command) {
    if (o.type === 'use' && turn) prefer(o.ids.find((id) => id !== 'player'))
    choose(undefined)
    setList(undefined)
    close()
    jump(o.next)
    enqueue(o.results)
  }
  function showList(zone?: number) {
    if (!turn || !opts.length) {
      open('Combatants')
      return
    }
    setList({ draft: ids, zone, page: 0 })
  }
  function aim(id: string) {
    if (!turn || !opts.length) return info(id)
    if (list?.zone && unit(id).zone !== list.zone) {
      showList(unit(id).zone)
      return
    }
    if (area && ids.includes(id) && id !== 'player' && !list) {
      showList(unit(id).zone)
      return
    }
    const next = select(opts, ids, id, area)
    if (next === ids) {
      if (!list) showList()
      return
    }
    if (list) setList({ ...list, draft: next })
    else choose(next)
  }
  function accept() {
    if (!use) return
    choose(ids)
    setList(undefined)
  }
  function send() {
    if (use) ids.includes('player') ? open('Target Rowan?') : commit(use)
  }
  function advance() {
    enqueue(queue.slice(1))
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (document.querySelector('dialog') || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      if (e.key === 'Escape') {
        e.preventDefault()
        list ? setList(undefined) : open('Menu')
        return
      }
      if (['Enter', ' '].includes(e.key)) {
        if (e.target instanceof HTMLButtonElement) return
        if (scout) setScout(false)
        else if (q) advance()
        else if (list) accept()
        else return
        e.preventDefault()
      } else if (turn && !list && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault()
        changeSkill(skill + (e.key === 'ArrowLeft' ? -1 : 1))
      } else if (turn && !list && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
        const options = opts.filter((o) => !o.ids.includes('player'))
        if (options.length) {
          e.preventDefault()
          choose(
            options[
              (options.indexOf(use!) + (e.key === 'ArrowDown' ? 1 : -1) + options.length) %
                options.length
            ].ids
          )
        }
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  function face(id: string) {
    return <Figure look={s.cast[id]} enemy={id !== 'player'} />
  }
  function row(u: Actor, line: string, extra?: ReactNode) {
    return (
      <>
        {face(u.id)}
        <span className="who">
          <StackedLabel max={77} big>
            {name(u.id)}
          </StackedLabel>
          <span>{line}</span>
          {extra}
        </span>
      </>
    )
  }
  function card(id: string, target = false) {
    if (!id)
      return (
        <button className="command" onClick={() => showList()} disabled={!opts.length}>
          {opts.length ? 'Choose Targets' : 'No targets'}
        </button>
      )
    const u = unit(id)
    const label =
      target && ids.length > 1
        ? 'Targets · ' + ids.length
        : (target ? 'Target' : 'Acting') + ' · ' + roman[u.zone]
    return (
      <div className={'status-card battle-card' + (target ? ' target-card' : '')}>
        <button className="card-face" onClick={() => info(id)} aria-label={'Inspect ' + name(id)}>
          {face(id)}
          <Vitals name={name(id)} damage={u.damage} threshold={u.threshold} effects={u.effects.length} />
        </button>
        <button
          className="balance"
          aria-label={target ? 'Choose Target' : 'Combatants'}
          onClick={() => (target ? showList() : open('Combatants'))}
        >
          <span className="role-label">
            <RoleMark target={target} />
            <Label>{label}</Label>
          </span>
          <span className="ap-value">
            <RoleMark />
            <Label>{u.ap + ' AP'}</Label>
          </span>
        </button>
      </div>
    )
  }
  function rosterPage() {
    const start = list!.page * 4
    return (
      <div className="rollcall">
        <div className="rheading">
          <span>{list!.zone ? 'Zone ' + roman[list!.zone] : 'Targets'}</span>
          <span className="good">{area ? 'Area · ' + ids.length : ids.length + ' / ' + capacity}</span>
        </div>
        <div className="people">
          {roster.slice(start, start + 4).map((u) => {
            const state = status(opts, u, ids, area)
            return (
              <button
                key={u.id}
                className="review-unit"
                aria-pressed={state === 'Selected'}
                disabled={!!state && state !== 'Selected'}
                onClick={() => aim(u.id)}
              >
                {row(
                  u,
                  'Zone ' + roman[u.zone] + '   ' + u.damage + ' / ' + u.threshold,
                  <em>
                    {area && u.allied && (!state || state === 'Selected')
                      ? state
                        ? 'Self included'
                        : 'Include Self'
                      : state || 'Available'}
                  </em>
                )}
              </button>
            )
          })}
        </div>
        {roster.length > 4 ? (
          <div className="pages">
            <button disabled={!start} onClick={() => setList({ ...list!, page: 0 })}>
              ◂ Previous
            </button>
            <button disabled={!!start} onClick={() => setList({ ...list!, page: 1 })}>
              Next ▸
            </button>
          </div>
        ) : (
          <div className="pages">
            {list!.zone ? <button onClick={() => showList()}>All Zones</button> : <span>{k.name}</span>}
          </div>
        )}
        <div className="pair">
          <button onClick={() => setList(undefined)}>Back</button>
          <button className="gold" disabled={!use} onClick={accept}>
            Select
          </button>
        </div>
      </div>
    )
  }
  function turnPage() {
    if (!opts.length && !moves.length && unit('player').ap === 0) {
      return (
        <div className="rbox exhausted">
          {card('player')}
          <div className="report short-result">
            {foes.map((u) => (
              <button key={u.id} className="review-unit" onClick={() => info(u.id)}>
                {row(
                  u,
                  u.removed || u.defeated
                    ? 'Defeated'
                    : 'Zone ' + roman[u.zone] + '   ' + u.damage + ' / ' + u.threshold
                )}
              </button>
            ))}
          </div>
          <button
            className="command gold"
            onClick={() => commit(n.options.find((o) => o.type === 'end')!)}
          >
            End Turn
          </button>
        </div>
      )
    }
    return (
      <div className="turn-page">
        {card('player')}
        {card(ids.at(-1)!, true)}
        <div className="turn-skill">
          <div className="skill-switch">
            <button aria-label="Previous Skill" onClick={() => changeSkill(skill - 1)}>
              ◂
            </button>
            <button className="skill-title" onClick={() => open('Action Skills')}>
              <StackedLabel max={74}>{k.name}</StackedLabel>
            </button>
            <button aria-label="Next Skill" onClick={() => changeSkill(skill + 1)}>
              ▸
            </button>
          </div>
          <div className="current-skill">
            <button onClick={() => open('Skill Details')}>Total {use?.total ?? k.total}</button>
            <Tags p={k} />
          </div>
        </div>
        <button className="gold use" disabled={!use} onClick={send}>
          {use
            ? 'Use · ' + use.ap + ' AP'
            : opts.length
              ? 'Choose Targets'
              : unit('player').ap
                ? 'Unavailable'
                : 'No AP'}
        </button>
        <div className="pair">
          <button disabled={!moves.length} onClick={() => open('Move')}>
            Move
          </button>
          <button onClick={() => commit(n.options.find((o) => o.type === 'end')!)}>End Turn</button>
        </div>
      </div>
    )
  }
  function scoutPage() {
    return (
      <div className="rollcall scout-list">
        <div className="rheading">
          <Label>{foes.length + ' Enemies'}</Label>
        </div>
        <div className="people">
          {foes.map((u) => (
            <div key={u.id} className="review-unit">
              {row(u, s.tiers[u.id])}
            </div>
          ))}
        </div>
        <button className="gold command" onClick={() => setScout(false)}>
          Fight
        </button>
        <button className="command" onClick={() => open('Encounters')}>
          Other Encounters
        </button>
      </div>
    )
  }
  function recapRow(e: Entry, i: number) {
    const target = e.targets[0]
    return (
      <div key={i} className="review-unit">
        {row(unit(e.source), e.title, <em>{impact(e, target).replace(' Damage', '')}</em>)}
      </div>
    )
  }
  function summary(e: Entry) {
    const last = log.lastIndexOf(e)
    const guardEntry = log.slice(last + 1).find((t) => t.modifier && t.parent === last)
    const incoming = e.forecast.find((t) => t.kind === 'Damage')
    const final = e.results.find((t) => t.kind === 'Damage')
    return (
      <section key={last} className="event">
        <div className="byline">{name(e.source)}</div>
        <div className="accent">{e.title}</div>
        {guardEntry && (
          <div className="good">
            {guardEntry.title} · {guardEntry.results.some((r) => r.success) ? 'Success' : 'Failed'}
            {incoming?.success && (
              <div>
                Damage {incoming.value} → {final?.success ? final.value : 0}
              </div>
            )}
          </div>
        )}
        {e.targets.map((id) => {
          const u = unit(id)
          return (
            <div className="hit" key={id}>
              {face(id)}
              <span>
                <b>{name(id)}</b>
                <span className="impact">{impact(e, id)}</span>
                <span>
                  {u.damage} / {u.threshold}
                  {(u.defeated || u.removed) && <strong> · Defeated</strong>}
                </span>
              </span>
            </div>
          )
        })}
      </section>
    )
  }
  function feedback() {
    const u = unit('player')
    if (reaction)
      return (
        <div className="rbox incoming">
          <h3>Reaction</h3>
          <button className="review-unit" onClick={() => info(source)}>
            {row(unit(source), n.action!)}
          </button>
          <div className="impact">
            {n.forecast
              ?.filter((f) => f.success)
              .map((f) =>
                f.kind === 'Damage' ? f.value + ' ' + f.label : f.label + ' ' + Math.ceil(f.value / 5)
              )
              .join(' · ')}
          </div>
          <button className="review-unit" onClick={() => info('player')}>
            {row(u, u.damage + ' / ' + u.threshold + '  ·  ' + u.ap + ' AP')}
          </button>
          <button className="guard" onClick={() => open('Skill Details')}>
            {guard.name} · {n.options[0].total}
          </button>
          <div className="pair">
            {n.options.map((o) => (
              <button className={o.type === 'use' ? 'gold' : ''} key={o.label} onClick={() => commit(o)}>
                {o.type === 'use' ? 'Defend · ' + o.ap + ' AP' : 'Pass'}
              </button>
            ))}
          </div>
        </div>
      )
    if (screen === 'Critical Success')
      return (
        <div className="rbox critical">
          <h3>{screen}</h3>
          <div>{n.action}</div>
          <span className="good">Rolled {n.roll}</span>
          {n.options.map((o) => (
            <button key={o.label} className="command" onClick={() => commit(o)}>
              {o.label}
            </button>
          ))}
        </div>
      )
    const end = screen === 'Victory' || screen === 'Defeat'
    const recap = log.filter((e) => e.action && !e.pending && !e.modifier && e.source !== 'player')
    return (
      <div className="rbox">
        <h3>{entry ? 'Result' : screen}</h3>
        {end && (
          <div className="good">
            {screen === 'Victory' ? '+' + s.payout.wealth + ' Wealth' : 'Rowan defeated'}
          </div>
        )}
        <div className={'report' + (entry ? ' one' : ' short-result')} tabIndex={0}>
          {entry
            ? summary(entry)
            : recap.length
              ? recap.map(recapRow)
              : foes.map((f) => (
                  <div key={f.id} className="review-unit">
                    {row(f, f.defeated || f.removed ? 'Defeated' : f.damage + ' / ' + f.threshold)}
                  </div>
                ))}
        </div>
        {entry ? (
          <button className="gold command" onClick={advance}>
            Continue
          </button>
        ) : (
          <>
            <div className="pair repeat">
              <button className="gold" onClick={() => reset(index, false)}>
                Retry Turn
              </button>
              <button onClick={() => open('Encounters')}>Encounters</button>
            </div>
          </>
        )}
      </div>
    )
  }
  const seen = unit(view)
  const run = { combat: { state: frame }, cast: s.cast, log } as unknown as Run
  function content() {
    switch (dialog) {
      case 'Menu':
        return (
          <div className="menu">
            <button onClick={close}>Resume</button>
            {!scout && (
              <>
                <button onClick={() => open('Combatants')}>Combatants</button>
                <button onClick={() => reset(index, false)}>Restart Turn</button>
                <button onClick={() => reset(index, true)}>View Approach</button>
              </>
            )}
            <button onClick={() => open('Encounters')}>Other Encounters</button>
          </div>
        )
      case 'Encounters':
        return (
          <div className="menu locations">
            {scenes.map((c, i) => (
              <button key={c.title} onClick={() => reset(i, true)}>
                {c.title}
                <small>{hints[i]}</small>
              </button>
            ))}
          </div>
        )
      case 'Combatants':
        return (
          <div className="lineup">
            {s.order.map((id) => {
              const u = unit(id)
              return (
                <button className="review-unit" key={id} onClick={() => info(id)}>
                  {row(
                    u,
                    u.defeated || u.removed ? 'Defeated' : 'Zone ' + roman[u.zone] + ' · ' + u.ap + ' AP'
                  )}
                  <span>
                    {u.damage} / {u.threshold}
                  </span>
                </button>
              )
            })}
          </div>
        )
      case 'Combatant':
        return (
          <div className="menu">
            <div className="review-unit">{row(seen, s.tiers[view] ?? 'Player')}</div>
            <div>
              {seen.damage} / {seen.threshold} · {seen.ap} AP · Zone {roman[seen.zone]}
            </div>
            {seen.effects.map(([type, e, v], i) => (
              <div key={i}>
                {type} · {e} {v}
              </div>
            ))}
            {turn && opts.length > 0 && (
              <button
                onClick={() => {
                  close()
                  showList()
                }}
              >
                Choose Target
              </button>
            )}
          </div>
        )
      case 'Action Skills':
        return (
          <div className="menu">
            {skills.map((p, i) => (
              <button key={p.name} onClick={() => changeSkill(i)}>
                {p.name}
              </button>
            ))}
          </div>
        )
      case 'Skill Details':
        return <Skill p={reaction ? guard : k} />
      case 'Battle Log':
        return <BattleLog run={run} />
      case 'Move':
        return (
          <div className="menu">
            {moves.map((o) => (
              <button key={o.label} onClick={() => commit(o)}>
                Zone {roman[o.zone!]} · 1 AP
              </button>
            ))}
          </div>
        )
      case 'Target Rowan?':
        return (
          <div className="menu">
            <div>
              {k.name} → {ids.map(name).join(', ')}
            </div>
            <div className="pair">
              <button onClick={close}>Back</button>
              <button className="gold" onClick={() => commit(use!)}>
                Use · {use?.ap} AP
              </button>
            </div>
          </div>
        )
    }
  }
  return (
    <Frame j={s.theme as never}>
      <main className="group-play review" data-screen={list ? 'Targets' : screen} data-region={s.theme}>
        {scout ? (
          <section className="field">
            <img className="approach" src={map.url} alt={s.title} />
            <span className="badge" style={{ left: map.x / 2 + 'rem', top: map.y / 2 - 76 + 'rem' }}>
              {foes.length} Enemies
            </span>
          </section>
        ) : (
          <Field
            scene={s}
            field={field}
            source={source}
            targets={targets}
            aim={aim}
            openZone={(z) => showList(z)}
            turn={turn && !!opts.length}
          />
        )}
        <aside aria-label="Encounter Controls">
          <div className="top">
            {scout ? (
              <span>
                <Label max={90}>{s.title}</Label>
              </span>
            ) : (
              <button onClick={() => open('Battle Log')} aria-label="Battle Log">
                <Label max={90}>{'Battle Log · Round ' + frame.time.round}</Label>
              </button>
            )}
            <i />
            <button aria-label="Menu" onClick={() => open('Menu')}>
              ☰
            </button>
          </div>
          <div className="page" key={point + '-' + queue.length + '-' + screen}>
            {scout ? scoutPage() : list ? rosterPage() : turn ? turnPage() : feedback()}
          </div>
        </aside>
        {dialog && (
          <Modal key={dialog} title={dialog === 'Combatant' ? name(view) : dialog} close={close}>
            {content()}
          </Modal>
        )}
      </main>
    </Frame>
  )
}

function Review({ scenes }: { scenes: Scene[] }) {
  const [page, set] = useState({ serial: 0, index: 0, approach: true })
  return (
    <Display>
      <Encounter
        key={page.serial}
        scenes={scenes}
        index={page.index}
        approach={page.approach}
        reset={(index, approach) => set({ index, approach, serial: page.serial + 1 })}
      />
    </Display>
  )
}
async function start() {
  const bytes = Uint8Array.from(atob(window.tape), (s) => s.charCodeAt(0))
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const scenes = await new Response(stream).json()
  createRoot(document.getElementById('root')!).render(<Review scenes={scenes} />)
}
start()

import { useEffect, useRef, useState } from 'react'

import { Modal } from '../Modal.tsx'
import { Label, StackedLabel, Vitals } from '../journey/Art.tsx'

import { pulse, unlock } from '../sound.ts'
import { picked } from './removals.ts'
import { canFlee, finished, previewUse } from '../rules/combat.ts'
import { active } from '../rules/conditions.ts'
import { roman } from './generate.ts'
import { play, type Run, type Beat } from './run.ts'
import { member, type Option } from './decisions.ts'
import { EncounterField, Figure } from './Field.tsx'
import { RecordSheet, Skill, Tags } from './Info.tsx'
import './encounters.css'
import { BattleLog, Reaction, Result, TurnResults, recentTurn } from './Feedback.tsx'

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
type Dialog =
  | 'Journey Menu'
  | 'Flee Combat?'
  | 'Choose Target'
  | 'Battle Log'
  | 'Turn Results'
  | 'Acting'
  | 'Action Skills'
  | 'Move'
  | 'Combatants'
  | 'Turn Order'
  | 'Skill Details'
  | 'Skill Options'
  | 'Choose Deployment'
  | number
export type Props = {
  link: {
    run: Run
    confirmResults: boolean
    suspended: boolean
    reviewed: (review: Beat[] | undefined) => void
    earnings: number
    pay: number
    saved: boolean
    change: (run: Run) => void
    finish: () => void
    fleeTo: string
    flee: () => void
    tools: React.ReactNode
  }
  audio: boolean
  toggle: (v: boolean) => void
}
function cost(run: Run, o: Option) {
  const cmd = o.cmd
  const pay =
    cmd.type === 'use' && cmd.id !== 'player' && cmd.choice.ownAP === 0
      ? 'player'
      : cmd.type === 'move' || cmd.type === 'task'
        ? cmd.payer
        : undefined
  const ap = o.preview?.ap ?? (cmd.type === 'task' || cmd.type === 'move' ? 1 : 0)
  if (cmd.type === 'use' && cmd.choice.ownAP && cmd.choice.ownAP < ap)
    return cmd.choice.ownAP + ' AP + ' + run.cast.player.name + ' ' + (ap - cmd.choice.ownAP) + ' AP'
  return ap
    ? (pay && 'id' in cmd && pay !== cmd.id ? run.cast[pay].name + ' ' : '') + ap + ' AP'
    : 'Free'
}
function user(o: Option) {
  return 'id' in o.cmd ? o.cmd.id : 'player'
}

// Selection stays local until confirmation. Closing never rolls or pays AP.
function RemovalPicker({
  run,
  option,
  close,
  choose,
}: {
  run: Run
  option: Option
  close: () => void
  choose: (indexes: number[]) => void
}) {
  const items = option.removals!
  const [checked, setChecked] = useState<number[]>([])
  const selectedItems = new Set(checked)
  const toggle = (i: number) =>
    setChecked((old) =>
      old.includes(i) ? old.filter((k) => k !== i) : [...old, i].sort((a, b) => a - b)
    )
  const { cmd } = picked([option], { index: 0, remove: checked })
  const preview = cmd.type === 'use' ? previewUse(run.combat, cmd) : undefined
  return (
    <Modal title="Multiremoval" close={close}>
      <div className="removal-list">
        {items.map(({ kind, target, name }, i) => (
          <button key={i} aria-pressed={selectedItems.has(i)} onClick={() => toggle(i)}>
            <span>{selectedItems.has(i) ? '✓' : '–'}</span>
            <span>
              {name}
              <small>
                {run.cast[target].name} · {kind}
              </small>
            </span>
          </button>
        ))}
      </div>
      <div className="removal-actions">
        <button
          onClick={() => setChecked(checked.length === items.length ? [] : items.map((_, i) => i))}
        >
          {checked.length === items.length ? 'Clear All' : 'Select All'}
        </button>
        <button onClick={() => choose(checked)}>
          {checked.length ? 'Remove ' + checked.length : 'Skip Remove'}
          {preview ? ' · Roll ' + preview.total : ''}
        </button>
      </div>
    </Modal>
  )
}

export function Encounters({ audio, link }: Props) {
  const run = link.run
  const [modal, open] = useState<Dialog | null>(null)
  const [removing, selectRemovals] = useState<Option>()
  const [detail, inspect] = useState('')
  const menuButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (modal || detail || removing) return
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.repeat || e.defaultPrevented || menuButton.current?.closest('[inert]'))
        return
      e.preventDefault()
      open('Journey Menu')
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [modal, detail, removing])
  const [history, queue] = useState<Beat[]>(() => (link.confirmResults ? (run.review ?? []) : []))
  const [zone, deploy] = useState(2)
  const [focus, control] = useState(run.lastAction?.id ?? 'player')
  const [target, aim] = useState(run.lastAction?.target ?? '')
  const [selected, change] = useState(run.lastAction?.name ?? '')
  const beat = history[0]
  const busy = !!beat
  const paused = !!(modal || detail || link.suspended)
  const sounded = useRef<Beat | undefined>(undefined)
  function advanceResult() {
    if (!beat) return
    if (!beat.confirm) {
      queue(history.filter((b) => b.confirm))
      return
    }
    const rest = history.slice(1)
    queue(rest)
    const unread = rest.filter((b) => b.confirm)
    link.reviewed(unread.length ? unread : undefined)
  }
  useEffect(() => {
    if (link.confirmResults || !run.review) return
    queue([])
    link.reviewed(undefined)
  }, [link.confirmResults, run.review])
  useEffect(() => {
    if (!beat?.confirm || paused) return
    function proceed(e: KeyboardEvent) {
      if (e.repeat || e.defaultPrevented || ![' ', 'Enter'].includes(e.key)) return
      if (e.target instanceof Element && e.target.closest('button:not(.command),dialog,input,select'))
        return
      e.preventDefault()
      advanceResult()
    }
    window.addEventListener('keydown', proceed)
    return () => window.removeEventListener('keydown', proceed)
  })
  useEffect(() => {
    if (!beat || paused) return
    if (audio && sounded.current !== beat) {
      sounded.current = beat
      if (beat.defend) pulse('Defend')
      else if (Object.values(beat.changes).some((n) => n < 0)) pulse('Recovery')
      else if (beat.attack || Object.keys(beat.changes).length) pulse('Impact')
    }
    if (beat.confirm) return
    const timer = setTimeout(() => queue((rest) => rest.slice(1)), beat.attack ? 330 : 390)
    return () => clearTimeout(timer)
  }, [beat, paused])
  const s = run,
    c = s.combat,
    field = c.state.field
  const { next, cast } = s
  const acting = member(c, focus)
  const unit = acting && !acting.defeated && !acting.removed ? acting : field[0]
  const enemies = field.filter((u) => !u.allied && !u.removed && !u.defeated)
  const alive = field.filter((u) => !u.removed)
  const first = enemies[0] ?? field[0]
  const options = next.options
  const skills = unit.catalog.map((i) => i.purchase).filter((p) => p.fn === 'Action')
  const uses = options.filter((o) => o.cmd.type === 'use' && user(o) === unit.id)
  const k =
    skills.find((p) => p.name === selected) ??
    uses.find((o) => o.target && !member(c, o.target).allied)?.skill ??
    skills[0]
  const actions = uses.filter((o) => o.skill === k)
  const autoSelf =
    k?.labels.includes('Self Only') ||
    (k?.labels.includes('Self') && actions.every((o) => !o.target || o.target === unit.id))
  const dest = autoSelf
    ? unit.id
    : (alive.find((u) => u.id === target && (!u.defeated || actions.some((o) => o.target === target)))
        ?.id ??
      actions.find((o) => o.target && enemies.some((u) => u.id === o.target))?.target ??
      actions[0]?.target ??
      first.id)
  const applicable = actions.filter(
    (o) =>
      !o.target || o.target === dest || (o.cmd.type === 'use' && o.cmd.choice.targets.includes(dest))
  )
  const use = applicable[0]
  const reaction = next.title === 'Reaction' || next.title === 'After Resolution'
  const frame = c.state.stack.at(-1)
  const deployment = c.stage === 'deploy'
  const places = options.filter((o) => o.cmd.type === 'deploy')
  const choice = places.find((o) => o.cmd.type === 'deploy' && o.cmd.zone === zone) ?? places[0]
  const preview = choice?.cmd.type === 'deploy' ? choice.cmd.zone : undefined
  const deployments = places.filter((o) => o.cmd.type === 'deploy' && o.cmd.zone === preview)
  const moves = options.filter((o) => o.cmd.type === 'move' && user(o) === unit.id)
  const special = options.filter((o) =>
    ['release', 'summon', 'activate', 'reduceDisable', 'transfer'].includes(o.cmd.type)
  )
  const end = options.find((o) => o.cmd.type === 'end')
  const view = beat?.combat ?? c
  const visible = beat ? { ...s, combat: view, log: beat.log } : s
  const recent = !busy && !reaction ? recentTurn(s) : []
  const actor = busy ? beat.entry.source : reaction ? user(options[0]) : unit.id
  function close() {
    open(null)
    inspect('')
  }
  function send(o: Option, remove?: number[]) {
    if (busy) return
    if (o.removals && !remove) {
      selectRemovals(o)
      return
    }
    selectRemovals(undefined)
    const beats: Beat[] = []
    const index = options.indexOf(o)
    const r = play(s, remove?.length ? { index, remove } : index, beats)
    const confirmations = beats.filter((b) => b.confirm)
    if (link.confirmResults && confirmations.length) r.review = confirmations
    link.change(r)
    close()
    if (o.cmd.type === 'end' || o.cmd.type === 'deploy') {
      control('player')
      change('')
      aim('')
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    queue(
      reduce
        ? (r.review ?? [])
        : link.confirmResults
          ? beats
          : beats.map((b) => ({ ...b, confirm: false }))
    )
  }
  function take(id: string) {
    if (c.stage === 'turn' && next.title === 'Your Turn') {
      aim(id)
      if (autoSelf) change(skills.find((p) => p.labels.includes('Attack'))?.name ?? '')
      close()
    } else inspect(id)
  }
  function rotate(by: number) {
    change(skills[(skills.indexOf(k) + by + skills.length) % skills.length].name)
  }
  function card(id: string, asTarget = false) {
    const u = member(c, id),
      count = active(u.conditions).length
    return (
      <div className={'status-card battle-card' + (asTarget ? ' target-card' : '')}>
        <button
          className="card-face"
          onClick={() => inspect(id)}
          aria-label={'Inspect ' + cast[id].name}
          aria-description={'Damage Value ' + u.damage + ' / Defeat Threshold ' + u.threshold}
        >
          <Figure look={cast[id]} enemy={!u.allied} />
          <Vitals name={cast[id].name} damage={u.damage} threshold={u.threshold} effects={count} />
        </button>
        <button
          className="balance"
          aria-label={asTarget ? 'Choose Target' : 'Command Units'}
          onClick={() => open(asTarget ? 'Choose Target' : 'Acting')}
        >
          <span className="role-label">
            <RoleMark target={asTarget} />
            <Label>{(asTarget ? 'Target' : 'Acting') + ' · ' + roman[u.zone]}</Label>
          </span>
          <span className="ap-value">
            <RoleMark />
            <Label>{u.ap + ' AP'}</Label>
          </span>
        </button>
      </div>
    )
  }
  function option(o: Option) {
    const id = o.cmd.type === 'transfer' ? o.cmd.from : user(o),
      action = o.cmd.type === 'use'
    const showPay = action || o.cmd.type === 'move' || o.cmd.type === 'task'
    const cmd = o.cmd
    const extra =
      cmd.type === 'transfer'
        ? ' → ' + cast[cmd.to].name + ' · ' + cast[cmd.payer].name + ' 1 AP'
        : cmd.type === 'compel' || cmd.type === 'reduceDisable'
          ? ' · ' + cast[cmd.payer ?? id].name + ' 1 AP'
          : ''
    const targets =
      cmd.type === 'use' || cmd.type === 'resolve' || cmd.type === 'release'
        ? cmd.choice?.targets
        : undefined
    const target =
      targets && targets.length > 1
        ? ' → ' + targets.map((id) => cast[id].name).join(', ')
        : o.target && (o.target !== id || o.cmd.type === 'resolve')
          ? ' → ' + cast[o.target].name
          : ''
    return (
      <button key={options.indexOf(o)} onClick={() => send(o)}>
        {id !== 'player' ? cast[id].name + ' · ' : ''}
        {o.skill?.displayName ? o.label.replace(o.skill.name, o.skill.displayName) : o.label}
        {target}
        {showPay ? ' · ' + cost(s, o) : extra}
      </button>
    )
  }
  function list(units: typeof field, mode: 'control' | 'target' | 'inspect') {
    return (
      <div className="roster">
        {units.map((u) => (
          <div key={u.id}>
            <button
              aria-label={
                (mode === 'control' ? 'Command ' : mode === 'target' ? 'Choose ' : 'View ') +
                cast[u.id].name
              }
              onClick={() => {
                if (mode === 'inspect') inspect(u.id)
                else if (mode === 'control') {
                  control(u.id)
                  change('')
                  close()
                } else take(u.id)
              }}
            >
              <Figure enemy={!u.allied} look={cast[u.id]} />
              <span>
                {cast[u.id].name} · {roman[u.zone]}
                <small>
                  {u.defeated
                    ? 'Defeated'
                    : u.removed
                      ? 'Withdrawn'
                      : (u.allied ? (u.owner ? 'Independent Skill' : 'Player') : 'Enemy') +
                        ' · ' +
                        u.ap +
                        ' AP'}{' '}
                  · {u.damage}/{u.threshold}
                </small>
              </span>
            </button>
            {mode !== 'inspect' && <button onClick={() => inspect(u.id)}>Info</button>}
          </div>
        ))}
      </div>
    )
  }

  const title = typeof modal === 'number' ? 'Combat Zone ' + roman[modal] : modal
  return (
    <main
      className={s.belfry?.kiln ? 'group-play tower kiln' : s.belfry ? 'group-play tower' : 'group-play'}
      data-region={s.stage ?? 'bellwater'}
      onPointerDown={() => {
        if (audio) unlock()
      }}
      onKeyDown={() => {
        if (audio) unlock()
      }}
    >
      <EncounterField
        run={s}
        beat={beat}
        preview={preview}
        acting={finished(view) ? '' : actor}
        target={
          beat
            ? (beat.facing.targets[0] ?? '')
            : finished(c) || deployment
              ? ''
              : reaction
                ? (frame?.event.source ?? '')
                : dest
        }
        inspect={inspect}
        inspectZone={open}

        deploy={deploy}
        aim={take}
      />
      {!!recent.length && (
        <button className="turn-recap" onClick={() => open('Turn Results')}>
          <Label>Turn Results</Label>
        </button>
      )}
      <aside aria-label="Encounter Controls">
        <div className="top">
          <button onClick={() => open('Battle Log')} aria-label="Battle Log">
            <Label max={90}>{'Battle Log · Round ' + view.state.time.round}</Label>
          </button>
          <i title={link.saved ? 'Saved Locally' : 'Saving Encounter'} className="saved" />
          <button ref={menuButton} aria-label="Menu" onClick={() => open('Journey Menu')}>
            ☰
          </button>
        </div>
        <div className="page" key={s.picks.length + '-' + (busy ? history.length : 'ready')}>
          {busy ? (
            <Result run={visible} beat={beat} next={advanceResult} />
          ) : reaction && frame ? (
            <Reaction run={s} send={send} cost={cost} />
          ) : deployment ? (
            <>
              <h3>{cast.enemy0.name}</h3>
              <button className="scout" onClick={() => open('Combatants')} aria-label="Scout Enemies">
                {enemies.map((u) => (
                  <Figure enemy={!u.allied} look={cast[u.id]} key={u.id} />
                ))}
              </button>
              <button onClick={() => inspect('player')}>{cast.player.name} · Skills</button>
              <div className="stepper">
                <button
                  aria-label="Previous Zone"
                  disabled={!places.some((o) => o.cmd.type === 'deploy' && o.cmd.zone < preview!)}
                  onClick={() => {
                    const o = places
                      .filter((o) => o.cmd.type === 'deploy' && o.cmd.zone < preview!)
                      .at(-1)
                    if (o?.cmd.type === 'deploy') deploy(o.cmd.zone)
                  }}
                >
                  ◂
                </button>
                Zone {roman[preview!]}
                <button
                  aria-label="Next Zone"
                  disabled={!places.some((o) => o.cmd.type === 'deploy' && o.cmd.zone > preview!)}
                  onClick={() => {
                    const o = places.find((o) => o.cmd.type === 'deploy' && o.cmd.zone > preview!)
                    if (o?.cmd.type === 'deploy') deploy(o.cmd.zone)
                  }}
                >
                  ▸
                </button>
              </div>
              <button
                className="gold"
                onClick={() => (deployments.length > 1 ? open('Choose Deployment') : send(choice))}
              >
                Deploy
              </button>
            </>
          ) : finished(c) ? (
            <>
              <div className="title">
                {
                  {
                    won: 'Victory',

                    dead: 'Death',
                    survived: 'Survived',
                  }[c.stage as 'won' | 'dead' | 'survived']
                }
              </div>
              <p>
                {c.stage === 'survived'
                  ? 'Gained ' +
                    c.offer?.name +
                    '. ' +
                    (link.earnings ? 'Lost ' + link.earnings + ' Wealth. ' : '') +
                    'Rest in town before leaving.'
                  : c.stage === 'won'
                    ? '+' + link.pay + ' Wealth'
                    : 'This Journey has ended.'}
              </p>
              <button onClick={() => inspect('player')}>View Build</button>

              <button className="gold" onClick={link.finish}>
                {c.stage === 'dead'
                  ? 'End Journey'
                  : c.stage === 'survived'
                    ? 'Return to Town'
                    : 'Collect Rewards'}
              </button>
            </>
          ) : next.title === 'Your Turn' && k && end ? (
            <div className="turn-page">
              {card(unit.id)}
              {card(dest, true)}
              <div className="turn-skill">
                <div className="skill-switch">
                  <button
                    aria-label="Previous Skill"
                    disabled={skills.length < 2}
                    onClick={() => rotate(-1)}
                  >
                    ◂
                  </button>
                  <button
                    className="skill-title"
                    onClick={() => open('Action Skills')}
                    aria-label="Action Skills"
                  >
                    <StackedLabel max={74}>{k.displayName ?? k.name}</StackedLabel>
                  </button>
                  <button aria-label="Next Skill" disabled={skills.length < 2} onClick={() => rotate(1)}>
                    ▸
                  </button>
                </div>
                <div className="current-skill">
                  <button onClick={() => open('Skill Details')}>
                    {use?.preview
                      ? 'Total ' +
                        use.preview.total +
                        (use.preview.mode === 'ordinary' ? '' : ' · ' + use.preview.mode)
                      : 'Skill Total ' + k.total}
                  </button>
                  <Tags p={k} />
                </div>
              </div>
              <button
                disabled={!use}
                className="gold use"
                onClick={() => (applicable.length > 1 ? open('Skill Options') : send(use))}
              >
                {use
                  ? applicable.length > 1
                    ? 'Use · Options'
                    : 'Use · ' + cost(s, use)
                  : 'Unavailable'}
              </button>
              <div className="pair">
                <button onClick={() => open('Move')} disabled={!moves.length && !special.length}>
                  Move{special.length ? ' ▸' : ''}
                </button>
                <button onClick={() => send(end)}>End Turn</button>
              </div>
            </div>
          ) : (
            <>
              <div className="title">
                <Label big max={112}>
                  {next.title}
                </Label>
              </div>
              {c.critical && (
                <p>
                  {c.critical.use.name}
                  <br />
                  Roll {c.critical.roll.used} · {c.critical.roll.degrees} Degrees
                </p>
              )}
              {c.stage === 'confirm' && <p>Death permanently ends this Journey.</p>}
              {c.stage === 'defeat' && c.offer && (
                <>
                  <p>
                    Accept the Flaw to survive and return to town to Rest.{' '}
                    {link.earnings > 0 ? 'You lose ' + link.earnings + ' Wealth.' : ''}
                  </p>
                  <Skill p={c.offer} />
                </>
              )}
              {options.map(option)}
              {options
                .filter((o, i) => o.skill && options.findIndex((a) => a.skill === o.skill) === i)
                .map((o, i) => (
                  <Skill p={o.skill!} key={i} />
                ))}
            </>
          )}
        </div>
      </aside>
      {modal && title && (
        <Modal key={title} title={title} close={close}>
          {modal === 'Journey Menu' ? (
            <div className="menu">
              <button onClick={close}>Resume</button>
              <button onClick={() => open('Combatants')}>Combatants</button>
              <button onClick={() => open('Turn Order')}>Turn Order</button>
              <button onClick={() => open('Battle Log')}>Battle Log</button>
              {!busy && canFlee(c) && <button onClick={() => open('Flee Combat?')}>Flee</button>}

              {!!s.belfry?.mist && <p>Mist · Magnitude 5 [Blind] · Zone {roman[s.belfry.mist]}</p>}
              <div className="battle-tools" onClick={close}>
                {link.tools}
              </div>
            </div>
          ) : modal === 'Flee Combat?' ? (
            <>
              <p>
                Return to {link.fleeTo} without a victory or rewards? Your wounds remain.
                {s.belfry && ' This ends your dungeon visit.'}
              </p>
              {link.earnings > 0 && <p>You’ll lose {link.earnings} unbanked Wealth.</p>}
              <div className="pair">
                <button onClick={close}>Cancel</button>
                <button onClick={link.flee}>Flee</button>
              </div>
            </>
          ) : modal === 'Combatants' ? (
            list(view.state.field, 'inspect')
          ) : modal === 'Choose Target' ? (
            list(alive, 'target')
          ) : modal === 'Acting' ? (
            <>
              {list(
                alive.filter((u) => u.allied && !u.defeated),
                'control'
              )}
              {special.map(option)}
            </>
          ) : modal === 'Move' ? (
            <div className="menu">{[...moves, ...special].map(option)}</div>
          ) : modal === 'Choose Deployment' ? (
            <>
              <p>
                Choose the starting Zone for a Detached Skill. A dash means a Summon starts withdrawn.
              </p>
              <div className="menu">{deployments.map(option)}</div>
            </>
          ) : modal === 'Action Skills' ? (
            <>
              {skills.map((p) => (
                <div className="skill-pick" key={p.name}>
                  <Skill p={p} />
                  <button
                    aria-label={'Select ' + (p.displayName ?? p.name)}
                    onClick={() => {
                      change(p.name)
                      close()
                    }}
                  >
                    Select
                  </button>
                </div>
              ))}
            </>
          ) : modal === 'Skill Details' && k ? (
            <>
              <Skill p={k} />
              <p>
                {use?.preview
                  ? 'Roll at ' + use.preview.total + ' · ' + cost(s, use)
                  : 'No legal use on the selected target. Check the Tags, AP and active effects.'}
              </p>
            </>
          ) : modal === 'Skill Options' ? (
            <div className="menu">{applicable.map(option)}</div>
          ) : modal === 'Turn Order' ? (
            <>
              {list(
                view.order.map((o) => member(view, o.id)),
                'inspect'
              )}
            </>
          ) : modal === 'Battle Log' ? (
            <BattleLog run={visible} />
          ) : modal === 'Turn Results' ? (
            <TurnResults run={s} items={recent} />
          ) : typeof modal === 'number' ? (
            list(
              alive.filter((u) => u.zone === modal),
              next.title === 'Your Turn' ? 'target' : 'inspect'
            )
          ) : null}
        </Modal>
      )}
      {removing && (
        <RemovalPicker
          run={s}
          option={removing}
          close={() => selectRemovals(undefined)}
          choose={(indexes) => send(removing, indexes)}
        />
      )}
      {detail && (
        <Modal title={cast[detail].name} close={() => inspect('')}>
          <RecordSheet run={visible} id={detail} />
        </Modal>
      )}
    </main>
  )
}

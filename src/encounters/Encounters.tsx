import { useEffect, useState } from 'react'

import { Modal } from '../Modal.tsx'
import { Reference } from '../Reference.tsx'

import { chime, unlock } from '../sound.ts'
import { finished } from '../rules/combat.ts'
import { active } from '../rules/conditions.ts'
import { roman } from './generate.ts'
import { play, eventName, type Run, type Beat } from './run.ts'
import { member, type Option } from './decisions.ts'
import { EncounterField, Figure } from './Field.tsx'
import { RecordSheet, Skill, Tags } from './Info.tsx'
import './encounters.css'

type Dialog =
  | 'Field Journal'
  | 'Choose Target'
  | 'Battle Log'
  | 'Acting'
  | 'Action Skills'
  | 'Move'
  | 'Field Guide'
  | 'Combatants'
  | 'Turn Order'
  | 'Skill Details'
  | 'Skill Options'
  | 'Choose Deployment'
  | number
export type Props = {
  link: {
    run: Run
    earnings: number
    saved: boolean
    change: (run: Run) => void
    finish: () => void
    tools: React.ReactNode
  }
  update?: () => void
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
  return ap
    ? (pay && 'id' in cmd && pay !== cmd.id ? run.cast[pay].name + ' ' : '') + ap + ' AP'
    : 'Free'
}
function user(o: Option) {
  return 'id' in o.cmd ? o.cmd.id : 'player'
}

export function Encounters({ update, audio, toggle, link }: Props) {
  const run = link.run
  const [modal, open] = useState<Dialog | null>(null)
  const [detail, inspect] = useState('')
  const [history, queue] = useState<Beat[]>([])
  const [zone, deploy] = useState(2)
  const [focus, control] = useState(run.lastAction?.id ?? 'player')
  const [target, aim] = useState(run.lastAction?.target ?? '')
  const [selected, change] = useState(run.lastAction?.name ?? '')
  const beat = history[0]
  const busy = !!beat
  useEffect(() => {
    if (!beat || modal || detail) return
    if (audio) chime(beat.attack ? [392, 262] : Object.keys(beat.changes).length ? [124] : [330])
    const timer = setTimeout(() => queue((rest) => rest.slice(1)), beat.attack ? 330 : 390)
    return () => clearTimeout(timer)
  }, [beat, modal, detail])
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
  const autoSelf = k?.labels.includes('Self') || k?.labels.includes('Self Only')
  const dest = autoSelf
    ? unit.id
    : (alive.find((u) => u.id === target && !u.defeated)?.id ??
      actions.find((o) => o.target && enemies.some((u) => u.id === o.target))?.target ??
      first.id)
  const applicable = actions.filter((o) => o.target === dest)
  const use = applicable[0]
  const reaction = next.title === 'Reaction' || next.title === 'After Resolution'
  const frame = c.state.stack.at(-1)
  const deployment = c.stage === 'deploy'
  const places = options.filter((o) => o.cmd.type === 'deploy')
  const choice = places.find((o) => o.cmd.type === 'deploy' && o.cmd.zone === zone) ?? places[0]
  const preview = choice?.cmd.type === 'deploy' ? choice.cmd.zone : undefined
  const deployments = places.filter((o) => o.cmd.type === 'deploy' && o.cmd.zone === preview)
  const moves = options.filter((o) => o.cmd.type === 'move' && user(o) === unit.id)
  const special = options.filter((o) => ['release', 'summon'].includes(o.cmd.type))
  const end = options.find((o) => o.cmd.type === 'end')
  const view = beat?.combat ?? c
  const actor = busy ? (beat.attack ?? view.state.time.active) : reaction ? user(options[0]) : unit.id
  function close() {
    open(null)
    inspect('')
  }
  function send(o: Option) {
    if (busy) return
    const beats: Beat[] = []
    const r = play(s, options.indexOf(o), beats)
    link.change(r)
    close()
    if (o.cmd.type === 'end' || o.cmd.type === 'deploy') {
      control('player')
      change('')
      aim('')
    }
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) queue(beats)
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
      <div className="entry-card">
        <button
          className="vitals"
          onClick={() => inspect(id)}
          aria-label={'Inspect ' + cast[id].name}
          aria-description={'Damage Value ' + u.damage + ' / Defeat Threshold ' + u.threshold}
        >
          <Figure look={cast[id]} />
          <span>
            <span className="unit-name">{cast[id].name}</span>
            <i>
              <i style={{ width: Math.min(100, (100 * u.damage) / (u.threshold || 1)) + '%' }} />
            </i>
            <small>
              <span className="damage">
                Damage {u.damage}/{u.threshold}
              </span>
              {count > 0 && <em>{count}◆</em>}
            </small>
          </span>
        </button>
        <div className="focus-row">
          <button
            className="unit-action"
            aria-label={asTarget ? 'Choose Target' : 'Command Units'}
            onClick={() => open(asTarget ? 'Choose Target' : 'Acting')}
          >
            {asTarget ? 'Target' : 'Acting'} · {roman[u.zone]} ▸
          </button>
          <b>◆ {u.ap} AP</b>
        </div>
      </div>
    )
  }
  function option(o: Option) {
    const id = user(o),
      action = o.cmd.type === 'use'
    const showPay = action || o.cmd.type === 'move' || o.cmd.type === 'task'
    const target =
      o.target && (o.target !== id || o.cmd.type === 'resolve') ? ' → ' + cast[o.target].name : ''
    return (
      <button key={options.indexOf(o)} onClick={() => send(o)}>
        {id !== 'player' ? cast[id].name + ' · ' : ''}
        {o.skill?.displayName ? o.label.replace(o.skill.name, o.skill.displayName) : o.label}
        {target}
        {showPay ? ' · ' + cost(s, o) : ''}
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
              <Figure look={cast[u.id]} />
              <span>
                {cast[u.id].name} · {roman[u.zone]}
                <small>
                  {u.defeated
                    ? 'Defeated'
                    : u.removed
                      ? 'Withdrawn'
                      : (s.tiers[u.id] ?? (u.owner ? 'Independent Skill' : 'Player')) +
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

  const current = beat?.text ?? s.log.at(-1)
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
        acting={actor}
        target={reaction ? (frame?.event.source ?? '') : dest}
        inspect={inspect}
        inspectZone={open}
        log={() => open('Battle Log')}
        deploy={deploy}
        aim={take}
      />
      <aside aria-label="Encounter Controls">
        <div className="top">
          <button onClick={() => open('Battle Log')} aria-label="Battle Log">
            Round {view.state.time.round}
          </button>
          <i title={link.saved ? 'Saved Locally' : 'Saving Encounter'} className="saved" />
          <button aria-label="Menu" onClick={() => open('Field Journal')}>
            ☰
          </button>
        </div>
        <div className="page" key={s.picks.length + '-' + (busy ? 'playing' : 'ready')}>
          {busy ? (
            <div className="waiting">
              <Figure look={cast[actor]} />
              {current}
              <button onClick={() => queue([])}>Skip Animation</button>
            </div>
          ) : deployment ? (
            <>
              <h3>{s.tiers.enemy0}</h3>
              <button className="scout" onClick={() => open('Combatants')} aria-label="Scout Enemies">
                {enemies.map((u) => (
                  <Figure look={cast[u.id]} key={u.id} />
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
              <button onClick={() => open('Field Journal')}>Menu</button>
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
                  ? c.offer?.name + ' · ' + c.offer?.labels.join(' · ')
                  : c.stage === 'won'
                    ? 'All Enemies Defeated.'
                    : 'The run has ended.'}
              </p>
              <button onClick={() => inspect('player')}>View Build</button>
              <button onClick={() => open('Battle Log')}>View Battle Log</button>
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
                    {k.displayName ?? k.name}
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
              <div className="title">{next.title}</div>
              {reaction && frame && (
                <>
                  <p>
                    {cast[frame.event.source]?.name ?? 'Effect'} · {eventName(c)} →{' '}
                    {frame.event.targets.map((id) => cast[id].name).join(', ')}
                  </p>
                  <p>
                    {frame.event.initial !== undefined ? 'Initial Degrees ' + frame.event.initial : ''}{' '}
                    {frame.event.resolved
                      ? 'Resolved. Defend cannot change this result.'
                      : 'Pass to allow resolution.'}
                  </p>
                </>
              )}
              {c.critical && (
                <p>
                  {c.critical.use.name} · Roll {c.critical.roll.used} · {c.critical.roll.degrees} Degrees
                </p>
              )}
              {c.stage === 'defeat' && c.offer && (
                <>
                  <p>
                    Accept the Flaw to survive.{' '}
                    {link
                      ? 'Lose ' + link.earnings + '¤ in earnings and return to town.'
                      : 'The encounter ends.'}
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
          {modal === 'Field Journal' ? (
            <div className="menu">
              <button onClick={() => open('Combatants')}>Combatants</button>
              <button onClick={() => open('Turn Order')}>Turn Order</button>
              <button onClick={() => open('Battle Log')}>Battle Log</button>
              <button onClick={() => open('Field Guide')}>Field Guide</button>
              {update && (
                <button disabled={!link.saved || busy} onClick={update}>
                  Save &amp; Update
                </button>
              )}
              <button onClick={() => toggle(!audio)}>{audio ? 'Mute Sound' : 'Enable Sound'}</button>
              {s.belfry?.mist && <p>Mist · Magnitude 5 [Blind] · Zone {roman[s.belfry.mist]}</p>}
              {link.tools}
            </div>
          ) : modal === 'Field Guide' ? (
            <Reference />
          ) : modal === 'Combatants' ? (
            list(field, 'inspect')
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
                c.order.map((o) => member(c, o.id)),
                'inspect'
              )}
            </>
          ) : modal === 'Battle Log' ? (
            <div role="log" className="encounter-log">
              {s.log
                .slice()
                .reverse()
                .map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
            </div>
          ) : typeof modal === 'number' ? (
            list(
              alive.filter((u) => u.zone === modal),
              next.title === 'Your Turn' ? 'target' : 'inspect'
            )
          ) : null}
        </Modal>
      )}
      {detail && (
        <Modal title={cast[detail].name} close={() => inspect('')}>
          <RecordSheet run={s} id={detail} />
        </Modal>
      )}
    </main>
  )
}

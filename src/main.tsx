import { useState, useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-10/latin-400.css'
import '@fontsource/nunito-sans/latin-700.css'
import './style.css'
import { mount, type Frame } from './scene.ts'
import { sprite, type symbols } from './art.ts'
import {
  start,
  step,
  controller,
  legal,
  ai,
  threshold,
  retention,
  zones,
  zoneCmd,
  type State,
  type Command,
  type Side,
} from './engine.ts'
import { skills, names, flaws } from './skills.ts'
import { tags } from './catalog.ts'
import { loadRun, saveRun, serialize, readSave } from './storage.ts'
import { unlock, chime } from './sound.ts'

type Icon = keyof typeof symbols
const icons = new Map<Icon, string>()
function Pixel({ id, size = 26 }: { id: Icon; size?: number }) {
  if (!icons.has(id)) icons.set(id, sprite(id).toDataURL())
  return <img src={icons.get(id)} width={size} aria-hidden="true" alt="" draggable={false} />
}
const paths = {
  sound: 'M3 9H6L11 5V19L6 15H3Z M15 9Q18 12 15 15 M18 6Q24 12 18 18',
  mute: 'M3 9H6L11 5V19L6 15H3Z M16 10L21 15 M21 10L16 15',
  book: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  restart: 'M4 11A8 8 0 1 1 6 17 M4 4V11H11',
  close: 'M5 5L19 19M5 19L19 5',
  expand: 'M4 10V4H10 M14 4H20V10 M20 14V20H14 M10 20H4V14',
  left: 'M15 5L8 12L15 19',
  right: 'M9 5L16 12L9 19',
  down: 'M5 9L12 16L19 9',
}
function Glyph({ id }: { id: keyof typeof paths }) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[id]} />
    </svg>
  )
}
const romans = ['', 'I', 'II', 'III', 'IV', 'V']
function Hud({ s, i }: { s: State; i: Side }) {
  const a = s.actors[i],
    max = threshold(a)
  return (
    <div
      className={'hud side' + i}
      title={`Health ${a.health} · Stamina ${a.stamina} · Damage Value ${a.damage}/${max}`}
    >
      <div className="portrait">
        <Pixel id={i ? 'frog' : 'rowan'} size={58} />
      </div>
      <div className="stats">
        <div className="name">
          {names[i]} {a.mode !== 0 && <span title="Next Skill Roll">{a.mode > 0 ? 'ADV' : 'DIS'}</span>}
        </div>
        <div className="life" title={`Damage Value ${a.damage} / Defeat Threshold ${max}`}>
          <Pixel id="heart" size={16} />
          <div
            className="meter"
            role="meter"
            aria-label="Damage remaining until Defeat"
            aria-valuenow={max - a.damage}
            aria-valuemin={0}
            aria-valuemax={max}
          >
            <div style={{ width: 100 - (a.damage / max) * 100 + '%' }} />
          </div>
          <b>
            {max - a.damage}
            <small>/{max}</small>
          </b>
        </div>
        <div className="ap" title={`Retain up to ${retention(a)} AP at end of turn`}>
          <span>AP</span>
          <div>
            {Array.from({ length: Math.max(retention(a), a.ap) }, (_, k) => (
              <i key={k} className={k < a.ap ? 'lit' : ''} />
            ))}
          </div>
          <b>{a.ap}</b>
        </div>
      </div>
    </div>
  )
}
function Stage({ s, zone, select }: { s: State; zone: number; select: (n: number) => void }) {
  const root = useRef<HTMLDivElement>(null)
  const view = useRef<Frame>({ state: s, preview: zone })
  view.current = { state: s, preview: zone }
  useEffect(() => mount(root.current!, view), [])
  const hero = s.actors[0].zone || zone,
    foe = s.actors[1].zone
  const deploy = s.phase === 'deploy' && s.turn === 0
  const label =
    s.phase === 'deploy'
      ? 'Deployment'
      : s.phase === 'won'
        ? 'Victory'
        : ['defeat', 'dead', 'survived'].includes(s.phase)
          ? 'Defeat'
          : controller(s)
            ? 'Enemy turn'
            : s.phase === 'react' || s.phase === 'late'
              ? 'Reaction'
              : s.phase === 'critical'
                ? 'Critical!'
                : 'Your turn'
  return (
    <section className="stage" aria-label="Bellwater Causeway battlefield">
      <div className="scene" ref={root} aria-hidden="true" />
      <div className="hudrow">
        <Hud i={0} s={s} />
        <div className="round">
          <small>Round {String(s.round).padStart(2, '0')}</small>
          <span>{label}</span>
        </div>
        <Hud i={1} s={s} />
      </div>
      <div className="zonebar">
        {zones.map((n) => {
          const allowed = deploy && n !== foe
          const status = [hero === n ? 'Rowan' : '', foe === n ? 'Lantern Frog' : '']
            .filter(Boolean)
            .join(' + ')
          return (
            <button
              key={n}
              disabled={!allowed}
              onClick={() => select(n)}
              aria-label={`Zone ${n} ${status}`}
              aria-pressed={n === hero}
              className={`zone ${hero === n ? 'player' : ''} ${foe === n ? 'foe' : ''}`}
            >
              <span>{romans[n]}</span>
            </button>
          )
        })}
      </div>
      {deploy && <div className="cursor" style={{ left: (hero - 0.5) * 20 + '%' }} />}
    </section>
  )
}
function Log({ s, full = false, expand }: { s: State; full?: boolean; expand?: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }, [s])
  return (
    <div className={'log ' + (full ? 'full' : 'panel')}>
      {!full && (
        <div className="title">
          <Pixel id="scroll" size={24} />
          Battle log
          <button onClick={expand} aria-label="Expand battle log">
            <Glyph id="expand" />
          </button>
        </div>
      )}
      <div ref={box} className="entries" role="log" tabIndex={0}>
        {s.events.map((e, j) => (
          <div className={'event-' + e.kind} key={j}>
            {e.side !== null && <strong className={'who' + e.side}>{e.side ? 'Frog' : 'Rowan'}</strong>}
            {e.text}
          </div>
        ))}
      </div>
    </div>
  )
}
function Build({ s }: { s: State }) {
  const a = s.actors[0]
  return (
    <div className="build">
      <h3>
        Rowan · Health {a.health} · Stamina {a.stamina}
      </h3>
      {Object.values(skills).map((k) => (
        <div key={k.name}>
          <b>
            {k.name} {k.total}
          </b>{' '}
          · {k.bp} BP <div className="tagline">{k.list.map((t) => '[' + t + ']').join(' ')}</div>
        </div>
      ))}
      {s.flaw !== undefined && <p>{flawText(s.flaw)}</p>}
      <p>Marked for Improvement · {a.marks.join(', ') || 'None'}</p>
    </div>
  )
}
function Rules({ s }: { s: State }) {
  return (
    <>
      <p>
        Defeat the Lantern Frog on the flooded bridge. Both combatants use the same three Skills. Deploy,
        then spend Action Points (AP) on your turn. Hold some back to Defend.
      </p>
      <details open>
        <summary>Combat Zones & turns</summary>
        <p>
          Each step costs 1 AP. Strike in the same zone. Fire Bolt reaches distances 0, 1 or 2. Target
          the frog by default, or select yourself. Initiative uses Stamina. Deployment and an empty
          Surprise Round precede Round 3.
        </p>
        <p>
          Roll Stamina each turn. Gain 2 AP on failure, or 2 plus Final Degrees of Success divided by 25
          (rounded up) on success. Critical Success starts at 3 instead. Critical Failure gives next-roll
          Disadvantage. Only the end-of-turn balance is capped, at Stamina ÷ 10 rounded up.
        </p>
      </details>
      <details>
        <summary>Rolls, Damage & Reactions</summary>
        <p>
          Roll D100 at or below the Skill Total. Advantage uses the lower of the roll and its digit
          reversal. Disadvantage uses the higher. Doubles, including 100, are Critical. Unless specified,
          Critical Failure costs 1 extra AP if available, otherwise Disadvantage on your next roll.
        </p>
        <p>
          Degrees = Skill Total minus roll. Defend costs 1 AP and subtracts successful opposition before
          an Attack resolves. You can pass. Late Defend spends AP and cannot change the result. No
          Reaction can be used twice on one event.
        </p>
        <p>
          Negative Final Degrees fail. Zero succeeds for zero Damage unless the roll was a Critical
          Failure. The hearts show how much Damage remains until Defeat. Defeat Threshold = Health × 3.
          Choose Death or a lasting Flaw to end this sandbox duel.
        </p>
      </details>
      <details>
        <summary>Skills & Tags</summary>
        <p>
          Lantern Frog · Health {s.actors[1].health} · Stamina {s.actors[1].stamina}. Both duelists share
          the Action and Reaction Skills below.
        </p>
        <Build s={s} />
        {Object.entries(tags).map(([t, r]) => (
          <p key={t}>
            <b>[{t}]</b> {r.text}
          </p>
        ))}
      </details>
      <details>
        <summary>Keyboard</summary>
        <p>
          Use 1–5 to select a zone and Enter to deploy. A and D move, S strikes, F casts Fire Bolt, E
          ends the turn. R defends, P passes. Tab and Enter also work on every button. Escape closes
          dialogs.
        </p>
      </details>
      <p className="credit">
        MUTTS SRD 33 by Chad Bearsmith ·{' '}
        <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a> · Adapted for
        this duel.
      </p>
    </>
  )
}
function flawText(n: number) {
  const f = flaws[n]
  return `${f.name} [Flaw] · [${f.bane}] · Static Magnitude ${f.magnitude} · ${f.points} Flaw Points. ${f.description} No bonus BP.`
}
type DialogName = 'book' | 'restart' | 'log' | 'death'
function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current!.showModal()
  }, [])
  return (
    <dialog ref={dialog} aria-label={title} onCancel={close}>
      <header>
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <Glyph id="close" />
        </button>
      </header>
      {children}
    </dialog>
  )
}
function Controls({
  s,
  zone,
  send,
  open,
  select,
}: {
  s: State
  zone: number
  send: (cmd: Command) => void
  open: (d: DialogName) => void
  select: (z: number) => void
}) {
  const [self, target] = useState(false)
  const a = s.actors[0],
    b = s.actors[1],
    opts = legal(s),
    deploy = s.phase === 'deploy'
  const allowed = (cmd: Command) => opts.includes(cmd)
  const cpu = controller(s) === 1
  const attack = self ? 'selfStrike' : 'strike',
    fire = self ? 'selfFire' : 'fire'
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog') || cpu)
        return
      if (deploy && /^[1-5]$/.test(e.key) && +e.key !== b.zone) {
        select(+e.key)
        return
      }
      if (e.key === 'Enter' && (e.target as HTMLElement).closest('button,summary,a')) return
      const cmd: Command | undefined = (
        {
          a: 'left',
          d: 'right',
          s: attack,
          f: fire,
          r: 'defend',
          p: 'pass',
          e: 'end',
          enter: deploy ? 'zone' + zone : undefined,
        } as Record<string, Command>
      )[e.key.toLowerCase()]
      if (cmd && allowed(cmd)) {
        e.preventDefault()
        send(cmd)
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })
  const title = (label: string, sub: string) => (
    <div className="title">
      <i className="diamond" />
      <span>{label}</span>
      <small>{sub}</small>
    </div>
  )
  if (cpu)
    return (
      <>
        {title('Lantern Frog', 'Enemy turn')}
        <div className="waiting">
          <Pixel id="frog" size={54} />
          {s.events.at(-1)?.text}
        </div>
      </>
    )
  if (deploy)
    return (
      <>
        {title('Choose your zone', 'Deployment')}
        <p>
          {b.zone
            ? 'Pick a starting position on the bridge.'
            : 'You deploy first. The frog will choose its zone next.'}{' '}
          Moving later costs 1 AP per zone.
        </p>
        <div className="deploy">
          <div className="stepper">
            <button
              aria-label="Previous zone"
              disabled={!zones.some((z) => z < zone && z !== b.zone)}
              onClick={() => select(zones.filter((z) => z < zone && z !== b.zone).at(-1)!)}
            >
              <Glyph id="left" />
            </button>
            Zone {romans[zone]}
            <button
              aria-label="Next zone"
              disabled={!zones.some((z) => z > zone && z !== b.zone)}
              onClick={() => select(zones.find((z) => z > zone && z !== b.zone)!)}
            >
              <Glyph id="right" />
            </button>
          </div>
          <button className="gold" onClick={() => send(zoneCmd(zone as (typeof zones)[number]))}>
            <Pixel id="flag" />
            Deploy
            <Glyph id="right" />
          </button>
        </div>
      </>
    )
  if (s.phase === 'critical')
    return (
      <>
        {title('Critical Success!', 'Choose one')}
        <p>
          {skills[(s.pending!.defense ?? s.pending!.attack).skill].name} ·{' '}
          {(s.pending!.defense ?? s.pending!.attack).degrees} degrees · {a.ap} AP before cost
        </p>
        <div className="choices">
          {(
            [
              ['double', 'Double degrees'],
              ['free', 'Spend no AP'],
              ['flair', 'Next roll Advantage'],
              ['narrative', 'Ignore narrative harm'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} onClick={() => send(id)}>
              {label}
            </button>
          ))}
        </div>
      </>
    )
  if (s.phase === 'react' || s.phase === 'late') {
    const r = s.pending!.attack,
      late = s.phase === 'late'
    return (
      <>
        {title(late ? 'After resolution' : 'React to ' + skills[r.skill].name, a.ap + ' AP')}
        <p>
          {late
            ? 'The attack has resolved. A late Defend costs 1 AP and has no effect.'
            : `${r.degrees < 0 ? 'Miss' : 'Incoming'} · ${r.degrees} degrees${r.critical ? ' (Critical)' : ''}. ${r.degrees <= 0 ? 'No Damage expected. Pass to keep AP.' : 'Defend to oppose or pass to keep AP.'}`}
        </p>
        <div className="pair">
          <button className={late ? '' : 'gold'} onClick={() => send('defend')}>
            <Pixel id="shield" />
            {late ? 'Late Defend' : 'Defend'} · 1 AP
          </button>
          <button className={late ? 'gold' : ''} onClick={() => send('pass')}>
            {late ? 'Continue' : 'Pass'}
          </button>
        </div>
      </>
    )
  }
  if (s.phase === 'defeat')
    return (
      <>
        {title('Death or Consequence', 'Defeated')}
        <p>{flawText(s.offer!)}</p>
        <div className="pair">
          <button onClick={() => open('death')}>Death</button>
          <button className="gold" onClick={() => send('accept')}>
            Accept Flaw
          </button>
        </div>
      </>
    )
  if (['survived', 'won', 'dead'].includes(s.phase))
    return (
      <>
        {title(
          s.phase === 'won' ? 'Victory!' : s.phase === 'dead' ? 'Run ended' : 'Rowan survived',
          'Duel complete'
        )}
        {s.phase === 'survived' ? (
          <Build s={s} />
        ) : (
          <p>
            {s.phase === 'won'
              ? 'The causeway falls quiet. Rowan has defeated the Lantern Frog.'
              : 'The marsh bells toll for Rowan.'}
          </p>
        )}
        <button className="gold" onClick={() => open('restart')}>
          New duel
        </button>
      </>
    )
  function card(cmd: Command, icon: Icon, label: string, meta: string) {
    return (
      <button className="action" disabled={!allowed(cmd)} onClick={() => send(cmd)}>
        <Pixel id={icon} size={32} />
        {label}
        <small>{meta}</small>
      </button>
    )
  }
  return (
    <>
      <div className="title">
        <i className="diamond" />
        Actions
        <button className="target" onClick={() => target(!self)}>
          Target · {self ? 'Self' : 'Lantern Frog'} <Glyph id="down" />
        </button>
      </div>
      <div className="actions">
        {card(
          attack,
          'sword',
          'Strike',
          !a.ap ? 'No AP' : !allowed(attack) ? 'Same zone' : `${skills.strike.total} · 1 AP`
        )}
        {card(
          fire,
          'fire',
          'Fire Bolt',
          !a.ap ? 'No AP' : !allowed(fire) ? 'Too far' : `${skills.fire.total} · 1 AP`
        )}
        <div className="move">
          <div>
            <button aria-label="Move left" disabled={!allowed('left')} onClick={() => send('left')}>
              <Glyph id="left" />
            </button>
            <Pixel id="boot" size={28} />
            <button aria-label="Move right" disabled={!allowed('right')} onClick={() => send('right')}>
              <Glyph id="right" />
            </button>
          </div>
          Move<small>1 AP</small>
        </div>
        {card('end', 'flag', 'End turn', 'Keep ' + Math.min(retention(a), a.ap) + ' AP')}
      </div>
    </>
  )
}
function App({ initial, blocked }: { initial: State; blocked: boolean }) {
  const [s, set] = useState(initial),
    [zone, select] = useState(2),
    [modal, open] = useState<DialogName | null>(null)
  const [seed, input] = useState(String(initial.seed)),
    [audio, toggle] = useState(true)
  const [warning, warn] = useState(blocked ? 'Unable to load save. Playing without autosave.' : '')
  const [message, msg] = useState(''),
    [update, ready] = useState<ServiceWorker | null>(null)
  const cpu = controller(s) === 1
  function send(cmd: Command) {
    const next = step(s, cmd)
    const events = next.events.slice(s.events.length)
    if (audio)
      chime(
        next.phase === 'won'
          ? [392, 493, 587, 784]
          : next.phase === 'defeat'
            ? [293, 220, 146]
            : events.some((e) => e.kind === 'hit')
              ? [160, 90]
              : cmd === 'defend'
                ? [659, 988]
                : cmd === 'fire'
                  ? [293, 587]
                  : cmd === 'end'
                    ? [330, 247]
                    : [440, 554]
      )
    set(next)
  }
  useEffect(() => {
    if (!blocked)
      saveRun(s).catch(() => warn('Autosave unavailable. Export your duel from the restart menu.'))
    if (!cpu || modal) return
    const timer = setTimeout(
      () => send(ai(s)),
      s.phase === 'deploy' ? 260 : s.phase === 'late' ? 350 : 850
    )
    return () => clearTimeout(timer)
  }, [s, modal])
  useEffect(() => {
    if (location.protocol === 'file:' || !import.meta.env.PROD || !('serviceWorker' in navigator)) return
    navigator.serviceWorker
      .register(import.meta.env.BASE_URL + 'sw.js')
      .then((reg) => {
        if (reg.waiting) ready(reg.waiting)
        reg.onupdatefound = () => {
          const w = reg.installing!
          w.onstatechange = () => {
            if (w.state === 'installed' && navigator.serviceWorker.controller) ready(w)
          }
        }
      })
      .catch(() => warn('Offline caching unavailable in this browser.'))
  }, [])
  function reset(next: State) {
    set(next)
    input(String(next.seed))
    select(2)
    open(null)
    msg('')
  }
  const locked = s.phase === 'defeat'
  const valid = /^\d+$/.test(seed) && Number(seed) <= 4294967295
  return (
    <main
      onPointerDown={() => {
        if (audio) unlock()
      }}
      onKeyDown={() => {
        if (audio) unlock()
      }}
    >
      <nav>
        <div className="brand">
          <Pixel id="mark" size={40} />
          <h1>
            MUTTS <em>CRAWL</em>
          </h1>
        </div>
        <div className="location">
          <Pixel id="pin" size={21} />
          Bellwater Causeway
        </div>
        <div className="tools">
          <button
            title={audio ? 'Mute sound' : 'Enable sound'}
            aria-label={audio ? 'Mute sound' : 'Enable sound'}
            onClick={() => {
              if (!audio) {
                unlock()
                chime([440, 660])
              }
              toggle(!audio)
            }}
          >
            <Glyph id={audio ? 'sound' : 'mute'} />
          </button>
          <button title="Field guide" aria-label="Field guide" onClick={() => open('book')}>
            <Glyph id="book" />
          </button>
          <button
            title="Restart and saves"
            aria-label="Restart and saves"
            onClick={() => open('restart')}
          >
            <Glyph id="restart" />
          </button>
        </div>
      </nav>
      <Stage s={s} zone={zone} select={select} />
      <div className="deck">
        <section className="controls panel" aria-label="Combat controls" aria-live="polite">
          <Controls key={s.phase + s.turn} s={s} zone={zone} select={select} send={send} open={open} />
        </section>
        <Log s={s} expand={() => open('log')} />
      </div>
      <footer>
        <span>
          <i className="diamond" /> Combat sandbox
        </span>
        <button onClick={() => open('restart')}>Seed {s.seed}</button>
      </footer>
      {warning && <p role="alert">{warning}</p>}
      {update && !cpu && !blocked && (
        <button
          onClick={async () => {
            try {
              await saveRun(s)
              navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {
                once: true,
              })
              update.postMessage('activate')
            } catch {
              warn('Save failed. Update postponed.')
            }
          }}
        >
          Save & update
        </button>
      )}
      {modal && (
        <Modal
          title={
            { book: 'Field guide', log: 'Battle log', restart: 'Duel setup', death: 'End this run?' }[
              modal
            ]
          }
          close={() => {
            open(null)
            msg('')
          }}
        >
          {modal === 'book' ? (
            <Rules s={s} />
          ) : modal === 'log' ? (
            <Log full s={s} />
          ) : modal === 'death' ? (
            <>
              <p>Rowan will die and the run will end. This choice is final.</p>
              <div className="pair">
                <button onClick={() => open(null)}>Go back</button>
                <button
                  className="gold"
                  onClick={() => {
                    send('death')
                    open(null)
                  }}
                >
                  Confirm death
                </button>
              </div>
            </>
          ) : (
            <>
              {locked ? (
                <p>Resolve Death or Consequence before changing duels.</p>
              ) : (
                <>
                  <p>
                    Starting a duel replaces the current sandbox save. Use the same seed to replay the
                    opening.
                  </p>
                  <label>
                    Seed{' '}
                    <input
                      type="text"
                      inputMode="numeric"
                      value={seed}
                      onChange={(e) => input(e.target.value)}
                    />
                  </label>
                  <div className="pair">
                    <button onClick={() => input(String(crypto.getRandomValues(new Uint32Array(1))[0]))}>
                      Random seed
                    </button>
                    <button
                      className="gold"
                      disabled={!valid}
                      onClick={() => reset(start(Number(seed)))}
                    >
                      Start duel
                    </button>
                  </div>
                  {!valid && <p>Use a whole number from 0 to 4294967295.</p>}
                </>
              )}
              <h3>Local save</h3>
              <p>Progress saves on this device. Importing a duel replaces the current one.</p>
              <div className="pair">
                <button
                  onClick={() => {
                    const a = document.createElement('a')
                    a.href = URL.createObjectURL(new Blob([serialize(s)], { type: 'application/json' }))
                    a.download = 'bellwater-' + s.seed + '.json'
                    a.click()
                    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
                  }}
                >
                  Export duel
                </button>
                {!locked && (
                  <label className="file">
                    Import duel
                    <input
                      type="file"
                      accept=".json"
                      onChange={async (e) => {
                        const f = e.target.files?.[0]
                        if (!f) return
                        try {
                          if (f.size > 250000) throw Error()
                          const next = readSave(await f.text())
                          if (confirm('Replace the current duel?')) reset(next)
                        } catch {
                          msg('Invalid or incompatible duel. Current save unchanged.')
                        }
                      }}
                    />
                  </label>
                )}
              </div>
              {message && <p role="alert">{message}</p>}
              <Build s={s} />
            </>
          )}
        </Modal>
      )}
    </main>
  )
}
const root = createRoot(document.getElementById('root')!)
loadRun()
  .then((saved) => root.render(<App initial={saved ?? start(7)} blocked={false} />))
  .catch(() => root.render(<App initial={start(7)} blocked />))

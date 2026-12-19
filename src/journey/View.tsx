import { Explore } from '../exploration/Explore.tsx'
import { townName } from '../world/region.ts'

import { useBestiary } from './useBestiary.ts'
import { Downtime } from '../dungeon/Downtime.tsx'
import { Encounters, type Props } from '../encounters/Encounters.tsx'
import {
  CommandSlot,
  Rest,
  Training,
  Improve,
  Fusion,
  Market,
  Flaws,
  Prize,
  Evolve,
} from './Services.tsx'
import './journey.css'

const panels = {
  Rest,
  Training,
  Downtime,
  Market: Market,
  Fusion: Fusion,
  Flaws: Flaws,
  Rewards: Prize,
  Evolution: Evolve,
  Improvement: Improve,
}
type Panel = keyof typeof panels | 'New Journey' | 'Journey Menu' | 'Party' | 'Bestiary'
function pendingPanel(j?: Journey): Panel | undefined {
  if (j?.camp) return 'Downtime'
  if (j?.training) return 'Training'
  if (j?.evolution) return 'Evolution'
  if (j?.offer) return 'Rewards'
  if (j?.party.pending || j?.party.phase === 'improve') return 'Improvement'
}

import { useEffect, useLayoutEffect, useState, useRef } from 'react'
import { music, scene, transition, unlock, pauseAudio, pulse, silence } from '../sound.ts'
import { advance, payout, encode, type Journey, type Act } from './journey.ts'
import { Frame, Person, Label, Stage, Header, Rail, Portrait } from './Art.tsx'
import { Draft, Saves } from './Creation.tsx'
import { PartyView } from './Party.tsx'
import { download, newKey, storeJourney } from './saves.ts'
import logo from '../../docs/visual/approved/interface-04c-v5/Title.png'
import './play.css'

function Bestiary({ creatures, drawings, error }: ReturnType<typeof useBestiary>) {
  const [page, go] = useState(0)
  const count = Math.ceil(creatures.length / 4)
  if (!creatures.length)
    return error ? <p role="alert">Bestiary storage is unavailable.</p> : <p>No Enemies Encountered</p>
  return (
    <div className="book">
      {creatures.slice(page * 4, page * 4 + 4).map((name) => (
        <div key={name} className="species">
          <Portrait id={drawings[name]} enemy />
          <Label max={78}>{name}</Label>
        </div>
      ))}
      {count > 1 && (
        <footer>
          <button aria-label="Previous Page" onClick={() => go((page + count - 1) % count)}>
            ◀
          </button>
          <Label>{page + 1 + ' / ' + count}</Label>
          <button aria-label="Next Page" onClick={() => go((page + 1) % count)}>
            ▶
          </button>
        </footer>
      )}
      {error && <p role="alert">Could not save the Bestiary.</p>}
    </div>
  )
}
type Menu = Panel | 'Settings' | 'Manage Saves' | 'Continue'
export function JourneyView(props: Omit<Props, 'link'>) {
  const [commands, slot] = useState<HTMLDivElement | null>(null)
  const [j, set] = useState<Journey>(),
    live = useRef<Journey>(undefined),
    key = useRef('')
  const [saved, record] = useState<Journey>(),
    [failed, fail] = useState(false)
  const [page, open] = useState<Menu>()
  const [notice, notify] = useState('')
  const [score, enable] = useState(() => {
    try {
      return localStorage.getItem('music') !== 'off'
    } catch {
      return true
    }
  })
  const bestiary = useBestiary(j?.battle)
  const pending = pendingPanel(j)
  const popup =
    page === 'Settings' ||
    page === 'Bestiary' ||
    page === 'Journey Menu' ||
    page === 'Continue' ||
    page === 'Manage Saves'
  const close = () => open(j && (page === 'Settings' || page === 'Bestiary') ? 'Journey Menu' : pending)
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => notify(''), 3300)
    return () => clearTimeout(timer)
  }, [notice])
  useLayoutEffect(() => {
    function wake() {
      if (!document.hidden && (props.audio || score)) {
        unlock()
        if (score) void music(scene(live.current))
      }
    }
    function visibility() {
      if (document.hidden) pauseAudio()
      else wake()
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.repeat || e.defaultPrevented || document.querySelector('dialog[open]'))
        return
      if (page) close()
      else if (j && !j.battle && j.place === 'town') open('Journey Menu')
    }
    function sound(e: MouseEvent) {
      const t = (e.target as Element)?.closest?.('button')
      if (
        !props.audio ||
        !t ||
        t.disabled ||
        (t.closest('.explore-panel') &&
          ['North', 'West', 'South', 'East', 'Stop'].includes(t.ariaLabel ?? ''))
      )
        return
      const text = t.ariaLabel ?? t.textContent ?? ''
      pulse(
        /Back|Close|Cancel|Return/.test(text)
          ? 'Back'
          : /Next|Previous|Character|Target|Zone/.test(text)
            ? 'Selection'
            : /Rest|Recover/.test(text)
              ? 'Recovery'
              : 'Confirm'
      )
    }
    window.addEventListener('pointerdown', wake, true)
    window.addEventListener('keydown', wake, true)
    window.addEventListener('keydown', escape)
    window.addEventListener('click', sound, true)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('pointerdown', wake, true)
      window.removeEventListener('keydown', wake, true)
      window.removeEventListener('keydown', escape)
      window.removeEventListener('click', sound, true)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [page, j?.place, !!j?.battle, pending, props.audio, score])
  useLayoutEffect(() => {
    if (live.current) unlock()
    return pauseAudio
  }, [])
  function change(next: Journey, resuming = false) {
    const before = live.current
    if (score) void music(scene(next), resuming ? undefined : transition(before, next))
    live.current = next
    set(next)
    if (resuming) {
      record(next)
      return
    }
    void storeJourney(key.current, next)
      .then(() => {
        if (live.current === next) {
          record(next)
          fail(false)
        }
      })
      .catch(() => {
        if (live.current === next) fail(true)
      })
  }
  function start(next: Journey, id?: string) {
    key.current = id ?? newKey()
    fail(false)
    notify('')
    change(next, !!id)
    open(pendingPanel(next))
  }
  function quit() {
    if (failed && !confirm('Return to title without saving your latest changes?')) return
    live.current = undefined
    silence()
    set(undefined)
    record(undefined)
    fail(false)
    open(undefined)
    notify('')
  }
  function send(a: Act) {
    try {
      const before = live.current!,
        next = advance(before, a)
      change(next)
      if (
        next.message !== before.message &&
        !pendingPanel(next) &&
        !next.battle &&
        !['stride', 'walk', 'wait', 'explore'].includes(a.type)
      )
        notify(next.message.replaceAll('¤', ' Wealth'))
      const stay = ['buy', 'resell', 'transfer', 'flaw'].includes(a.type)
      open(pendingPanel(next) ?? (stay ? page : undefined))
    } catch (e) {
      notify((e as Error).message)
    }
  }
  const btn = (name: Menu, label: string = name, gold = false) => (
    <button className={gold ? 'gold' : ''} onClick={() => open(name)}>
      <Label big>{label}</Label>
    </button>
  )
  const back = (
    <button onClick={close}>
      <Label>Back</Label>
    </button>
  )
  const safe = saved === j
  const tools = (
    <>
      <p role="status">{failed ? 'Unable to Save' : safe ? 'Saved Locally' : 'Saving…'}</p>
      {failed && j && <button onClick={() => download(encode(j))}>Export Journey</button>}
      {btn('Bestiary')}
      {btn('Settings')}
      <button disabled={!safe && !failed} onClick={quit}>
        <Label>Return to Title</Label>
      </button>
    </>
  )
  const settings = (
    <>
      <button
        onClick={() => {
          enable(!score)
          try {
            localStorage.setItem('music', score ? 'off' : 'on')
          } catch {
            /* session only */
          }
          if (score) silence()
          else {
            unlock()
            void music(scene(j))
          }
        }}
      >
        Music · {score ? 'On' : 'Off'}
      </button>
      <button onClick={() => props.toggle(!props.audio)}>
        Sound Effects · {props.audio ? 'On' : 'Off'}
      </button>
      {document.fullscreenEnabled && (
        <button
          onClick={() =>
            void (
              document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen()
            ).catch(() => notify('Fullscreen unavailable.'))
          }
        >
          Toggle Fullscreen
        </button>
      )}
      {props.update && (
        <button disabled={!safe} onClick={props.update}>
          Install Update
        </button>
      )}
    </>
  )
  const menu = popup && page && (
    <Rail heading={page}>
      {page === 'Settings' ? (
        settings
      ) : page === 'Bestiary' ? (
        <Bestiary {...bestiary} />
      ) : page === 'Journey Menu' ? (
        tools
      ) : (
        <Saves manage={page === 'Manage Saves'} resume={start} />
      )}
      {back}
    </Rail>
  )
  const active = (popup ? pending : page) ?? pending
  const Content = active && active in panels ? panels[active as keyof typeof panels] : undefined
  function game(j: Journey) {
    if (j.battle)
      return (
        <Encounters
          {...props}
          link={{
            run: j.battle,
            earnings: j.earnings,
            pay: payout(j),
            saved: safe,
            tools,
            change: (battle) =>
              change({
                ...j,
                battle,
                history: [...j.history, { type: 'pick', index: battle.picks.at(-1)! }],
              }),
            finish: () => send({ type: 'finish' }),
          }}
        />
      )
    if (page === 'Party') return <PartyView j={j} close={close} />
    if (j.place === 'dead')
      return (
        <main>
          <Stage j={j} />
          <Rail heading="Journey Ended">
            <p>{j.message}</p>
            <button onClick={() => open('Party')}>Final Build</button>
            <button disabled={!safe && !failed} onClick={quit}>
              Return to Title
            </button>
          </Rail>
        </main>
      )
    if (j.place !== 'town' && Content && active && active !== 'Downtime')
      return (
        <main>
          <Stage j={j} />
          <Rail heading={active}>
            <Header j={j} />
            <div className="commands" ref={slot} />
            {btn('Journey Menu', 'Menu')}
          </Rail>
        </main>
      )
    if (j.place !== 'town')
      return (
        <main className="journey vault">
          <Explore
            key={j.dungeon?.maps[j.dungeon.level].seed ?? 'world'}
            j={j}
            send={send}
            open={open}
            paused={!!pending || !!page}
          />
          {Content && active && (
            <section className="service-overlay">
              <Rail heading={active}>
                <Header j={j} />
                <div className="commands" ref={slot} />
                <button onClick={() => open('Journey Menu')}>Menu</button>
                {!pending && back}
              </Rail>
            </section>
          )}
        </main>
      )
    return (
      <main className="village">
        <Stage j={j} page={active} />
        <Rail heading={active ?? townName(j.seed, j.world.town)}>
          <Header j={j} />
          {Content && <div className="commands" ref={slot} />}
          {Content ? (
            <>
              {btn('Journey Menu', 'Menu')}
              {!pending && back}
            </>
          ) : (
            <>
              {btn('Rest', 'Rest', true)}
              {btn('Market')}
              {btn('Fusion')}
              {btn('Flaws')}
              <div className="pair">
                {btn('Party')}
                {btn('Journey Menu', 'Menu')}
              </div>
              <button
                disabled={j.party.field[0].defeated}
                onClick={() => send({ type: 'explore', native: true })}
              >
                <Label big>Leave Town</Label>
              </button>
            </>
          )}
        </Rail>
      </main>
    )
  }
  return (
    <Frame j={j}>
      <div style={{ display: 'contents' }} inert={!!menu}>
        {!j ? (
          page === 'New Journey' ? (
            <Draft start={start} cancel={close} />
          ) : (
            <main className="crossing">
              <Person id="Rowan" x={292} y={399} />
              {!menu && (
                <>
                  <img src={logo} alt="MUTTS Crawl" />
                  <nav>
                    {btn('New Journey')}
                    {btn('Continue')}
                    {btn('Manage Saves')}
                    {btn('Settings')}
                  </nav>
                </>
              )}
            </main>
          )
        ) : (
          game(j)
        )}
        {j && Content && (
          <section className="desk leather" key={active + '-' + j.history.length}>
            <h2>
              <Label big>{active!}</Label>
            </h2>
            <div className="scroll">
              <CommandSlot.Provider value={commands}>
                <Content j={j} send={send} />
              </CommandSlot.Provider>
            </div>
          </section>
        )}
      </div>
      {menu && (
        <div
          className="overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) close()
          }}
        >
          {menu}
        </div>
      )}
      {notice && !popup && (
        <button className="notice" role="status" onClick={() => notify('')}>
          {notice}
        </button>
      )}
    </Frame>
  )
}

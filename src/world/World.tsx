import { useEffect, useRef, useState } from 'react'
import { Modal } from '../Modal.tsx'
import { Goal, RecordSheet } from '../encounters/Info.tsx'
import { Figure } from '../encounters/Field.tsx'
import { at, X, Y, directions, distance } from '../dungeon/layout.ts'
import type { Screen } from '../journey/Services.tsx'
import { payout } from '../journey/journey.ts'
import { available, route, near, type Service } from './region.ts'
import { area, challenge } from './travel.ts'
import { chart, draw } from './paint.ts'
import './world.css'

type Props = Screen & {
  paused: boolean
  saved: boolean
  resume?: { title: string; open: () => void }
  open: (p: Service | 'Journey Menu' | 'Party') => void
}
const names = ['North', 'East', 'South', 'West']
export function WorldMap({ j, send, paused, saved, resume, open }: Props) {
  const w = j.world,
    m = area(j),
    index = near(w, m),
    s = m.sites[index]
  const [panel, set] = useState<'Map' | 'Site'>()
  const [hint, show] = useState('')
  const ref = useRef<HTMLCanvasElement>(null),
    mini = useRef<HTMLCanvasElement>(null)
  const queue = useRef<number[]>([]),
    held = useRef(-1),
    last = useRef(0),
    prev = useRef(w)
  const locked = paused || !!panel
  const stop = () => {
    queue.current = []
    held.current = -1
  }
  function go(pos: number) {
    if (paused) return
    stop()
    set(undefined)
    const list = route(m, w.pos, pos)
    if (!list.length) {
      if (pos === w.pos) inspect()
      else show('Choose open ground.')
      return
    }
    // Stop beside the destination so Rowan never covers the person being visited.
    if (m.sites.some((t, i) => t.pos === pos && available(w, m, i))) list.pop()
    if (!list.length) {
      inspect()
      return
    }
    queue.current = list
    show('')
  }
  function inspect() {
    if (paused) return
    stop()
    set(s ? 'Site' : 'Map')
  }
  function step(dir: number) {
    if (locked) return
    const pos = w.pos + directions[dir]
    if (!m.land.has(pos)) {
      stop()
      show('Path blocked.')
      return
    }
    show('')
    last.current = performance.now()
    send({ type: 'stride', dir })
  }
  const live = useRef({ step, inspect, locked, w })
  live.current = { step, inspect, locked, w }
  useEffect(() => {
    if (locked) stop()
  }, [locked])
  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (live.current.locked || e.altKey || e.ctrlKey || e.metaKey) return
      const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'w', 'd', 's', 'a'].indexOf(e.key)
      if (dir !== -1) {
        e.preventDefault()
        if (!e.repeat) {
          stop()
          held.current = dir % 4
          live.current.step(dir % 4)
        }
      } else if (
        !e.repeat &&
        (e.key === 'e' || (e.key === ' ' && !(e.target instanceof HTMLButtonElement)))
      ) {
        e.preventDefault()
        live.current.inspect()
      } else if (e.key === 'm') {
        stop()
        set('Map')
      }
    }
    function up(e: KeyboardEvent) {
      if (['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'w', 'a', 's', 'd'].includes(e.key))
        held.current = -1
    }
    const timer = setInterval(() => {
      if (live.current.locked || document.hidden || performance.now() - last.current < 122) return
      const p = queue.current.shift()
      const dir = p === undefined ? held.current : directions.indexOf(p - live.current.w.pos)
      if (dir >= 0) live.current.step(dir)
    }, 20)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', stop)
    return () => {
      clearInterval(timer)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', stop)
    }
  }, [])
  useEffect(() => {
    const old = prev.current
    prev.current = w
    const start = performance.now()
    const moving =
      old.local === w.local &&
      distance(old.pos, w.pos) === 1 &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    chart(mini.current!.getContext('2d')!, m, w)
    let id = 0
    const render = () => {
      const time = performance.now() - start
      const d = moving ? Math.max(0, 16 - Math.round(time / 7)) : 0
      draw(
        ref.current!.getContext('2d')!,
        m,
        w,
        j.looks.player.style,
        d * (X(w.pos) - X(old.pos)),
        d * (Y(w.pos) - Y(old.pos)),
        d ? 1 + ((X(w.pos) + Y(w.pos)) % 2) : 0
      )
      if (d || time < 350) id = requestAnimationFrame(render)
    }
    render()
    return () => cancelAnimationFrame(id)
  }, [m, w, j.looks.player.style])
  const run = panel === 'Site' && s?.type === 'enemy' ? challenge(j, index) : undefined
  const label = s?.type === 'resident' ? s.name + ' · ' + s.service : s?.name
  function act(boss = false, moon = false) {
    set(undefined)
    send({ type: 'interact', index, boss, moon })
  }
  return (
    <>
      <div className="atlas">
        <canvas
          className="level"
          ref={ref}
          width="370"
          height="288"
          aria-label={m.name}
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect()
            const pos =
              w.pos +
              at(
                Math.round((((e.clientX - box.left) * 370) / box.width - 185) / 16),
                Math.round((((e.clientY - box.top) * 288) / box.height - 144) / 16)
              )
            const site = m.sites.find(
              (t, i) => available(w, m, i) && (t.pos === pos || t.pos === pos + 80)
            )
            go(site?.pos ?? pos)
          }}
        />
        <div className="location">{m.name}</div>
        <div className="notice" role="status">
          {hint || j.message || label || 'Tap to Walk · M for Map'}
        </div>
      </div>
      <aside aria-label="Travel Controls">
        <div className="top">
          <button onClick={() => open('Party')}>Party · {j.party.wealth}¤</button>
          <i className="saved" title={saved ? 'Saved Locally' : 'Saving Journey'} />
          <button aria-label="Menu" onClick={() => open('Journey Menu')}>
            ☰
          </button>
        </div>
        <div className="controls travel">
          <button
            className="map-button"
            disabled={paused}
            aria-label="Open Map"
            onClick={() => set('Map')}
          >
            <canvas ref={mini} className="chart" width="120" height="76" />
          </button>
          {w.local ? (
            <button className="do camp" disabled={paused} onClick={() => send({ type: 'plaza' })}>
              Town Menu
            </button>
          ) : (
            <div className="risk">{j.earnings}¤ at Risk</div>
          )}
          <div className="pad" inert={locked}>
            {names.map((n, i) => (
              <button
                key={n}
                aria-label={n}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  stop()
                  held.current = i
                  step(i)
                }}
                onLostPointerCapture={() => (held.current = -1)}
                onPointerUp={() => (held.current = -1)}
                onClick={(e) => {
                  if (!e.detail) step(i)
                }}
              >
                {'▲▶▼◀'[i]}
              </button>
            ))}
            <button aria-label="Stop Walking" onClick={stop}>
              ■
            </button>
          </div>
          <button
            className="do camp"
            disabled={paused || (w.local && j.party.field[0].defeated)}
            onClick={() => (w.local ? send({ type: 'explore' }) : set('Map'))}
          >
            {w.local ? 'Leave Town' : 'Destinations'}
          </button>
          <button className="do" onClick={resume?.open ?? inspect}>
            {resume?.title ?? (s?.type === 'resident' ? 'Talk · ' + s.name : (label ?? 'Map'))}
          </button>
        </div>
      </aside>
      {panel && !paused && (
        <Modal title={panel === 'Map' ? m.name : label} close={() => set(undefined)}>
          {panel === 'Map' ? (
            <>
              <p>
                Tap a destination to walk there. Arrow keys or WASD move. E interacts. Red flags mark
                optional encounters.
              </p>
              <div className="destinations">
                {m.sites.map(
                  (t, i) =>
                    available(w, m, i) && (
                      <button key={i} onClick={() => go(t.pos)}>
                        {t.name}
                        {t.type === 'resident'
                          ? ' · ' + t.service
                          : t.type === 'vista' && w.found.includes(t.id)
                            ? ' ✓'
                            : ''}
                        <small>
                          {distance(w.pos, t.pos) <= 1
                            ? 'Nearby'
                            : route(m, w.pos, t.pos).length - 1 + ' Steps'}
                        </small>
                      </button>
                    )
                )}
              </div>
            </>
          ) : (
            s && (
              <>
                {s.type === 'vista' && (
                  <div className="vista" style={{ backgroundPositionY: (s.id * 100) / 3 + '%' }} />
                )}
                <p>{s.story}</p>
                {s.type === 'resident' ? (
                  <button
                    className="gold"
                    onClick={() => {
                      set(undefined)
                      open(s.service)
                    }}
                  >
                    {s.service}
                  </button>
                ) : s.type === 'dungeon' ? (
                  <>
                    <p>
                      Find each brass key and complete the objective. Three Downtime Scenes per
                      expedition. The exit returns to town and resets the dungeon.
                    </p>
                    <button className="gold" onClick={() => act()}>
                      Enter Dungeon
                    </button>
                    <button onClick={() => act(true)}>Guardian Challenge · Boss</button>
                    {!s.kiln && <button onClick={() => act(false, true)}>Moonlit Belfry</button>}
                  </>
                ) : run ? (
                  <>
                    <h3>
                      <Figure look={run.cast.enemy0} />
                      {run.cast.enemy0.name} · {run.tiers.enemy0}
                    </h3>
                    <Goal run={run} />
                    <button className="gold" onClick={() => act()}>
                      Begin {s.name} · Win {payout(j)}¤
                    </button>
                    <details>
                      <summary>Inspect Enemy</summary>
                      <RecordSheet run={run} id="enemy0" />
                    </details>
                  </>
                ) : (
                  <button
                    className="gold"
                    disabled={s.type === 'gate' && j.party.field[0].defeated}
                    onClick={() => act()}
                  >
                    {s.type === 'vista'
                      ? 'Record Visit'
                      : s.type === 'gate'
                        ? 'Leave Town'
                        : 'Enter Town · Secure ' + j.earnings + '¤'}
                  </button>
                )}
              </>
            )
          )}
        </Modal>
      )}
    </>
  )
}

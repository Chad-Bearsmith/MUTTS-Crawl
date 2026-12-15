import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Modal } from '../Modal.tsx'
import { Figure } from '../encounters/Field.tsx'
import { Goal, RecordSheet, Skill } from '../encounters/Info.tsx'
import { roman } from '../encounters/generate.ts'
import { stock } from '../journey/goods.ts'
import type { Screen } from '../journey/Services.tsx'
import { scenes } from './downtime.ts'
import { opponent } from './expedition.ts'
import {
  gate,
  here,
  label,
  mission,
  occupant,
  progress,
  room,
  walkable,
  type Belfry,
} from './explore.ts'
import { at, directions, distance, path, X, Y } from './layout.ts'
import { townName } from '../world/region.ts'
import { map, paint } from './paint.ts'
import './field.css'

const keys = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'w', 'd', 's', 'a']
function Chart({ d }: { d: Belfry }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => map(ref.current!.getContext('2d')!, d), [d])
  return <canvas className="chart" ref={ref} width={160} height={96} aria-label="Explored Floor" />
}
type Props = Screen & {
  paused: boolean
  resume?: { title: string; open: () => void }
  menu: () => void
  downtime: () => void
  party: () => void
  saved: boolean
  variant: boolean
}
export function Field({ j, send, paused, menu, party, downtime, saved, variant, resume }: Props) {
  const d = j.dungeon!,
    m = here(d),
    f = progress(d)
  const ref = useRef<HTMLCanvasElement>(null)
  const [panel, open] = useState<'Map' | 'Scout' | 'Shop' | 'Nearby'>()
  const [focus, choose] = useState(0)
  const [notice, announce] = useState(j.message)
  useEffect(() => {
    announce(j.message)
    const timer = setTimeout(() => announce(''), 3800)
    return () => clearTimeout(timer)
  }, [j.message, m, f.taken, f.sold, f.drained])
  const [hint, show] = useState('')
  const held = useRef(-1),
    route = useRef<number[]>([]),
    clock = useRef(0)
  const last = useRef({ pos: d.pos, map: m })
  const blocked = paused || !!panel
  const runs = useMemo(() => m.spawns.map((_, i) => opponent(j, i)), [m, j.party, f.drained])
  const looks = useMemo(() => runs.map((run) => run.cast.enemy0), [runs])
  const sites = m.sites
    .map((s, i) => ({ ...s, i }))
    .filter(
      (s) =>
        distance(d.pos, s.pos) <= 1 && !f.taken.includes(s.pos) && !(s.kind === 'valve' && f.drained)
    )
  const enemies = f.positions.flatMap((p, i) => (p && distance(d.pos, p) <= 2 ? [i] : []))
  function stop() {
    held.current = -1
    route.current = []
  }
  function use(i: number) {
    stop()
    const t = m.sites[i]
    if (t.kind === 'merchant') {
      choose(i)
      open('Shop')
      return
    }
    if (['down', 'seal', 'bell', 'relic'].includes(t.kind) && gate(d)) {
      show(gate(d))
      open(undefined)
      return
    }
    if (
      (t.kind === 'exit' || label(d, i) === 'Town Lift') &&
      !confirm(
        'Return to ' +
          townName(j.seed, j.world.town) +
          ' and secure ' +
          j.earnings +
          '¤? The dungeon resets on exit.'
      )
    )
      return
    show('')
    open(undefined)
    send({ type: 'useSite', index: i })
  }
  function scout(i: number) {
    stop()
    choose(i)
    open('Scout')
  }
  function interact() {
    if (sites.length + enemies.length > 1) open('Nearby')
    else if (sites.length) use(sites[0].i)
    else if (enemies.length) scout(enemies[0])
    else open('Map')
  }
  const live = useRef({ d, blocked, send, interact })
  useLayoutEffect(() => {
    live.current = { d, blocked, send, interact }
    if (blocked) stop()
  })
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    const prev = last.current
    last.current = { pos: d.pos, map: m }
    const walking =
      m === prev.map &&
      distance(prev.pos, d.pos) === 1 &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let frame = 0
    function render() {
      const t = walking ? Math.min(1, (performance.now() - start) / 133) : 1
      const delta = Math.round((1 - t) * 16)
      paint(
        ctx,
        d,
        looks,
        delta * (X(d.pos) - X(prev.pos)),
        delta * (Y(d.pos) - Y(prev.pos)),
        t < 0.85 ? 1 + ((X(d.pos) + Y(d.pos)) % 2) : 0,
        variant,
        j.looks.player.style
      )
      if (t < 1 || performance.now() - start < 320) frame = requestAnimationFrame(render)
    }
    render()
    return () => cancelAnimationFrame(frame)
  }, [d, looks, variant, m, j.looks.player.style])
  useEffect(() => {
    function step() {
      const { d, blocked, send } = live.current
      if (blocked || document.hidden) return
      const next = route.current.shift()
      const dir = next !== undefined ? directions.indexOf(next - d.pos) : held.current
      if (dir < 0) return
      const p = d.pos + directions[dir]
      if (!walkable(d, p) || occupant(d, p) >= 0) {
        stop()
        show(
          occupant(d, p) >= 0
            ? 'Enemy nearby · Scout before fighting.'
            : here(d).flood.has(p)
              ? 'Flooded · find the sluice wheel.'
              : ''
        )
        return
      }
      show('')
      send({ type: 'walk', dir })
    }
    function press(e: KeyboardEvent) {
      if (live.current.blocked || e.altKey || e.metaKey || e.ctrlKey) return
      const dir = keys.indexOf(e.key) % 4
      if (dir >= 0) {
        e.preventDefault()
        if (!e.repeat) {
          stop()
          held.current = dir
          step()
          clock.current = performance.now()
        }
      } else if (
        !e.repeat &&
        (e.key === 'e' || (e.key === ' ' && !(e.target instanceof HTMLButtonElement)))
      ) {
        e.preventDefault()
        live.current.interact()
      } else if (!e.repeat && e.key === 'm') open('Map')
    }
    function release(e: KeyboardEvent) {
      if (keys.indexOf(e.key) % 4 === held.current) held.current = -1
    }
    const timer = setInterval(() => {
      if (performance.now() - clock.current >= 145) {
        step()
        clock.current = performance.now()
      }
    }, 20)
    const ai = setInterval(() => {
      const { blocked, send } = live.current
      if (
        !blocked &&
        !document.hidden &&
        document.hasFocus() &&
        here(live.current.d).spawns.some(
          (e, i) => e.mood !== 'Stationary' && progress(live.current.d).positions[i]
        )
      )
        send({ type: 'wait' })
    }, 800)
    window.addEventListener('keydown', press)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', stop)
    return () => {
      clearInterval(timer)
      clearInterval(ai)
      window.removeEventListener('keydown', press)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', stop)
    }
  }, [])
  const action =
    sites.length + enemies.length > 1
      ? 'Nearby'
      : sites.length
        ? label(d, sites[0].i)
        : enemies.length
          ? 'Scout Enemy'
          : 'Floor Map'
  const location = room(d)?.name ?? 'Canal Walk'
  const run = runs[focus]
  return (
    <>
      <div className="atlas">
        <canvas
          width="370"
          height="288"
          className="level"
          ref={ref}
          aria-label={d.kiln ? 'Sunken Kiln' : 'Flooded Belfry'}
          onClick={(e) => {
            if (blocked) return
            const b = e.currentTarget.getBoundingClientRect()
            const x = Math.round((((e.clientX - b.left) * 370) / b.width - 185) / 16),
              y = Math.round((((e.clientY - b.top) * 288) / b.height - 144) / 16)
            const p = d.pos + at(x, y)
            const target = sites.find((s) => s.pos === p)
            if (target) return use(target.i)
            if (x === 0 && y === -2) {
              const lifted = sites.find((s) => s.pos === d.pos || s.pos === d.pos + directions[0])
              if (lifted) return use(lifted.i)
            }
            if (enemies.includes(occupant(d, p))) return scout(occupant(d, p))
            if (!x && !y) return interact()
            stop()
            const visible = new Set(f.seen)
            const available = (q: number) => visible.has(q) && walkable(d, q) && occupant(d, q) < 0
            const dest = available(p) ? p : directions.map((dx) => p + dx).find(available)
            if (dest !== undefined) route.current = path(d.pos, dest, available)
            if (!route.current.length) show('Choose a visible path.')
          }}
        />
        <div className="location">
          {location}{' '}
          <small>
            F{d.level + 1} / {d.depth}
          </small>
        </div>
        <div className="notice" role="status">
          {hint || notice}
        </div>
      </div>
      <aside aria-label="Expedition Controls">
        <div className="top">
          <button onClick={party}>Party · {j.party.wealth}¤</button>
          <i className="saved" title={saved ? 'Saved Locally' : 'Saving Journey'} />
          <button onClick={menu} aria-label="Menu">
            ☰
          </button>
        </div>
        <div className="controls">
          <button className="map-button" aria-label="Open Map" onClick={() => open('Map')}>
            <Chart d={d} />
          </button>
          <div className="risk">
            {j.earnings}¤ at Risk · {f.key ? 'Key ✓' : 'Find Key'}
          </div>
          <div className="pad" inert={blocked}>
            {['North', 'East', 'South', 'West'].map((name, i) => (
              <button
                key={i}
                aria-label={name}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  stop()
                  held.current = i
                  clock.current = performance.now()
                  const p = d.pos + directions[i]
                  if (walkable(d, p) && occupant(d, p) < 0) {
                    show('')
                    send({ type: 'walk', dir: i })
                  } else
                    show(
                      occupant(d, p) >= 0
                        ? 'Scout the nearby Enemy.'
                        : m.flood.has(p)
                          ? 'Flooded · find the sluice wheel.'
                          : ''
                    )
                }}
                onPointerUp={stop}
                onPointerCancel={stop}
                onClick={(e) => {
                  if (
                    !e.detail &&
                    walkable(d, d.pos + directions[i]) &&
                    occupant(d, d.pos + directions[i]) < 0
                  )
                    send({ type: 'walk', dir: i })
                }}
              >
                {['▲', '▶', '▼', '◀'][i]}
              </button>
            ))}
          </div>
          {!resume && (
            <button
              className="do camp"
              disabled={d.scenes >= scenes}
              onClick={() => {
                stop()
                downtime()
              }}
            >
              Downtime · {scenes - d.scenes} Left
            </button>
          )}
          <button className="do" onClick={resume?.open ?? interact}>
            {resume ? 'Resume ' + resume.title : action}
          </button>
        </div>
      </aside>
      {panel && (
        <Modal
          title={
            panel === 'Map'
              ? (d.kiln ? 'Sunken Kiln' : 'Flooded Belfry') + ' · F' + (d.level + 1)
              : panel
          }
          close={() => open(undefined)}
        >
          {panel === 'Map' ? (
            <>
              <Chart d={d} />
              <h3>{d.complete ? 'Objective Complete' : mission[d.goal]}</h3>
              <p>
                {f.visited.length} / {m.rooms.length} Rooms · {f.drained ? 'Drained' : 'Flooded'} ·{' '}
                {f.key ? 'Key Found' : 'Find the brass key on this floor.'}
              </p>
              <p>
                White · Rowan. Green · Exit or stairs. Red · Enemy. Gold · Treasure, key or Objective.
                Blue · Sluice wheel. Violet · Trader.
              </p>
              <p>
                Tap a path or use the direction pad, arrows or WASD. Approach an object and press E or
                the action button. M opens this map. Menus pause exploration.
              </p>
              <p>Reach an exit to secure {j.earnings}¤. A Consequence forfeits these earnings.</p>
              {m.sites.map(
                (t, i) =>
                  f.seen.includes(t.pos) &&
                  t.kind !== 'secret' &&
                  !f.taken.includes(t.pos) && (
                    <p key={i}>
                      {label(d, i)} · {room(d, t.pos)?.name}
                    </p>
                  )
              )}
            </>
          ) : panel === 'Nearby' ? (
            <>
              {sites.map((s) => (
                <button key={s.pos} onClick={() => use(s.i)}>
                  {label(d, s.i)}
                </button>
              ))}
              {enemies.map((i) => (
                <button key={i} onClick={() => scout(i)}>
                  Scout {looks[i].name}
                </button>
              ))}
            </>
          ) : panel === 'Scout' ? (
            <>
              <h3>
                <Figure look={looks[focus]} />
                {looks[focus].name} · {run.tiers.enemy0}
              </h3>
              <p>
                {m.spawns[focus].mood} · <Goal run={run} />
              </p>
              {run.belfry?.mist && (
                <p>
                  Mist · Magnitude 5 [Blind] · Combat Zone {roman[run.belfry.mist]}. Drain this floor to
                  clear the mist.
                </p>
              )}
              <button className="gold" onClick={() => send({ type: 'engage', index: focus })}>
                Engage
              </button>
              <button onClick={() => open(undefined)}>Back Away</button>
              <RecordSheet run={run} id="enemy0" />
            </>
          ) : (
            <>
              <p>Ferry Trader · {j.party.wealth}¤ available. Spend Expedition earnings first.</p>
              {stock(m.sites[focus].seed, 0).map(({ skill, price }, buy) => (
                <div className="service" key={buy}>
                  <Skill p={skill} />
                  <button
                    disabled={
                      f.sold.includes(buy) ||
                      j.party.wealth < price ||
                      j.party.build.skills.some((p) => p.name === skill.name)
                    }
                    onClick={() => {
                      open(undefined)
                      send({ type: 'useSite', index: focus, buy })
                    }}
                  >
                    {f.sold.includes(buy) ? 'Sold' : 'Buy · ' + price + '¤'}
                  </button>
                </div>
              ))}
            </>
          )}
        </Modal>
      )}
    </>
  )
}

import { payout } from '../journey/journey.ts'
import { clearPay } from '../journey/economy.ts'
import { Approach } from '../encounters/Roster.tsx'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Rail, Header } from '../journey/Art.tsx'
import { Modal } from '../Modal.tsx'
import type { Screen } from '../journey/Services.tsx'
import { here, progress, mission, gate } from '../dungeon/explore.ts'
import { district } from '../world/atlas.ts'
import { area } from '../world/travel.ts'
import { secured, dungeonRisk, lossText } from '../journey/spoils.ts'
import { dungeonStock } from '../dungeon/expedition.ts'
import { Skill } from '../encounters/Info.tsx'
import { closest, grid, load, foot, painter, usable, names } from './scene.ts'
import { actions, buttons, panel, chart } from './panel.ts'
import {
  px,
  py,
  node,
  inReach,
  isolatedGround,
  travelPath,
  step,
  pass,
  type Mark,
} from './navigation.ts'
import './explore.css'

type Options = Screen & {
  paused: boolean
  resume?: { title: string; open: () => void }
  open: (name: 'Party' | 'Journey Menu' | 'Downtime') => void
}
type Popup = {
  title: string
  message?: string
  mark?: Mark
  confirm?: string
  journal?: boolean
  shop?: boolean
}
const keys = ['arrowup', 'arrowright', 'arrowdown', 'arrowleft', 'w', 'd', 's', 'a']
function Overview({ j }: Pick<Screen, 'j'>) {
  const ref = useRef<HTMLCanvasElement>(null)
  const m = area(j)
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!
    c.drawImage(chart(m), 0, 0)
    for (const o of grid(j).marks) {
      const x = o.x >> 6,
        y = o.y >> 6
      const size = o.kind === 'enemy' ? 1 : 2
      c.fillStyle = '#160e20'
      c.fillRect(x - size, y - size, 2 * size + 1, 2 * size + 1)
      c.fillStyle =
        o.kind === 'town'
          ? '#88ede0'
          : o.kind === 'enemy'
            ? '#ee6849'
            : o.kind === 'dungeon'
              ? '#ffcc7a'
              : '#ffefd1'
      c.fillRect(x - size + 1, y - size + 1, 2 * size - 1, 2 * size - 1)
    }
    const x = px(foot(j)) >> 6,
      y = py(foot(j)) >> 6
    for (let k = -5; k <= 5; k++) {
      const w = 5 - Math.abs(k)
      c.fillStyle = '#160e20'
      c.fillRect(x - w, y + k, w * 2 + 1, 1)
      if (w) {
        c.fillStyle = '#ffefd1'
        c.fillRect(x - w + 1, y + k, w * 2 - 1, 1)
      }
    }
  }, [j, m])
  return (
    <canvas
      ref={ref}
      width={m.width}
      height={m.height}
      aria-label="Overworld map"
      style={{
        display: 'block',
        margin: '0 auto',
        width: m.width / 2 + 'rem',
        height: m.height / 2 + 'rem',
        imageRendering: 'pixelated',
      }}
    />
  )
}
export function Explore(props: Options) {
  const { j, open, resume, send } = props,
    d = j.dungeon
  const region = !d ? district(area(j), j.world.pos) : ''
  const map = useRef<HTMLCanvasElement>(null),
    bar = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof painter>>(undefined)
  const [art, setArt] = useState<Awaited<ReturnType<typeof load>>>()
  const [ready, setReady] = useState(false),
    [failed, error] = useState(false)
  const [popup, show] = useState<Popup>()
  const motion = useRef({
    held: -1,
    queue: [] as number[],
    target: undefined as Mark | undefined,
    sentFrom: undefined as typeof j | undefined,
  })
  const current = motion.current
  const locked = props.paused || !!popup || !ready || failed
  // Roaming enemies cannot steal a stationary player's interaction. Explicit
  // taps still use their own mark, and stepping away releases this one.
  const focus = useRef<{ level: ReturnType<typeof here>; from: number; mark: Mark } | undefined>(
    undefined
  )
  const last = focus.current,
    level = d && here(d)
  const wallet = secured(j)
  const near =
    last &&
    last.level === level &&
    last.from === foot(j) &&
    usable(j, last.mark) &&
    inReach(last.from, last.mark)
      ? last.mark
      : closest(j)
  useLayoutEffect(() => {
    focus.current =
      level && near && near.kind !== 'enemy' ? { level, from: foot(j), mark: near } : undefined
  })
  const action = resume?.title ?? (near ? names(j, near) : d ? 'Journal' : 'Map')
  function stop() {
    current.held = -1
    current.queue = []
    current.target = undefined
  }
  function journal() {
    stop()
    show({ title: d ? 'Journal' : region, journal: true })
  }
  function accept(o: Mark, buy?: number) {
    show(undefined)
    if (!d) send({ type: 'interact', index: o.i })
    else if (o.kind === 'enemy') send({ type: 'engage', index: o.i })
    else send({ type: 'useSite', index: o.i, buy })
  }
  function interact(o = near) {
    stop()
    if (resume) return resume.open()
    if (!o) return journal()
    if (!inReach(foot(j), o) || !usable(j, o)) return
    const title = names(j, o)
    if (o.kind === 'enemy')
      return show({
        title: art!.enemies.get(o.i)!.name,
        mark: o,
        message: [
          art!.tiers.get(o.i)!.enemy0,
          'Victory +' + payout(j, art!.tiers.get(o.i)) + ' Wealth',
          d && here(d).spawns[o.i].guardian
            ? d.level === d.depth - 1
              ? 'This guardian protects the objective.'
              : 'Defeat this guardian to use the stairs.'
            : undefined,
        ]
          .filter(Boolean)
          .join(' · '),
        confirm: 'Fight',
      })
    if (!d) {
      const s = area(j).sites[o.i]
      if (s.type === 'vista') return show({ title, message: s.story })
      if (s.type === 'town') return accept(o)
      return show({ title, mark: o, message: s.story, confirm: 'Enter' })
    }
    if (o.kind === 'merchant') return show({ title, mark: o, shop: true })
    if (['seal', 'relic', 'bell', 'down'].includes(o.kind) && gate(d))
      return show({ title, message: gate(d) })
    if (o.kind === 'exit' || title === 'Town Lift')
      return show({
        title,
        mark: o,
        message: d.complete
          ? 'Dungeon cleared. Return to town for Training?'
          : 'Leave this dungeon unfinished?' +
            (lossText(j, true) ? ' You’ll lose ' + lossText(j, true) + '.' : '') +
            (j.earnings > dungeonRisk(j)
              ? ' You’ll keep ' + (j.earnings - dungeonRisk(j)) + ' overworld Wealth.'
              : ''),
        confirm: 'Return to Town',
      })
    accept(o)
    if (!['down', 'up'].includes(o.kind)) show({ title })
  }
  const scout = popup?.mark?.kind === 'enemy' ? art?.groups.get(popup.mark.i) : undefined
  const live = useRef({ j, locked, send, interact, journal, popup, open, scout, accept })
  useLayoutEffect(() => {
    live.current = { j, locked, send, interact, journal, popup, open, scout, accept }
    if (current.sentFrom !== j) current.sentFrom = undefined
    if (locked) stop()
    if (art) panel(bar.current!.getContext('2d')!, j, action)
  })
  useLayoutEffect(() => {
    setReady(false)
    let active = true,
      loop = 0
    const initial = live.current.j
    const fail = (cause: unknown) => {
      if (active) {
        cancelAnimationFrame(loop)
        error(true)
        console.error(cause)
      }
    }
    load(initial)
      .then((data) => {
        if (!active) return
        setArt(data)
        const view = (engine.current = painter(initial, data, fail))
        const ctx = map.current!.getContext('2d')!
        let x = px(foot(initial)),
          y = py(foot(initial)),
          last = 0,
          left = (initial.dungeon ?? initial.world).facing === 3,
          started = false,
          carry = 0
        function frame(time: number) {
          loop = requestAnimationFrame(animate)
          const { j, locked, send, interact } = live.current
          const from = foot(j)
          // Carry the unused portion of a frame over a turn in the route.
          // Discard idle time so resuming cannot jump over a collision.
          const delta = Math.min(45, time - last) * 0.36 + carry
          carry = 0
          last = time
          const mx = px(from) - x,
            my = py(from) - y
          if (mx) left = mx < 0
          x += Math.sign(mx) * Math.min(delta, Math.abs(mx))
          y += Math.sign(my) * Math.min(delta, Math.abs(my))
          if (!view.draw(ctx, j, Math.round(x), Math.round(y), left)) return
          if (!started) {
            started = true
            setReady(true)
          }
          // React can commit a step after the next animation frame. Consuming
          // another waypoint against the old position would skip a cell.
          if (locked || document.hidden || current.sentFrom === j || x !== px(from) || y !== py(from))
            return
          const dir =
            current.held >= 0 ? current.held : step.indexOf((current.queue.shift() ?? 0) - from)
          if (dir >= 0) {
            if (!pass(grid(j), from + step[dir])) return stop()
            carry = Math.min(8, Math.max(0, delta - Math.abs(mx) - Math.abs(my)))
            current.sentFrom = j
            send({ type: j.dungeon ? 'walk' : 'stride', dir })
          } else if (current.target) {
            const o = current.target
            stop()
            const now = grid(j).marks.find((a) => o.i === a.i && o.kind === a.kind)
            if (now && inReach(from, now)) interact(now)
          }
        }
        function animate(time: number) {
          try {
            frame(time)
          } catch (cause) {
            fail(cause)
          }
        }
        loop = requestAnimationFrame(animate)
      })
      .catch(fail)
    return () => {
      active = false
      cancelAnimationFrame(loop)
      engine.current?.close()
    }
  }, [])
  function press(dir: number) {
    stop()
    if (live.current.locked) return
    current.held = dir
    const { j, send } = live.current
    if (pass(grid(j), foot(j) + step[dir])) {
      current.sentFrom = j
      send({ type: j.dungeon ? 'walk' : 'stride', dir })
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target instanceof HTMLElement && e.target.matches('input,textarea,select,[contenteditable]'))
      )
        return
      const { locked, interact, popup, open, journal, scout, accept } = live.current
      const k = e.key.toLowerCase()
      if (scout && popup?.mark) {
        if (k === 'escape') show(undefined)
        else if ((k === ' ' || k === 'enter') && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault()
          if (!e.repeat) accept(popup.mark)
        }
        return
      }
      if (popup && k === ' ') {
        e.preventDefault()
        if (!e.repeat) show(undefined)
        return
      }
      if (locked) return
      const dir = keys.indexOf(k) % 4
      if (dir >= 0) {
        e.preventDefault()
        if (!e.repeat) press(dir)
      } else if (['e', ' ', 'enter'].includes(k)) {
        if (k === 'enter' && e.target instanceof HTMLButtonElement) return
        e.preventDefault()
        if (!e.repeat) interact()
      } else if (k === 'm' && !e.repeat) journal()
      else if (k === 'escape' && !e.repeat) open('Journey Menu')
    }
    function release(e: KeyboardEvent) {
      if (keys.indexOf(e.key.toLowerCase()) % 4 === current.held) current.held = -1
    }
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', stop)
    }
  }, [])
  // Loading the saved map must not consume the first patrol interval.
  // Start the clock once players can see and interact with their surroundings.
  useEffect(() => {
    if (!ready) return
    const timer = setInterval(() => {
      const { j, locked, send } = live.current
      const d = j.dungeon
      if (
        d &&
        !locked &&
        !document.hidden &&
        document.hasFocus() &&
        here(d).spawns.some((s, i) => s.mood !== 'Stationary' && progress(d).positions[i])
      )
        send({ type: 'wait' })
    }, 800)
    return () => clearInterval(timer)
  }, [ready])
  function route(x: number, y: number) {
    if (locked) return
    stop()
    const view = engine.current!,
      o = view.hit(x, y)
    const [u, v] = view.point(x, y),
      to = node(u, v)
    const g = grid(j)
    if ((o && !usable(j, o)) || (!o && !pass(g, to))) return
    const match = (p: number) => (o ? inReach(p, o) : p === to)
    if (match(foot(j))) return o && interact(o)
    if (!d && !o && isolatedGround(g, foot(j), to)) return
    current.queue = travelPath(g, foot(j), match)
    if (current.queue.length) current.target = o
  }
  return (
    <>
      <div className="explore-field" inert={props.paused}>
        <canvas
          width="680"
          height="540"
          ref={map}
          aria-label={
            d ? (d.kiln ? 'Sunken Kiln' : d.moon ? 'Moonlit Belfry' : 'Flooded Belfry') : region
          }
          onPointerDown={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            const rotated = document.documentElement.hasAttribute('data-rotated')
            const x = (e.clientX - r.left) / r.width
            const y = (e.clientY - r.top) / r.height
            route(
              Math.floor((rotated ? y : x) * 680),
              Math.min(539, Math.floor((rotated ? 1 - x : y) * 540))
            )
          }}
        />
        {(!ready || failed) && (
          <div role="status">
            {failed ? 'Unable to load the map. Reload to retry.' : 'Drawing the Map…'}
          </div>
        )}
      </div>
      <div className="explore-panel" hidden={!!scout} inert={props.paused || !!scout}>
        <Rail heading={d ? (d.kiln ? 'Sunken Kiln' : 'Flooded Belfry') : region}>
          <Header j={j} />
        </Rail>
        <canvas width="280" height="540" ref={bar} aria-hidden="true" />
        <button className="map-hit" aria-label={d ? 'Journal' : 'Map'} onClick={journal} />
        {buttons.map(([x, y, w, h], i) => (
          <button
            key={i}
            aria-label={i ? actions[i - 1] : action}
            disabled={!ready || failed}
            style={{ left: x + 'rem', top: y + 'rem', width: w + 'rem', height: h + 'rem' }}
            onPointerDown={(e) => {
              if (i >= 3 && i <= 6) {
                e.currentTarget.setPointerCapture(e.pointerId)
                press(i - 3)
              }
            }}
            onLostPointerCapture={() => {
              current.held = -1
            }}
            onClick={(e) => {
              if (i === 0) interact()
              else if (i === 1 || i === 2) open(i === 1 ? 'Party' : 'Journey Menu')
              else if (i === 7) stop()
              else if (!e.detail) {
                press(i - 3)
                current.held = -1
              }
            }}
          />
        ))}
      </div>
      {scout && (
        <Approach
          pay={payout(j, art!.tiers.get(popup!.mark!.i))}
          entries={scout}
          fight={() => accept(popup!.mark!)}
          back={() => show(undefined)}
        />
      )}
      {popup && !scout && (
        <Modal title={popup.title} close={() => show(undefined)}>
          {popup.journal ? (
            <>
              {d ? (
                <>
                  <p>
                    {d.complete
                      ? 'Dungeon complete. Use the Town Lift or the entrance to return.'
                      : mission[d.goal] + ' · +' + clearPay(d.wealthBP) + ' Wealth'}
                  </p>
                  <p>
                    {here(d).sites.some((s) => s.kind === 'key') &&
                      (progress(d).key ? 'Brass Key Found · ' : 'Find the Brass Key · ')}
                    {progress(d).drained
                      ? 'Passage Open'
                      : here(d).sites[1].kind === 'bell'
                        ? 'Find the Sluice Wheel'
                        : 'Optional treasure · Sluice Wheel'}
                  </p>
                  {here(d).spawns.some((s, i) => s.guardian && progress(d).positions[i]) && (
                    <p>
                      {d.level === d.depth - 1
                        ? 'Defeat the guardian at the objective.'
                        : 'Defeat the guardian at the stairs.'}
                    </p>
                  )}
                  {d.scenes < 3 && (
                    <button
                      onClick={() => {
                        show(undefined)
                        open('Downtime')
                      }}
                    >
                      Downtime · {3 - d.scenes} Left
                    </button>
                  )}
                </>
              ) : (
                <>
                  {area(j).atlas && <Overview j={j} />}
                  <p>
                    {area(j)
                      .sites.filter((s) => s.type !== 'enemy' && district(area(j), s.pos) === region)
                      .map((s) => s.name)
                      .join(' · ')}
                  </p>
                </>
              )}
              {(d || !area(j).atlas) && (
                <p>
                  Walk with the arrow keys or WASD. Tap open ground to walk there. Tap a destination to
                  approach it. Space interacts or closes a message.
                </p>
              )}
              {d && !d.complete && <p>Unsecured Treasure · {lossText(j, true) || 'None'}</p>}
              {j.earnings > dungeonRisk(j) && (
                <p>{j.earnings - dungeonRisk(j)} overworld Wealth at risk</p>
              )}
            </>
          ) : popup.shop && d ? (
            <>
              <p>{wallet} secured Wealth available</p>
              {dungeonStock(d, here(d).sites[popup.mark!.i].seed, j.party).map(
                ({ skill, price }, buy) => (
                  <div className="service" key={buy}>
                    <Skill p={skill} />
                    {progress(d).sold.includes(buy) ? (
                      'Sold'
                    ) : j.party.build.skills.some((p) => p.name === skill.name) ? (
                      <button disabled>Owned</button>
                    ) : (
                      <button disabled={wallet < price} onClick={() => accept(popup.mark!, buy)}>
                        Buy · {price} Wealth{wallet >= price ? ' · ' + (wallet - price) + ' left' : ''}
                      </button>
                    )}
                  </div>
                )
              )}
            </>
          ) : (
            <>
              {(popup.message || !popup.confirm) && <p>{popup.message ?? j.message}</p>}
              {popup.confirm && <button onClick={() => accept(popup.mark!)}>{popup.confirm}</button>}
            </>
          )}
        </Modal>
      )}
    </>
  )
}

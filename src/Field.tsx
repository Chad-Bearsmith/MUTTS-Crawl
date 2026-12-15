import { useRef, useEffect, useMemo } from 'react'
import { mount, type Frame } from './scene.ts'
import { formation, type Positions } from './formation.ts'
import { castArt } from './creatures.ts'
import { getActor, onField, unitName, zones, type State, type Unit } from './engine.ts'
import { regions, type Region } from './bellwater.ts'
export const romans = ['', 'I', 'II', 'III', 'IV', 'V']

export function Field({
  s,
  source,
  zone,
  region,
  aim,
  select,
  inspect,
  target,
  log,
}: {
  s: State
  source: Unit
  zone: number
  region: Region
  aim: Unit
  select: (z: number) => void
  inspect: (n: number) => void
  target: (id: Unit) => void
  log: () => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const view = useRef<Frame>({ state: s, preview: zone, source })
  view.current = { state: s, preview: zone, source }
  useEffect(() => mount(root.current!, view, region), [region])
  const cast = useMemo(() => castArt(s.builds && s.seed), [s.seed, !!s.builds])
  const ids: Unit[] = [0, ...onField(s), 1]
  const pos = {} as Positions
  for (const id of ids) pos[id] = getActor(s, id).zone || (id === 1 ? (zone === 4 ? 5 : 4) : zone)
  const slots = formation(pos, cast)
  const deploy = s.phase === 'deploy' && s.turn === 0
  const choosing = s.phase === 'turn' && s.turn === 0
  const focus = choosing ? aim : s.pending?.target
  const last = s.events.at(-1)
  return (
    <section className="field" aria-label={regions[region] + ' battlefield'}>
      <div className="scenery" ref={root} aria-hidden="true" />
      <div className="columns">
        {zones.map((n) => {
          const present = ids.filter((id) => pos[id] === n && (id !== 1 || s.actors[1].zone))
          const label = present.map((id) => unitName(s, id)).join(' + ')
          return (
            <button
              key={n}
              aria-label={('Zone ' + n + ' ' + label).trim()}
              title={label || 'Zone ' + n}
              className={
                pos[source] === n
                  ? 'actor-zone'
                  : focus !== undefined && pos[focus] === n
                    ? 'target-zone'
                    : ''
              }
              disabled={deploy ? n === s.actors[1].zone : s.phase === 'deploy' || !label}
              aria-pressed={deploy ? n === zone : undefined}
              onClick={() => (deploy ? select(n) : inspect(n))}
            >
              <b>{romans[n]}</b>
              {present.length > 1 && <small>{present.length}</small>}
            </button>
          )
        })}
      </div>
      {s.phase !== 'deploy' &&
        ids.map((id) => {
          const slot = slots[id]!
          const selected = id === focus
          return (
            <button
              key={id}
              className={'unit-hit' + (selected ? ' reticle' : '')}
              aria-label={(choosing ? 'Target ' : 'Inspect ') + unitName(s, id)}
              aria-pressed={choosing ? selected : undefined}
              style={{
                left: (slot.x - 32) / 3.7 + '%',
                top: (slot.y - 62) / 2.88 + '%',
                zIndex: Math.round(slot.y),
              }}
              onClick={() => (choosing ? target(id) : inspect(pos[id]))}
            >
              <i />
              <i />
              <i />
              <i />
            </button>
          )
        })}
      <button className="ribbon" aria-label="Expand Battle Log" onClick={log}>
        {deploy ? (
          <>
            {regions[region]}
            <span>Choose a Combat Zone</span>
          </>
        ) : (
          <>
            {last?.side != null && <b>{unitName(s, last.side)}</b>}
            <span aria-live="polite">{last?.text}</span>
          </>
        )}
      </button>
    </section>
  )
}

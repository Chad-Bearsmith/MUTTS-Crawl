import { arrangeZone, facesLeft } from '../formation.ts'
import { type Look } from './cast.ts'
import type { Beat, Run } from './run.ts'
import { zones, roman } from './generate.ts'

import { modelOf } from './cast.ts'
import { figures } from '../exploration/masters.ts'
import { Portrait } from '../journey/Art.tsx'
export function Figure({
  look,
  face = true,
  enemy = false,
}: {
  look: Look
  face?: boolean
  enemy?: boolean
}) {
  const id = modelOf(look)
  return face ? (
    <Portrait id={id} enemy={enemy} />
  ) : (
    <img className="stance" src={figures[id][0]} alt="" />
  )
}
export function EncounterField({
  run,
  beat,
  preview,
  acting,
  target,
  inspect,
  inspectZone,

  deploy,
  aim,
}: {
  run: Run
  beat?: Beat
  preview?: number
  acting: string
  target: string
  inspect: (id: string) => void
  inspectZone: (zone: number) => void

  deploy: (zone: number) => void
  aim: (id: string) => void
}) {
  const c = beat?.combat ?? run.combat
  const { field } = c.state
  const deploying = c.stage === 'deploy' && !beat
  const eligible = run.next.options.flatMap((o) => (o.cmd.type === 'deploy' ? [o.cmd.zone] : []))
  const slots = zones.map((z) => {
    const occupants = field.filter(
      (u) => !u.removed && (u.zone === z || (!u.zone && deploying && u.allied && z === preview))
    )
    return arrangeZone(
      z,
      occupants.map((u) => ({
        id: u.id,
        size: { width: 128, height: 128, airborne: !!run.cast[u.id].form.airborne },
      }))
    )
  })
  const positions = new Map(slots.flatMap((slot) => [...slot]))
  // Never animate an earlier action toward the next decision's target.
  const pending = beat ? beat.facing : c.state.stack.at(-1)?.event
  const source = pending?.source ?? acting
  const targets = pending?.targets ?? (beat ? [] : [target])
  return (
    <section className="field expedition" aria-label="Encounter Battlefield">
      <div className="scenery" aria-hidden="true" />
      <div className="columns">
        {zones.map((z, i) => (
          <button
            key={z}
            aria-label={'Combat Zone ' + roman[z]}
            className={slots[i].has(acting) ? 'actor-zone' : slots[i].has(target) ? 'target-zone' : ''}
            disabled={!!beat || (deploying ? !eligible.includes(z) : !slots[i].size)}
            aria-pressed={deploying ? preview === z : undefined}
            onClick={() => (deploying ? deploy(z) : inspectZone(z))}
          >
            <b>{roman[z]}</b>
            {(slots[i].size > 1 || run.belfry?.mist === z) && (
              <small>
                {slots[i].size > 1 ? slots[i].size : ''}
                {run.belfry?.mist === z && <span className="mist"> [Blind] 5</span>}
              </small>
            )}
          </button>
        ))}
      </div>
      {slots.flatMap((slot) =>
        Array.from(slot, ([id, pos]) => {
          const look = run.cast[id],
            u = field.find((a) => a.id === id)!
          const hit = beat?.changes[id]
          const left = facesLeft(u, field, positions, source, targets)

          const chosen = target === id && !deploying
          return (
            <button
              key={id}
              className={
                'unit-hit fighter' +
                (chosen ? ' reticle' : '') +
                (acting === id ? ' acting' : '') +
                (beat?.attack === id ? ' strike' : '') +
                (hit ? ' impact' : '') +
                (beat?.defend === id ? ' guarding' : '')
              }
              aria-label={(deploying ? 'Inspect ' : 'Target ') + look.name}
              style={{
                left: pos.x - 32 + 'rem',
                top: pos.y - 58 + 'rem',
                zIndex: Math.round(pos.y),
                opacity: u.defeated ? 0.5 : 1,
              }}
              disabled={!!beat}
              onClick={() => (deploying ? inspect(id) : aim(id))}
            >
              <span
                className={(u.allied ? 'ally' : 'enemy') + (left ? ' facing-left' : ' facing-right')}
              >
                <Figure look={look} face={false} />
              </span>
              <i />
              <i />
              <i />
              <i />
            </button>
          )
        })
      )}
    </section>
  )
}

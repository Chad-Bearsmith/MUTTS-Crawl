import { arrangeZone } from '../formation.ts'
import { portraitOrPose } from '../art.ts'
import { type Look } from './cast.ts'
import type { Beat, Run } from './run.ts'
import { zones, roman } from './generate.ts'

export function Figure({
  look,
  face = true,
  frame = 0,
}: {
  look: Look
  face?: boolean
  frame?: number
}) {
  return (
    <img
      data-look={look.form.family}
      src={portraitOrPose(look, face, frame)}
      alt=""
      draggable={false}
      style={{
        filter: look.hue ? 'hue-rotate(' + look.hue + 'deg)' : undefined,
        transform: look.flip ? 'scaleX(-1)' : undefined,
      }}
    />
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
  log,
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
  log: () => void
  deploy: (zone: number) => void
  aim: (id: string) => void
}) {
  const c = beat?.combat ?? run.combat
  const { field } = c.state
  const goal = c.objectives.find((g) => g.status === 'open')
  const objective = goal && 'zone' in goal ? goal.zone : 0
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
        size: { width: 128, height: 128, airborne: run.cast[u.id].airborne },
      }))
    )
  })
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
            {(slots[i].size > 1 || objective === z || run.belfry?.mist === z) && (
              <small>
                {objective === z ? '◆ ' : ''}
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
          const miss = beat?.missed.includes(id)
          const chosen = target === id && !deploying
          return (
            <button
              key={id}
              className={
                'unit-hit fighter' +
                (chosen ? ' reticle' : '') +
                (acting === id ? ' acting' : '') +
                (beat?.attack === id ? ' strike' : '') +
                (hit ? ' impact' : '')
              }
              aria-label={(deploying ? 'Inspect ' : 'Target ') + look.name}
              style={{
                left: (pos.x - 32) / 3.7 + '%',
                top: (pos.y - 62) / 2.88 + '%',
                zIndex: Math.round(pos.y),
                opacity: u.defeated ? 0.5 : 1,
              }}
              disabled={!!beat}
              onClick={() => (deploying ? inspect(id) : aim(id))}
            >
              <span className={u.allied ? 'ally' : 'enemy'}>
                <Figure
                  look={look}
                  face={false}
                  frame={id === 'player' ? (beat?.attack === id ? 1 : beat?.defend === id ? 2 : 0) : 0}
                />
              </span>
              <i />
              <i />
              <i />
              <i />
              {miss && !hit && <strong>MISS</strong>}
              {!!hit && (
                <strong>
                  {hit < 0 ? '+' : ''}
                  {Math.abs(hit)}
                </strong>
              )}
            </button>
          )
        })
      )}
      <button className="ribbon" aria-label="Expand Battle Log" onClick={log}>
        <span aria-live="polite">
          {beat?.text ?? (deploying ? 'Choose a Combat Zone' : run.log.at(-1))}
        </span>
      </button>
    </section>
  )
}

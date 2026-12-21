import type { SourceIcon } from './Source.tsx'
import { useRef, type MouseEvent } from 'react'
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
// Transparent canvas margins are not targets. For a covered unit use its
// exposed pixels, the Zone banner or its portrait in the roster.
const masks = new WeakMap<HTMLImageElement, Uint8ClampedArray>()
function painted(img: HTMLImageElement, x: number, y: number, left: boolean) {
  if (!img.complete || !img.naturalWidth) return false
  const rect = img.getBoundingClientRect()
  // Invert the CSS landscape fallback before testing a mirrored frame.
  const rotated = document.documentElement.hasAttribute('data-rotated')
  const horizontal = (x - rect.left) / rect.width,
    vertical = (y - rect.top) / rect.height
  const px = Math.floor(128 * (rotated ? vertical : horizontal))
  const py = Math.floor(128 * (rotated ? 1 - horizontal : vertical))
  if (px < 0 || px >= 128 || py < 0 || py >= 128) return false
  let pixels = masks.get(img)
  if (!pixels) {
    const a = document.createElement('canvas')
    a.width = a.height = 128
    const g = a.getContext('2d')!
    g.drawImage(img, 0, 0)
    pixels = g.getImageData(0, 0, 128, 128).data
    masks.set(img, pixels)
  }
  return pixels[4 * (128 * py + (left ? 127 - px : px)) + 3] > 0
}
export function EncounterField({
  run,
  sourceIcon,
  beat,
  preview,
  acting,
  target,
  selected,
  inspect,
  inspectZone,
  deploy,
  aim,
}: {
  run: Run
  sourceIcon: SourceIcon
  beat?: Beat
  preview?: number
  acting: string
  target: string
  selected?: string[]
  inspect: (id: string) => void
  inspectZone: (zone: number) => void
  deploy: (zone: number) => void
  aim: (id: string) => void
}) {
  const canvas = useRef<HTMLElement>(null)
  function aimAt(e: MouseEvent<HTMLButtonElement>, id: string, zone: number) {
    if (e.detail === 0) return aim(id)
    const candidates = Array.from(canvas.current!.querySelectorAll<HTMLButtonElement>('.fighter')).sort(
      (a, b) => Number(b.style.zIndex) - Number(a.style.zIndex)
    )
    const found = candidates.find((b) =>
      painted(b.querySelector('img')!, e.clientX, e.clientY, b.dataset.left === 'true')
    )
    if (found) return aim(found.dataset.unit!)
    if (field.filter((u) => !u.removed && u.zone === zone).length > 1) return inspectZone(zone)
    aim(id)
  }
  const c = beat?.combat ?? run.combat
  const { field, environments } = c.state
  const sources = Object.entries(environments).filter(([, e]) => e.effects.length)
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
  const marked = beat?.facing.targets ?? selected ?? [target]
  const targets = pending?.targets ?? marked
  return (
    <section ref={canvas} className="field expedition" aria-label="Encounter Battlefield">
      <div className="scenery" aria-hidden="true" />
      <div className="columns">
        {zones.map((z, i) => (
          <button
            key={z}
            aria-label={'Combat Zone ' + roman[z]}
            className={
              slots[i].has(acting)
                ? 'actor-zone'
                : marked.some((id) => slots[i].has(id) || environments[id]?.zones.includes(z))
                  ? 'target-zone'
                  : ''
            }
            disabled={!!beat || (deploying ? !eligible.includes(z) : !slots[i].size)}
            aria-pressed={deploying ? preview === z : undefined}
            onClick={() => (deploying ? deploy(z) : inspectZone(z))}
          >
            <b>{roman[z]}</b>
            {slots[i].size > 1 && (
              <small
                className={sources.some(([, e]) => e.zones.includes(z)) ? 'beside-source' : undefined}
              >
                {slots[i].size}
              </small>
            )}
          </button>
        ))}
      </div>
      {zones.map((z) => {
        const here = sources.filter(([, e]) => e.zones.includes(z))
        return here.map(([id], i) => (
          <button
            key={z + '-' + id}
            className="source-mark"
            aria-label={'Inspect ' + id + ' · Zone ' + roman[z]}
            data-targeted={marked.includes(id)}
            style={{ left: (z - 1) * 68 + 34 - 12 * here.length + 24 * i + 'rem' }}
            onClick={() => inspect(id)}
          >
            {sourceIcon(id)}
          </button>
        ))
      })}
      {slots.flatMap((slot) =>
        Array.from(slot, ([id, pos]) => {
          const look = run.cast[id],
            u = field.find((a) => a.id === id)!
          const hit = beat?.changes[id]
          const left = facesLeft(u, field, positions, source, targets)

          const chosen = marked.includes(id) && !deploying
          return (
            <button
              key={id}
              data-left={left}
              data-unit={id}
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
                zIndex: Math.round(pos.y) + (chosen ? 280 : 0),
                opacity: u.defeated ? 0.5 : 1,
              }}
              disabled={!!beat}
              onClick={(e) => (deploying ? inspect(id) : aimAt(e, id, u.zone))}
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

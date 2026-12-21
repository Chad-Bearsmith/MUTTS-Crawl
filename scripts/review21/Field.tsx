import { useRef, type MouseEvent } from 'react'
import { arrangeZone, facesLeft } from '../../src/formation.ts'
import { roman, zones } from '../../src/encounters/generate.ts'
import { Figure } from '../../src/encounters/Field.tsx'
import type { Actor, Scene } from './types.ts'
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
type Props = {
  scene: Scene
  field: Actor[]
  source: string
  targets: string[]
  aim: (id: string) => void
  openZone: (z: number) => void
  turn: boolean
}
export function Field({ scene, field, source, targets, aim, openZone, turn }: Props) {
  const canvas = useRef<HTMLElement>(null)
  const rows = field.filter((u) => !u.removed && !u.defeated)
  const slots = new Map(
    zones.flatMap((z) => [
      ...arrangeZone(
        z,
        rows
          .filter((u) => u.zone === z)
          .map((u) => ({
            id: u.id,
            size: { width: 128, height: 128, airborne: !!scene.cast[u.id].form.airborne },
          }))
      ),
    ])
  )
  function hit(e: MouseEvent<HTMLButtonElement>, unit: Actor) {
    if (e.detail === 0) return aim(unit.id)
    const candidates = Array.from(canvas.current!.querySelectorAll<HTMLButtonElement>('.fighter')).sort(
      (a, b) => Number(b.style.zIndex) - Number(a.style.zIndex)
    )
    const found = candidates.find((b) =>
      painted(b.querySelector('img')!, e.clientX, e.clientY, b.dataset.left === 'true')
    )
    if (found) return aim(found.dataset.unit!)
    if (rows.filter((u) => u.zone === unit.zone).length > 1) openZone(unit.zone)
    else aim(unit.id)
  }
  return (
    <section className="field expedition" ref={canvas} aria-label="Combat Zones">
      <div className="scenery" aria-hidden="true" />
      <div className="columns">
        {zones.map((z) => {
          const set = rows.filter((u) => u.zone === z)
          return (
            <button
              key={z}
              aria-label={'Combat Zone ' + roman[z]}
              disabled={!set.length}
              onClick={() => openZone(z)}
              className={
                set.some((u) => targets.includes(u.id))
                  ? 'target-zone'
                  : set.some((u) => source === u.id)
                    ? 'actor-zone'
                    : ''
              }
            >
              <b>{roman[z]}</b>
              {set.length > 1 && <small>{set.length}</small>}
            </button>
          )
        })}
      </div>
      {rows.map((u, i) => {
        const pos = slots.get(u.id)!,
          left = facesLeft(u, rows, slots, source, targets)
        const chosen = targets.includes(u.id)
        return (
          <button
            key={u.id}
            className={
              'unit-hit fighter' + (u.id === source ? ' acting' : '') + (chosen ? ' reticle' : '')
            }
            aria-pressed={chosen}
            data-unit={u.id}
            data-left={left}
            aria-label={(turn ? 'Target ' : 'View ') + scene.cast[u.id].name}
            onClick={(e) => hit(e, u)}
            style={{
              left: pos.x - 32 + 'rem',
              top: pos.y - 58 + 'rem',
              zIndex: pos.y + (chosen ? 280 : 0) + i,
            }}
          >
            <span className={(u.allied ? 'ally' : 'enemy') + (left ? ' facing-left' : ' facing-right')}>
              <Figure look={scene.cast[u.id]} face={false} />
            </span>
            <i />
            <i />
            <i />
            <i />
          </button>
        )
      })}
    </section>
  )
}

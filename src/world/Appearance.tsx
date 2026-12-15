import { useState, useEffect, useRef } from 'react'
import { options, parts, presets, type Part } from './style.ts'
import { stepImage } from './dress.ts'
import { Figure } from '../encounters/Field.tsx'
import type { Screen } from '../journey/Services.tsx'

export function Appearance({ j, send }: Screen) {
  const [style, set] = useState(j.looks.player.style ?? presets.Rowan)
  const [keep, lock] = useState<Part[]>([])
  const [frame, pose] = useState(0)
  const look = { ...j.looks.player, style }
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    let step = 0
    const render = () => {
      ctx.clearRect(0, 0, 128, 32)
      for (let i = 0; i < 4; i++) {
        const img = stepImage(i, [0, 1, 0, 2][step % 4], style)
        if (img) ctx.drawImage(img, i * 32, 0)
      }
      step++
    }
    render()
    const timer = setInterval(render, 230)
    return () => clearInterval(timer)
  }, [style])
  return (
    <>
      <div className="fitting">
        <Figure look={look} />
        <Figure look={look} face={false} frame={frame} />
        <canvas ref={ref} width={128} height={32} />
      </div>
      <div className="picks">
        {['Standing', 'Attack', 'Defend'].map((name, i) => (
          <button key={name} aria-pressed={frame === i} onClick={() => pose(i)}>
            {name}
          </button>
        ))}
      </div>
      <h3>Choose a Preset</h3>
      <div className="picks">
        {Object.entries(presets).map(([name, s]) => (
          <button key={name} onClick={() => set(s)}>
            {name}
          </button>
        ))}
      </div>
      <h3>Customize</h3>
      {parts.map((k) => (
        <div key={k} className="fitting-part">
          <span>{k}</span>
          <select
            aria-label={k}
            value={style[k]}
            onChange={(e) => set({ ...style, [k]: Number(e.target.value) })}
          >
            {options[k].map((name, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
          <button
            aria-pressed={keep.includes(k)}
            onClick={() => lock(keep.includes(k) ? keep.filter((v) => v !== k) : [...keep, k])}
          >
            Keep {k[0].toUpperCase() + k.slice(1)}
          </button>
        </div>
      ))}
      <button
        onClick={() => {
          const next = { ...style }
          for (const k of parts)
            if (!keep.includes(k))
              next[k] = crypto.getRandomValues(new Uint32Array(1))[0] % options[k].length
          set(next)
        }}
      >
        Randomize
      </button>
      <button className="gold" onClick={() => send({ type: 'dress', style })}>
        Save Appearance
      </button>
      <p>Keep protects a part when randomizing. Appearance has no effect on Skills.</p>
    </>
  )
}

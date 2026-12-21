import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import '@fontsource/jersey-10/latin-400.css'
import '@fontsource/nunito-sans/latin-700.css'
import '../../../src/style.css'
import '../../../src/bellwater.css'
import { Frame, Label } from '../../../src/journey/Art.tsx'
import { Encounters } from '../../../src/encounters/Encounters.tsx'
import '../../../src/journey/journey.css'
import '../../../src/journey/play.css'
import { roman } from '../../../src/encounters/generate.ts'
import { examples, scene } from './scenes.mjs'
import './review.css'

const marks = ['EZ', 'i', '?'] as const

function Review() {
  const [mark, setMark] = useState<(typeof marks)[number]>('EZ')
  const [id, change] = useState('signal')
  const [layout, setLayout] = useState('24')
  const [mode, setMode] = useState('turn')
  const [revision, refresh] = useState(0)
  const [run, update] = useState(() => scene(id, layout))
  const source = examples[id]
  function reset(key = id, pattern = layout, m = mode) {
    change(key)
    setMode(m)
    setLayout(pattern)
    refresh((n) => n + 1)
    update(scene(key, pattern, m))
  }
  const resetScene = () => reset()
  return (
    <>
      <div className="game-window">
        <Frame theme={source.place.replaceAll(' ', '-')}>
          <Encounters
            key={revision}
            sourceIcon={() => (
              <span className="zone-letter" aria-hidden="true">
                <Label big={mark !== 'EZ'} max={16}>
                  {mark}
                </Label>
              </span>
            )}
            audio={false}
            toggle={() => {}}
            link={{
              run,
              change: update,
              confirmResults: true,
              reviewed: (review) => update((s) => ({ ...s, review })),
              suspended: false,
              saved: false,
              earnings: 0,
              pay: 0,
              flee: resetScene,
              finish: resetScene,
              fleeTo: 'Review',
              tools: <button onClick={resetScene}>Restart encounter</button>,
            }}
          />
        </Frame>
      </div>
      <section className="controls">
        <div className="eyebrow">MUTTS CRAWL &nbsp; / &nbsp; BUILD REVIEW 31F</div>
        <div className="review-actions">
          <div role="group" aria-label="Marker" className="marker-choice">
            {marks.map((letter) => (
              <button key={letter} aria-pressed={mark === letter} onClick={() => setMark(letter)}>
                {letter}
              </button>
            ))}
          </div>
          <select
            aria-label="Source"
            value={id}
            onChange={(e) =>
              reset(
                e.target.value,
                examples[e.target.value].layouts.reduce((a, b) => (b.length >= a.length ? b : a)),
                mode === 'enemy' ? 'turn' : mode
              )
            }
          >
            {[...new Set(Object.values(examples).map((s) => s.place))].map((p) => (
              <optgroup key={p} label={p}>
                {Object.values(examples)
                  .filter((s) => s.place === p)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <select
            aria-label="Layout"
            value={layout}
            onChange={(e) => reset(id, e.target.value, mode === 'enemy' ? 'turn' : mode)}
          >
            {source.layouts.map((p) => (
              <option key={p} value={p}>
                {p ? [...p].map((z) => roman[+z]).join(' + ') : 'Clear'}
              </option>
            ))}
          </select>
          <select
            aria-label="Timing"
            value={mode}
            onChange={(e) =>
              e.target.value === 'enemy'
                ? reset('haul', '2', 'enemy')
                : reset(id, layout, e.target.value)
            }
          >
            <option value="turn">Combat</option>
            <option value="deploy">Deployment</option>
            <option value="delay">Delayed choice</option>
            <option value="crowd">Group encounter</option>
            <option value="enemy">Enemy example</option>
          </select>
          <button onClick={resetScene}>Restart</button>
        </div>
        <h1>
          {source.place}
          {source.title !== source.place ? ' · ' + source.title : ''}
        </h1>
        <p>
          {mode === 'enemy'
            ? 'This replay starts on an Enemy action in Zone II. Inspect Haul Chain, then choose Continue to see what changes.'
            : mode === 'deploy'
              ? 'Inspect a marker and close its details to return to the same deployment.'
              : mode === 'crowd'
                ? 'Inspect the terrain during a Reaction. Close the details to resume the same prompt.'
                : id === 'clear'
                  ? 'Clear ground has no markers.'
                  : source.interactable
                    ? 'Inspect a marker below a banner. With Unweave selected, choose Target, then Use. Choose an effect or skip removal.'
                    : 'Select a marker to inspect its effects. This source cannot be targeted.'}
        </p>
        <p>
          {mode === 'enemy'
            ? 'In this example the Enemies carry Unweave.'
            : mode === 'crowd'
              ? 'This group uses ordinary generated Skills.'
              : mode === 'delay'
                ? 'Aftertone can hold a roll and choose its target later.'
                : 'Unweave is sample equipment for this review.'}{' '}
          These encounters use the combat engine. They do not save or change your Journey.
        </p>
      </section>
    </>
  )
}
function align() {
  const root = document.documentElement,
    dpr = devicePixelRatio
  const scale = Math.max(1, Math.floor(Math.min((innerWidth * dpr) / 960, (innerHeight * dpr) / 540)))
  const unit = scale / dpr
  root.style.setProperty('--game-scale', String(unit))
  root.style.setProperty('--w', 960 * unit + 'px')
  root.style.setProperty('--h', 540 * unit + 'px')
  root.style.setProperty(
    '--game-left',
    Math.max(0, Math.floor((innerWidth * dpr - 960 * scale) / 2) / dpr) - scrollX + 'px'
  )
  root.style.setProperty('--game-top', -scrollY + 'px')
}
addEventListener('resize', align)
addEventListener('scroll', align)
align()
createRoot(document.getElementById('root')!).render(<Review />)

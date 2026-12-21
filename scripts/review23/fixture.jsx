// Headless integration fixture. Never included by the Journey entry point.
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { Display } from '../../src/Display.tsx'
import { Frame } from '../../src/journey/Art.tsx'
import { Encounters } from '../../src/encounters/Encounters.tsx'
import { scenes, setup } from '../review21/scenes.mjs'
function Battle() {
  const [run, change] = useState(() => setup(scenes[+location.hash.slice(1)]))
  return (
    <Display>
      <Frame>
        <Encounters
          audio={false}
          toggle={() => {}}
          link={{
            run,
            change,
            confirmResults: true,
            saved: true,
            pay: 10,
            earnings: 0,
            reviewed: () => {},
          }}
        />
      </Frame>
    </Display>
  )
}
createRoot(document.getElementById('root')).render(<Battle />)

import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import '@fontsource/jersey-10/latin-400.css'
import '@fontsource/nunito-sans/latin-700.css'
import './style.css'
import './bellwater.css'
import { JourneyView } from './journey/View.tsx'
import { Display } from './Display.tsx'

export function App() {
  const [audio, toggle] = useState(() => {
    try {
      return localStorage.getItem('sound') !== 'off'
    } catch {
      return true
    }
  })
  return (
    <Display>
      <JourneyView
        audio={audio}
        toggle={(enabled) => {
          toggle(enabled)
          try {
            localStorage.setItem('sound', enabled ? 'on' : 'off')
          } catch {
            /* Session only. */
          }
        }}
      />
    </Display>
  )
}

createRoot(document.getElementById('root')!).render(<App />)

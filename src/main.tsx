import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import '@fontsource/jersey-10/latin-400.css'
import '@fontsource/nunito-sans/latin-700.css'
import './style.css'
import './bellwater.css'
import { JourneyView } from './journey/View.tsx'
import { Display } from './Display.tsx'

export function App() {
  const [update, ready] = useState<ServiceWorker>()
  const [warning, warn] = useState('')
  const [audio, toggle] = useState(() => {
    try {
      return localStorage.getItem('sound') !== 'off'
    } catch {
      return true
    }
  })
  useEffect(() => {
    if (location.protocol === 'file:' || !import.meta.env.PROD || !('serviceWorker' in navigator)) return
    navigator.serviceWorker
      .register(import.meta.env.BASE_URL + 'sw.js')
      .then((reg) => {
        if (reg.waiting) ready(reg.waiting)
        reg.onupdatefound = () => {
          const w = reg.installing!
          w.onstatechange = () => {
            if (w.state === 'installed' && navigator.serviceWorker.controller) ready(w)
          }
        }
      })
      .catch(() => warn('Offline caching unavailable in this browser.'))
  }, [])

  function activateUpdate() {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true })
    update?.postMessage('activate')
  }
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
        update={update ? activateUpdate : undefined}
      />
      {warning && <p role="alert">{warning}</p>}
    </Display>
  )
}

createRoot(document.getElementById('root')!).render(<App />)

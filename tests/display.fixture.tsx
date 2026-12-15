// In-memory geometry probe only. Never import the Journey or a gameplay entry here.
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Display } from '../src/Display.tsx'
function Probe() {
  const [count, set] = useState(0)
  useEffect(() => {
    const onKey = () => set((n) => n + 1)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <main>
      <section className="field">
        <div className="columns">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} />
          ))}
        </div>
      </section>
      <aside>{count}</aside>
    </main>
  )
}
createRoot(document.getElementById('probe')!).render(
  <Display>
    <Probe />
  </Display>
)

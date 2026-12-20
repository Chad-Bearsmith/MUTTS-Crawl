import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Modal } from './Modal.tsx'
import { Label } from './journey/Art.tsx'

type InstallRequest = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function appWindow() {
  // A phone browser entering DOM fullscreen is still an installable tab.
  return (
    (navigator as Navigator & { standalone?: boolean }).standalone ||
    matchMedia('(display-mode: standalone)').matches ||
    matchMedia('(display-mode: minimal-ui)').matches ||
    (!document.fullscreenElement && matchMedia('(display-mode: fullscreen)').matches)
  )
}
function appleBrowser() {
  return (
    (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) &&
    /Safari\//.test(navigator.userAgent)
  )
}

// Keep the browser's one-shot event while Settings is closed.
export function useInstallGame() {
  const [request, offer] = useState<InstallRequest>()
  const [installed, markInstalled] = useState(appWindow)
  const [help, show] = useState(false)
  useLayoutEffect(() => {
    function before(event: Event) {
      event.preventDefault()
      offer(event as InstallRequest)
    }
    function done() {
      offer(undefined)
      markInstalled(true)
      show(false)
    }
    window.addEventListener('beforeinstallprompt', before)
    window.addEventListener('appinstalled', done)
    return () => {
      window.removeEventListener('beforeinstallprompt', before)
      window.removeEventListener('appinstalled', done)
    }
  }, [])
  if (installed || (!request && !appleBrowser())) return null
  async function install() {
    if (!request) {
      show(true)
      return
    }
    offer(undefined)
    try {
      await request.prompt()
      if ((await request.userChoice).outcome === 'accepted') markInstalled(true)
    } catch {
      // A revoked or dismissed request cannot be reused. Wait for a fresh event.
    }
  }
  return (
    <>
      <button className="install-game" onClick={install}>
        <Label big>Install Game</Label>
      </button>
      {help && (
        <Modal title="Install Game" close={() => show(false)}>
          <p>
            Open MUTTS Crawl in Safari. Tap <b>Share</b>, then <b>Add to Home Screen</b>.
          </p>
          <p>
            If you see <b>Open as Web App</b>, turn it on. Tap <b>Add</b>.
          </p>
        </Modal>
      )}
    </>
  )
}

// A title menu with no open panel is the only live reload point. In
// particular, character creation and the save picker have no Journey yet.
export function useGameUpdates(atTitle: boolean) {
  const [unavailable, warn] = useState(false)
  const safe = useRef(false)
  const check = useRef<() => void>(() => {})
  useLayoutEffect(() => {
    safe.current = atTitle
    if (atTitle) check.current()
    return () => {
      safe.current = false
    }
  }, [atTitle])

  useEffect(() => {
    if (!import.meta.env.PROD || location.protocol === 'file:' || !('serviceWorker' in navigator)) return
    const workers = navigator.serviceWorker
    let current = workers.controller
    let registration: ServiceWorkerRegistration | undefined
    let reload = false
    let disposed = false
    let lastCheck = Date.now()
    const events = new AbortController()
    const { signal } = events
    function activate() {
      if (disposed || !safe.current || document.hidden) return
      if (reload) {
        disposed = true
        location.reload()
      } else if (workers.controller) {
        registration?.waiting?.postMessage('title-ready')
      }
    }
    function controllerChanged() {
      // First install claims the already-current page. Never reload it.
      if (current && workers.controller && workers.controller !== current) reload = true
      current = workers.controller
      activate()
    }
    function installing() {
      const next = registration?.installing
      if (!next) return
      next.addEventListener(
        'statechange',
        () => {
          if (next.state === 'installed') activate()
        },
        { signal }
      )
    }
    function resume() {
      if (document.hidden || disposed) return
      activate()
      if (
        !registration ||
        registration.installing ||
        registration.waiting ||
        !navigator.onLine ||
        Date.now() - lastCheck < 60000
      )
        return
      lastCheck = Date.now()
      void registration.update().catch(() => {
        /* Keep the last complete offline build. */
      })
    }
    function online() {
      lastCheck = 0
      resume()
    }
    check.current = resume
    workers.addEventListener('controllerchange', controllerChanged, { signal })
    document.addEventListener('visibilitychange', resume, { signal })
    window.addEventListener('focus', resume, { signal })
    window.addEventListener('online', online, { signal })
    window.addEventListener('pageshow', resume, { signal })
    void workers
      .register(import.meta.env.BASE_URL + 'sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        if (disposed) return
        registration = reg
        reg.addEventListener('updatefound', installing, { signal })
        installing()
        activate()
      })
      .catch(() => {
        if (!disposed) warn(true)
      })
    return () => {
      disposed = true
      events.abort()
      check.current = () => {}
    }
  }, [])
  return unavailable
}

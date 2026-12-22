import { useRef, useState } from 'react'

async function enterFullscreen() {
  await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
}

export function appWindow() {
  // A phone browser entering DOM fullscreen is still an installable tab.
  return (
    (navigator as Navigator & { standalone?: boolean }).standalone ||
    matchMedia('(display-mode: standalone)').matches ||
    matchMedia('(display-mode: minimal-ui)').matches ||
    (!document.fullscreenElement && matchMedia('(display-mode: fullscreen)').matches)
  )
}

export function mobileDisplay() {
  return (
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
    (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600)
  )
}

// The browser owns fullscreen and may exit it on app switch. Reacquire only
// on a real interaction, when the Fullscreen API has transient activation.
export function followMobileFullscreen(onEntered: () => void) {
  if (!mobileDisplay()) return
  let active = true
  let pending = false
  let retryAt = 0
  function activate(event: MouseEvent | KeyboardEvent) {
    if (
      !event.isTrusted ||
      // The native install prompt needs this same user activation.
      (event.target instanceof Element && !!event.target.closest('.install-game')) ||
      ('key' in event && (event.key === 'Escape' || event.repeat)) ||
      pending ||
      performance.now() < retryAt ||
      !document.fullscreenEnabled ||
      document.fullscreenElement ||
      matchMedia('(display-mode: fullscreen)').matches
    )
      return
    pending = true
    void enterFullscreen()
      .then(() => {
        // The next system overlay can resize the viewport before the
        // browser delivers fullscreenchange. Save the initial fit now.
        if (active) onEntered()
      })
      .catch(() => {
        // Don't repeatedly request permission on every button after denial.
        retryAt = performance.now() + 30000
      })
      .finally(() => {
        pending = false
      })
  }
  function resume() {
    if (!document.hidden) retryAt = 0
  }
  document.addEventListener('click', activate, true)
  document.addEventListener('keydown', activate, true)
  document.addEventListener('visibilitychange', resume)
  return () => {
    active = false
    document.removeEventListener('click', activate, true)
    document.removeEventListener('keydown', activate, true)
    document.removeEventListener('visibilitychange', resume)
  }
}

// A desktop standalone launch tries once, then respects the desktop toggle.
export function useTitleFullscreen() {
  const firstChoice = useRef(true)
  return () => {
    if (!firstChoice.current) return
    firstChoice.current = false
    if (
      !document.fullscreenEnabled ||
      document.fullscreenElement ||
      matchMedia('(display-mode: fullscreen)').matches
    )
      return

    const installed = matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches
    if (!mobileDisplay() && installed) {
      // Request within the activating click. Navigation also works if denied.
      void enterFullscreen().catch(() => {})
    }
  }
}

export function FullscreenToggle() {
  const [failed, setFailed] = useState(false)
  if (mobileDisplay() || !document.fullscreenEnabled) return null
  async function toggle() {
    setFailed(false)
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await enterFullscreen()
    } catch {
      setFailed(true)
    }
  }
  return (
    <>
      <button className="toggle-fullscreen" onClick={toggle}>
        Toggle Fullscreen
      </button>
      {failed && <p role="status">Fullscreen unavailable.</p>}
    </>
  )
}

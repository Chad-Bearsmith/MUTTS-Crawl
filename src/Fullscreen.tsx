import { useRef, useState } from 'react'

async function enterFullscreen() {
  await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
}

// Keep this in the Journey view, which survives opening menus, returning to
// the title, and rotating the device. Exiting or declining lasts for this launch.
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

    const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600
    const installed = matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches
    if (phone || installed) {
      // Request within the activating click. Navigation also works if denied.
      void enterFullscreen().catch(() => {})
    }
  }
}

export function FullscreenToggle() {
  const [failed, setFailed] = useState(false)
  if (!document.fullscreenEnabled) return null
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

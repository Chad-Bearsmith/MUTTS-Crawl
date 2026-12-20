import { Activity, useLayoutEffect, useState, type ReactNode } from 'react'
import { followMobileFullscreen, mobileDisplay } from './Fullscreen.tsx'
import { fitScreen } from './pixels.ts'

// Browsers may reserve orientation locking for installed or fullscreen apps.
// In every mode the measured viewport is authoritative.
async function lockLandscape() {
  const orientation = screen.orientation as ScreenOrientation & {
    lock?: (mode: 'landscape') => Promise<void>
  }
  try {
    await orientation?.lock?.('landscape')
  } catch {
    // The mobile renderer keeps the landscape canvas oriented itself.
  }
}
export function Display({ children }: { children: ReactNode }) {
  const [frame, set] = useState<ReturnType<typeof fitScreen>>()
  useLayoutEffect(() => {
    const root = document.documentElement
    const mobile = mobileDisplay()
    const stopFullscreen = followMobileFullscreen()
    let resolution: MediaQueryList
    function measure() {
      const viewport = window.visualViewport
      const dpr = window.devicePixelRatio * (viewport?.scale ?? 1)
      const style = getComputedStyle(document.body)
      const width = viewport?.width ?? innerWidth
      const height = viewport?.height ?? innerHeight
      const rotated = mobile && width < height
      const insets = {
        left: parseFloat(style.paddingLeft),
        right: parseFloat(style.paddingRight),
        top: parseFloat(style.paddingTop),
        bottom: parseFloat(style.paddingBottom),
      }
      // Clockwise quarter-turn about the top left. Map the safe area into
      // landscape first so the fit and every anchor stay on physical pixels.
      const next = rotated
        ? fitScreen(height, width, dpr, {
            left: insets.top,
            top: insets.right,
            right: insets.bottom,
            bottom: insets.left,
          })
        : fitScreen(width, height, dpr, insets)
      if (!next.blocked) {
        // Lay out once at native resolution. A fractional rem would snap
        // adjacent images to different CSS pixels before the device scale.
        const x = rotated ? Math.floor(width * dpr) - next.top : next.left
        const y = rotated ? next.left : next.top
        root.toggleAttribute('data-rotated', rotated)
        root.style.setProperty('--game-scale', String(next.scale / dpr))
        root.style.setProperty('--game-left', x / dpr + (viewport?.offsetLeft ?? 0) + 'px')
        root.style.setProperty('--game-top', y / dpr + (viewport?.offsetTop ?? 0) + 'px')
      }
      set(next)
      resolution?.removeEventListener('change', measure)
      resolution = matchMedia('(resolution: ' + devicePixelRatio + 'dppx)')
      resolution.addEventListener('change', measure)
    }
    function fullscreenChanged() {
      if (document.hidden) return
      // Recheck safe insets even when the transition doesn't resize the window.
      measure()
      void lockLandscape()
    }
    measure()
    void lockLandscape()
    document.addEventListener('fullscreenchange', fullscreenChanged)
    document.addEventListener('visibilitychange', fullscreenChanged)
    window.addEventListener('pageshow', fullscreenChanged)
    window.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('scroll', measure)
    return () => {
      stopFullscreen?.()
      root.removeAttribute('data-rotated')
      document.removeEventListener('fullscreenchange', fullscreenChanged)
      document.removeEventListener('visibilitychange', fullscreenChanged)
      window.removeEventListener('pageshow', fullscreenChanged)
      window.removeEventListener('resize', measure)
      window.visualViewport?.removeEventListener('resize', measure)
      window.visualViewport?.removeEventListener('scroll', measure)
      resolution.removeEventListener('change', measure)
      for (const prop of ['--game-scale', '--game-left', '--game-top']) root.style.removeProperty(prop)
    }
  }, [])
  if (!frame) return null
  // Activity disconnects input, dialogs and simulation effects but retains component state.
  return (
    <>
      {frame.blocked && (
        <p role="status" className="display-message">
          {frame.blocked === 'portrait'
            ? 'Rotate your device to landscape.'
            : 'Enlarge the window to fit 960 × 540 pixels.'}
        </p>
      )}
      <Activity mode={frame.blocked ? 'hidden' : 'visible'}>
        <div className="game-window">{children}</div>
      </Activity>
    </>
  )
}

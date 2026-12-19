import { Activity, useLayoutEffect, useState, type ReactNode } from 'react'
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
    // The rotation prompt remains available when the platform declines.
  }
}
export function Display({ children }: { children: ReactNode }) {
  const [frame, set] = useState<ReturnType<typeof fitScreen>>()
  useLayoutEffect(() => {
    const root = document.documentElement
    let resolution: MediaQueryList
    function measure() {
      const viewport = window.visualViewport
      const dpr = window.devicePixelRatio * (viewport?.scale ?? 1)
      const style = getComputedStyle(document.body)
      const next = fitScreen(viewport?.width ?? innerWidth, viewport?.height ?? innerHeight, dpr, {
        left: parseFloat(style.paddingLeft),
        right: parseFloat(style.paddingRight),
        top: parseFloat(style.paddingTop),
        bottom: parseFloat(style.paddingBottom),
      })
      if (!next.blocked) {
        // Lay out once at native resolution. A fractional rem would snap
        // adjacent images to different CSS pixels before the device scale.
        root.style.setProperty('--game-scale', String(next.scale / dpr))
        root.style.setProperty('--game-left', next.left / dpr + (viewport?.offsetLeft ?? 0) + 'px')
        root.style.setProperty('--game-top', next.top / dpr + (viewport?.offsetTop ?? 0) + 'px')
      }
      set(next)
      resolution?.removeEventListener('change', measure)
      resolution = matchMedia('(resolution: ' + devicePixelRatio + 'dppx)')
      resolution.addEventListener('change', measure)
    }
    function fullscreenChanged() {
      // Recheck safe insets even when the transition doesn't resize the window.
      measure()
      void lockLandscape()
    }
    measure()
    void lockLandscape()
    document.addEventListener('fullscreenchange', fullscreenChanged)
    window.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('scroll', measure)
    return () => {
      document.removeEventListener('fullscreenchange', fullscreenChanged)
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

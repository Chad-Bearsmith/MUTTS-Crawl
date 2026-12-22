import { Activity, useLayoutEffect, useState, type ReactNode } from 'react'
import { appWindow, followMobileFullscreen, mobileDisplay } from './Fullscreen.tsx'
import { fitScreen } from './pixels.ts'

// Browsers may reserve orientation locking for installed or fullscreen apps.
// An unavailable lock falls back to the rotated landscape canvas below.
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
// Installed Android apps can lose a status strip and a navigation strip
// from the layout viewport itself. Retain only a frame we actually fitted
// on this screen. Never infer a larger initial scale from screen dimensions.
type AppFrame = {
  width: number
  height: number
  screenX: number
  screenY: number
  left: number
  top: number
  orientation: number
  rotated: boolean
  dpr: number
}

function underSystemBars(frame: AppFrame, width: number, height: number, dpr: number) {
  // Bound the allowance to one system bar per axis in CSS pixels. A split
  // window or keyboard that changes the layout more needs its own fit.
  const limit = 64
  return (
    dpr === frame.dpr &&
    frame.orientation === screen.orientation?.angle &&
    frame.rotated === width < height &&
    width <= frame.width &&
    height <= frame.height &&
    frame.width - width <= limit &&
    frame.height - height <= limit &&
    Math.abs(screen.width - frame.width) <= limit &&
    Math.abs(screen.height - frame.height) <= limit
  )
}

export function Display({ children }: { children: ReactNode }) {
  const [frame, set] = useState<ReturnType<typeof fitScreen>>()
  useLayoutEffect(() => {
    const root = document.documentElement
    const mobile = mobileDisplay()
    // A toolbar resizes the visual viewport many times on its way in or
    // out. Measure the stable CSS viewport instead. In a browser tab use
    // the space available with bars showing. Fullscreen gets the whole area.
    const bounds = mobile && CSS.supports('height: 100svh') ? document.createElement('div') : null
    if (bounds) {
      bounds.className = 'mobile-bounds'
      document.body.append(bounds)
    }
    const full = matchMedia('(display-mode: fullscreen)')
    const installed = mobile && appWindow()
    let appFrame: AppFrame | undefined
    function place(left: number, top: number) {
      root.style.setProperty('--game-left', left + 'px')
      root.style.setProperty('--game-top', top + 'px')
    }
    let layout = ''
    let resolution: MediaQueryList
    function measure() {
      if (document.hidden && appFrame) return
      const viewport = window.visualViewport
      const zoom = viewport?.scale ?? 1
      const dpr = window.devicePixelRatio * zoom
      const stable = bounds && zoom === 1
      const box = stable ? bounds.getBoundingClientRect() : null
      const width = box?.width ?? viewport?.width ?? innerWidth
      const height = box?.height ?? viewport?.height ?? innerHeight
      const immersive = stable && (installed || full.matches || !!document.fullscreenElement)
      if (immersive && appFrame && underSystemBars(appFrame, width, height, dpr)) {
        // The OS can move the window as well as resize it. Keep the image
        // and touch coordinates in physical screen space through every step.
        const dx = Math.min(appFrame.width - width, Math.max(0, window.screenX - appFrame.screenX))
        const dy = Math.min(appFrame.height - height, Math.max(0, window.screenY - appFrame.screenY))
        place((appFrame.left - Math.round(dx * dpr)) / dpr, (appFrame.top - Math.round(dy * dpr)) / dpr)
        return
      }
      appFrame = undefined
      // Ignore transient offsets and system-bar insets for an unchanged
      // layout. Re-read the safe area on rotation (including a 180° turn),
      // display-mode changes, real resizes and density changes.
      if (stable) {
        const key = [
          width,
          height,
          dpr,
          screen.orientation?.angle,
          !!document.fullscreenElement,
          full.matches,
          immersive,
        ].join('/')
        if (key === layout) return
        layout = key
      } else layout = ''
      const style = getComputedStyle(document.body)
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
        if (immersive) {
          appFrame = {
            width,
            height,
            screenX: window.screenX,
            screenY: window.screenY,
            left: x,
            top: y,
            orientation: screen.orientation?.angle,
            rotated,
            dpr,
          }
        }
        place(
          x / dpr + (stable ? 0 : (viewport?.offsetLeft ?? 0)),
          y / dpr + (stable ? 0 : (viewport?.offsetTop ?? 0))
        )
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
    const stopFullscreen = followMobileFullscreen(measure)
    measure()
    void lockLandscape()
    const observer = bounds ? new ResizeObserver(measure) : undefined
    if (bounds) observer?.observe(bounds)
    full.addEventListener('change', measure)
    screen.orientation?.addEventListener('change', measure)
    document.addEventListener('fullscreenchange', fullscreenChanged)
    document.addEventListener('visibilitychange', fullscreenChanged)
    window.addEventListener('pageshow', fullscreenChanged)
    window.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('scroll', measure)
    return () => {
      stopFullscreen?.()
      observer?.disconnect()
      bounds?.remove()
      full.removeEventListener('change', measure)
      screen.orientation?.removeEventListener('change', measure)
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

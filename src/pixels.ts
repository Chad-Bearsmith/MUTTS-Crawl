// Native authoring cells in square pixels. Display slots and packed sheet sizes
// are separate. See docs/ASSETS.md for anchors.
// Landscape art targets. The framebuffer uses two pixels per logical unit.
export const nativePixels = {
  screen: [960, 540],
  sidePanel: [280, 540],
  zone: [136, 540],
  icon: [16, 16],
  tile: [64, 64],
  step: [8, 8],
  walker: [128, 128],
  battle: [128, 128],
  portrait: [64, 64],
  impact: [96, 96],
  battlefield: [680, 540],
  location: [680, 540],
  launcher: [48, 48],
} as const

export const density = 2
export const fieldWidth = nativePixels.battlefield[0] / density
export const fieldHeight = nativePixels.battlefield[1] / density
export const zoneWidth = nativePixels.zone[0] / density

// Portrait frames use native pixels. Anchor the art to the opening, independent
// of the shape of the subject and of the UI panel's decorative border.
export const portraitPanelX = nativePixels.battlefield[0] + 18

export function portraitBox(kind: 'compact' | 'detail', x: number, y: number) {
  const inset = kind === 'compact' ? 4 : 8
  const [size] = nativePixels.portrait
  const side = size + 2 * inset
  if (!Number.isInteger(x) || !Number.isInteger(y)) throw Error('Use whole portrait coordinates')
  return { x, y, side, inset, left: x + inset, top: y + inset, size }
}

// Round the usable bounds inward and the origin to a whole device pixel.
// A smaller viewport must pause instead of dropping below native resolution.
export function fitScreen(
  width: number,
  height: number,
  dpr: number,
  insets = { left: 0, right: 0, top: 0, bottom: 0 }
) {
  if (width <= height) return { blocked: 'portrait' } as const
  const x = Math.ceil(insets.left * dpr),
    y = Math.ceil(insets.top * dpr)
  const w = Math.floor((width - insets.right) * dpr) - x
  const h = Math.floor((height - insets.bottom) * dpr) - y
  const [baseW, baseH] = nativePixels.screen
  const scale = Math.floor(Math.min(w / baseW, h / baseH))
  if (!Number.isFinite(scale) || scale < 1) return { blocked: 'size' } as const
  return {
    blocked: null,
    scale,
    left: x + Math.floor((w - baseW * scale) / 2),
    top: y + Math.floor((h - baseH * scale) / 2),
    unit: (density * scale) / dpr,
  } as const
}

export function tileOffset(
  px: number,
  py: number,
  box: { left: number; top: number; width: number; height: number }
) {
  const x =
    (((px - box.left) * fieldWidth) / box.width - fieldWidth / 2) / (nativePixels.tile[0] / density)
  const y =
    (((py - box.top) * fieldHeight) / box.height - fieldHeight / 2) / (nativePixels.tile[1] / density)
  return { x: Math.round(x) || 0, y: Math.round(y) || 0 }
}

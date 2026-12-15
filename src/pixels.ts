// Native authoring cells in square pixels. Display slots and packed sheet sizes
// are separate. See docs/ASSETS.md for anchors.
// Landscape art targets. The framebuffer uses two pixels per logical unit.
export const nativePixels = {
  screen: [960, 540],
  sidePanel: [280, 540],
  zone: [136, 540],
  icon: [16, 16],
  tile: [16, 16],
  walker: [32, 32],
  battle: [128, 128],
  portrait: [64, 64],
  impact: [96, 96],
  battlefield: [680, 540],
  location: [480, 270],
  launcher: [48, 48],
} as const

// Rebuild review renderer. Keep art and preview controls outside the application.
import { portraitBox, portraitPanelX } from '../../src/pixels.ts'
import { cssColor, panelPalette, type PanelTheme } from './palette.ts'
import type { Identity } from '../../src/journey/journey.ts'

export { actionColors, cssColor, panelPalette, statusColors } from './palette.ts'

// 04d roster origins. Later sheets carry their own origins in their frame indexes.
export const sourceGridOrigins = {
  Rowan: [34, 15],
  'design-02': [32, 14],
  'design-03': [34, 14],
  'design-04': [31, 14],
  'design-05': [31, 14],
  'design-06': [33, 14],
  'design-07': [34, 14],
  'design-08': [33, 14],
} as const

export type PortraitTheme = PanelTheme
const enemyColors = ['#c85647', '#482439', '#5d2d3c'] as const

export function panelJewels(theme: PortraitTheme) {
  const [shadow, light] = panelPalette(theme).jewels
  return [cssColor(shadow), cssColor(light)] as const
}

export function portraitColors(theme: PortraitTheme, enemy = false) {
  const { jewels, backing } = panelPalette(theme)
  return enemy
    ? enemyColors
    : ([cssColor(jewels[0]), cssColor(backing[0]), cssColor(backing[1])] as const)
}

// The 80 px brass detail frame uses a single flat backing.
export function detailBacking(theme: PortraitTheme) {
  return theme === 'Riverside-Plaza' ? '#294356' : portraitColors(theme)[2]
}

type PlayerArt = { stance: CanvasImageSource; portraitOrigin: readonly [number, number] }

// The Wealth header follows the selected player, independent of the resident
// assigned to Market, Fusion or Personal Flaws.
export function drawServicePortrait(
  ctx: CanvasRenderingContext2D,
  identity: Pick<Identity, 'model'>,
  roster: ReadonlyMap<string, PlayerArt>,
  theme: PortraitTheme
) {
  const player = roster.get(identity.model)
  if (!player) throw Error('Missing player art for ' + identity.model)
  const [sx, sy] = player.portraitOrigin
  drawCompactPortrait(ctx, player.stance, 63, theme, { sx, sy })
}

const highlights = ['#160e20', '#582833', '#955039', '#c07a42', '#f4b756', '#ffdf87']
const shade = ['#160e20', '#422131', '#6a3842', '#97524a', '#c47959', '#e8a469']
const corners = ['.00000', '045432', '031...', '032...', '031...', '02....']

// The backing and corner accents follow the Party card. Draw them first so
// no decoration can hide a source pixel, even for edge-to-edge subjects.
export function drawCompactPortrait(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  y: number,
  theme: PortraitTheme,
  { x = portraitPanelX, sx = 0, sy = 0, mirror = false, enemy = false } = {}
) {
  const box = portraitBox('compact', x, y)
  const [line, dark, light] = portraitColors(theme, enemy)
  const side = box.side / 2
  const unit = box.inset / 2
  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.translate(x, y)
  const rect = (i: number, j: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color
    ctx.fillRect(i * unit, j * unit, w * unit, h * unit)
  }
  for (const [i, color] of ['#160e20', line].entries()) {
    const s = side - 2 * i
    for (let j = 0; j < s; j++) {
      const cut = Math.max(0, 2 - Math.min(j, s - 1 - j))
      rect(i + cut, i + j, s - 2 * cut, 1, color)
    }
  }
  rect(2, 2, 32, 32, dark)
  for (let j = 0; j < 32; j++) {
    rect(2, 2 + j, j < 9 ? 4 : j < 13 ? 8 : j < 15 ? 13 : j < 22 ? 24 : 32, 1, light)
  }
  for (const [j, row] of corners.entries()) {
    for (const [i, key] of [...row].entries()) {
      if (key === '.') continue
      for (const col of [i, side - 1 - i]) {
        rect(col, j, 1, 1, highlights[Number(key)])
        rect(col, side - 1 - j, 1, 1, shade[Number(key)])
      }
    }
  }
  if (mirror) {
    ctx.translate(box.side, 0)
    ctx.scale(-1, 1)
  }
  const { size, inset } = box
  ctx.drawImage(image, sx, sy, size, size, inset, inset, size, size)
  ctx.restore()
}

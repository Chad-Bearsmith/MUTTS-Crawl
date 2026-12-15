import { parts, type Style } from './style.ts'
import steps from '../assets/steps.webp'

const walker = new Image()
walker.src = steps
export const walkerReady = walker.decode()
export const keyOf = (s?: Style) => (s ? parts.map((k) => s[k]).join('') : '')
const coats = [
  [0, 0, 0],
  [43, 130, 209],
  [60, 157, 104],
  [171, 74, 189],
]
const hair = [
  [0, 0, 0],
  [227, 121, 63],
  [86, 76, 112],
  [107, 194, 179],
]
// Work on single native cells. Use the pose's shoulder and crown anchors to
// place the broad body's cuirass and the optional gilt circlet.
export function dress(ctx: CanvasRenderingContext2D, s: Style, frame: number) {
  const size = ctx.canvas.width,
    face = size === 64,
    walk = size === 32
  const [x, y] = walk
    ? [15, 20 + (frame >= 4 ? 1 : 0)]
    : face
      ? [15, 53]
      : [
          [62, 59],
          [51, 76],
          [50, 64],
        ][frame]
  const data = ctx.getImageData(0, 0, size, size)
  const pixels = data.data
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue
    const a = pixels[i],
      b = pixels[i + 1],
      c = pixels[i + 2]
    const row = Math.floor(i / 4 / size)
    const top = walk ? 17 : face ? 39 : [49, 76, 55][frame]
    const col = (i / 4) % size
    const scarf =
      a > b * 1.85 &&
      c > b * 0.75 &&
      a > 65 &&
      (row >= top || (!walk && !face && frame === 1 && col < 40))
    const locks =
      row < top &&
      a > 65 &&
      b > a * 0.49 &&
      c >= b * 0.82 &&
      c < a * 1.6 &&
      !(walk && row > 9 && a > c * 1.17) &&
      (walk || face || col < 95)
    if (!((scarf && s.dye) || (locks && s.hair))) continue
    const tint = scarf ? coats[s.dye] : hair[s.hair]
    const light = scarf ? a / 205 : (a + b + c) / 670
    for (let k = 0; k < 3; k++)
      pixels[i + k] = Math.round(tint[k] * light + Math.max(0, light - 0.95) * 210)
  }
  ctx.putImageData(data, 0, 0)
  function bar(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  const edge = '#1b142b',
    gold = '#ffc56c'
  if (s.body) {
    // The second silhouette has a wider torso and a flared outer coat.
    // Keep the hands, planted feet and held items above the new layer.
    ctx.globalCompositeOperation = 'destination-over'
    const rows = walk ? 8 : face ? 13 : frame === 1 ? 23 : 38
    for (let i = 0; i < rows; i++) {
      const left = walk ? 4 : face ? 1 : x - (frame === 1 ? 11 : 12) - Math.floor(i * 0.24)
      const width = walk ? 24 : face ? 38 : frame === 1 ? 41 : 47
      bar(left, y + i, width, 1, edge)
      bar(left + 2, y + i, width - 4, 1, i === rows - 2 ? gold : '#25314c')
      bar(left + 4, y + i, 3, 1, i === rows - 2 ? gold : '#364763')
    }
    ctx.globalCompositeOperation = 'source-over'
    // Pixel clusters for the near shoulder. The bracer remains uncovered.
    const plate = walk
      ? ['..kkk..', '.kgwgk.', 'kghhmgk', 'khhmmmk', 'kgsssgk', '.kkkkk.']
      : [
          '.......kkkkkk......',
          '.....kkggwwggkk....',
          '....kggwwhhhmggk...',
          '...kgwhhhmmmmmgk...',
          '..kgwhhhmmmmssmgk..',
          '..kwhhhmmmmssssgk..',
          '.kghhmhmmsssssssgk.',
          '.kghhmmmssssssssgk.',
          'kghhmmmsssssskkkgk.',
          'kgmmmsssskkkggggkk.',
          'kgmsskkkkggggkkkk..',
          'kgkkkggggkkkk......',
          'kggggkkkk..........',
          '.kkkk..............',
        ]
    const palette: Record<string, string> = {
      k: '#18132c',
      g: '#e99242',
      w: '#ffeba1',
      h: '#9ac8c5',
      m: '#447083',
      s: '#293952',
    }
    for (const side of walk ? [-1, 1] : [-1]) {
      const l = walk ? x + side * 9 - 3 : x - 10
      plate.forEach((row, i) =>
        [...row].forEach((c, k) => {
          if (c !== '.') bar(l + k, y + i, 1, 1, palette[c])
        })
      )
    }
  }
  if (s.trim) {
    const [cx, cy] = walk
      ? [15, frame >= 4 ? 7 : 6]
      : face
        ? [30, 11]
        : [
            [74, 26],
            [68, 58],
            [59, 32],
          ][frame]
    const length = walk ? 9 : 12
    for (let i = -length; i <= length; i++) {
      const top = cy + Math.floor((length - Math.abs(i)) / 3)
      bar(cx + i, top, 1, walk ? 2 : 4, edge)
      bar(cx + i, top + 1, 1, walk ? 1 : 2, i % 3 ? gold : '#fff6b2')
    }
    bar(cx - 2, cy + 1, 5, 5, edge)
    bar(cx - 1, cy + 2, 3, 3, '#21bea5')
    bar(cx - 1, cy + 2, 1, 1, '#e6ffed')
  }
}
const frames = new Map<string, HTMLCanvasElement>()
export function stepImage(dir: number, frame: number, s?: Style) {
  if (!walker.naturalWidth) return
  const key = keyOf(s) + ':' + dir + frame
  if (!frames.has(key)) {
    const c = document.createElement('canvas')
    c.width = c.height = 32
    const ctx = c.getContext('2d')!
    ctx.drawImage(walker, dir * 32, frame * 32, 32, 32, 0, 0, 32, 32)
    if (s) dress(ctx, s, frame * 4 + dir)
    frames.set(key, c)
  }
  return frames.get(key)!
}

import type { terrain } from './valley.ts'
type Landscape = ReturnType<typeof terrain>['m']
export function scenery(m: Landscape, fail: (error: ErrorEvent) => void) {
  const worker = new Worker(new URL('./ground.worker.ts', import.meta.url), { type: 'module' })
  worker.onerror = fail
  worker.postMessage({ map: m })
  const size = 256
  const tiles = new Map<number, HTMLCanvasElement>()
  let waiting = false,
    focusX = 0,
    focusY = 0
  worker.onmessage = ({ data: { x, y, pic } }) => {
    const tile = document.createElement('canvas')
    tile.width = tile.height = size
    tile.getContext('2d')!.putImageData(pic, 0, 0)
    tiles.set(y * m.width * 64 + x, tile)
    waiting = false
    schedule(focusX, focusY)
  }
  // Queue the visible chunks first. Prefetch only the surrounding margin.
  // A long trip must not retain all of the terrain ever visited.
  function schedule(ox: number, oy: number, ctx?: CanvasRenderingContext2D) {
    focusX = ox
    focusY = oy
    let closest = Infinity,
      ready = true,
      request
    const visible: [HTMLCanvasElement, number, number][] = []
    for (let y = 0; y < m.height * 64; y += size)
      for (let x = 0; x < m.width * 64; x += size) {
        const l = x - ox,
          t = y - oy
        const on = l < 680 && l + size > 0 && t < 540 && t + size > 0
        const key = y * m.width * 64 + x,
          tile = tiles.get(key)
        if (tile) {
          if (on) visible.push([tile, l, t])
          else if (Math.hypot(l + size / 2 - 340, t + size / 2 - 270) > 1024) tiles.delete(key)
          continue
        }
        if (on) ready = false
        const distance = Math.hypot(l + size / 2 - 340, t + size / 2 - 270) + (on ? 0 : 1000)
        if (distance < closest && distance < 1790) {
          request = { x, y, size }
          closest = distance
        }
      }
    if (request && !waiting) {
      worker.postMessage(request)
      waiting = true
    }
    if (ready && ctx) for (const [tile, x, y] of visible) ctx.drawImage(tile, x, y)
    return ready
  }
  const draw = (ctx: CanvasRenderingContext2D, x: number, y: number) => schedule(x, y, ctx)
  return { draw, close: () => worker.terminate() }
}

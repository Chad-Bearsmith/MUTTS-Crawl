import { render } from './landscape.js'
// Paint static land off the input thread. Keep the map in the worker and
// transfer only finished chunks back to the game's native surface.
let map: unknown
self.onmessage = ({ data }) => {
  if (data.map) {
    map = data.map
    return
  }
  const { x, y, size } = data
  const pic = render(map, x, y, size, size)
  self.postMessage({ x, y, pic }, { transfer: [pic.data.buffer] })
}

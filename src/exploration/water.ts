// The approved 09 water plates are smaller than some generated floors.
// Reflect at whole-pixel boundaries instead of stretching or repeating a seam.
export function backdrop(g: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number) {
  const { width: w, height: h } = image
  for (let j = Math.floor((y + 256) / h); j * h - 256 < y + g.canvas.height; j++)
    for (let i = Math.floor((x + 192) / w); i * w - 192 < x + g.canvas.width; i++) {
      g.save()
      g.translate((i + (i & 1)) * w - 192, (j + (j & 1)) * h - 256)
      g.scale(i & 1 ? -1 : 1, j & 1 ? -1 : 1)
      g.drawImage(image, 0, 0)
      g.restore()
    }
}
export function waterX(image: HTMLImageElement, x: number) {
  const w = image.width,
    t = (x + 192 + 2 * w) % (2 * w)
  return t < w ? t : 2 * w - t - 2
}

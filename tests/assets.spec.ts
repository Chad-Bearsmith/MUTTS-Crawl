import { globSync, readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { figures } from '../src/creatures.ts'
import {
  artwork,
  vaultGrid,
  travelGrid,
  vistaGrid,
  residentsGrid,
  stepsGrid,
  wareColumns,
  wares,
  poseColumns,
  pilotGrid,
  pilotRect,
  poseRect,
  nativePixels,
  symbolColumns,
  symbolRect,
  symbols,
} from '../src/pixels.ts'

// Register new sheets by native cell type, columns and rows. No runtime downloads.
const sheets: Record<string, [keyof typeof nativePixels, number, number]> = {
  'src/assets/symbols.webp': ['icon', symbolColumns, Math.ceil(symbols.length / symbolColumns)],
  'src/assets/actors.webp': ['battle', poseColumns, 2],
  'src/assets/bestiary.webp': ['battle', ...pilotGrid],
  'src/assets/headshots.webp': ['portrait', ...pilotGrid],
  'src/assets/portraits.webp': ['portrait', Object.keys(artwork).length, 1],
  'src/assets/causeway.webp': ['battlefield', 1, 1],
  'src/assets/market.webp': ['battlefield', 1, 1],
  'src/assets/belfry.webp': ['battlefield', 1, 1],
  'src/assets/hills.webp': ['tile', ...travelGrid],
  'src/assets/village.webp': ['tile', ...travelGrid],
  'src/assets/kiln.webp': ['tile', ...vaultGrid],
  'src/assets/residents.webp': ['walker', ...residentsGrid],
  'src/assets/furnace.webp': ['battlefield', 1, 1],
  'src/assets/vistas.webp': ['location', ...vistaGrid],
  'src/assets/vault.webp': ['tile', ...vaultGrid],
  'src/assets/steps.webp': ['walker', ...stepsGrid],
  'src/assets/wares.webp': ['icon', wareColumns, wares.length / wareColumns],
  'src/assets/regions.webp': ['battlefield', 1, 3],
  'public/favicon.png': ['launcher', 1, 1],
}

// Platform exports are delivery sizes of the same launcher.
const exports: Record<string, [number, number]> = {
  'public/icon-192.png': [192, 192],
  'public/icon-512.png': [512, 512],
}

test('production artwork uses registered native canvases and whole sheets', async ({ page }) => {
  expect(globSync('{src,public}/**/*.{png,webp,jpg,jpeg,avif,gif}').sort()).toEqual(
    [...Object.keys(sheets), ...Object.keys(exports)].sort()
  )
  for (const file of [...Object.keys(sheets), ...Object.keys(exports)]) {
    const [kind, columns, rows] = sheets[file] ?? []
    const expected = exports[file] ?? [nativePixels[kind][0] * columns, nativePixels[kind][1] * rows]
    const url = 'data:image/' + file.split('.').pop() + ';base64,' + readFileSync(file, 'base64')
    const size = await page.evaluate(async (src) => {
      const image = new Image()
      image.src = src
      await image.decode()
      return [image.naturalWidth, image.naturalHeight]
    }, url)
    expect(size, file).toEqual(expected)
  }
})

test('every named icon has a distinct 16×16 cell with crisp transparent edges', async ({ page }) => {
  expect(nativePixels.icon).toEqual([16, 16])
  expect(new Set(symbols).size).toBe(symbols.length)
  const cells = await page.evaluate(
    async (data) => {
      const image = new Image()
      image.src = 'data:image/webp;base64,' + data
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      const alpha = []
      for (let y = 0; y < canvas.height; y += 16)
        for (let x = 0; x < canvas.width; x += 16) {
          const pixels = ctx.getImageData(x, y, 16, 16).data
          alpha.push([...new Set(pixels.filter((_, i) => i % 4 === 3))].sort())
        }
      return alpha
    },
    readFileSync('src/assets/symbols.webp', 'base64')
  )
  for (const [i, values] of cells.entries()) {
    const id = symbols[i]
    if (id)
      expect(symbolRect(id)).toEqual([
        (i % symbolColumns) * 16,
        Math.floor(i / symbolColumns) * 16,
        16,
        16,
      ])
    expect(values, id || 'unused cell ' + i).toEqual(id ? [0, 255] : [0])
  }
})

test('poses stay inside their footprint at the common anchor', async ({ page }) => {
  const families = Object.keys(artwork) as (keyof typeof artwork)[]
  const regions = families.flatMap((family) =>
    artwork[family].poses.map((cell, frame) => ({
      cell,
      family,
      box: poseRect(family, frame, figures[family].size),
    }))
  )
  const cells = regions.map((r) => r.cell).sort((a, b) => a - b)
  expect(cells).toEqual(Array.from({ length: cells.length }, (_, i) => i))
  expect(families.map((k) => artwork[k].face).sort((a, b) => a - b)).toEqual(families.map((_, i) => i))
  const failures = await page.evaluate(
    async ({ regions, url, columns }) => {
      const img = new Image()
      img.src = url
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      const rgba = ctx.getImageData(0, 0, img.width, img.height).data
      return regions.filter(({ cell, box: [x, y, w, h] }) => {
        let maxY = -1
        const left = (cell % columns) * 128,
          top = Math.floor(cell / columns) * 128
        for (let v = top; v < top + 128; v++)
          for (let u = left; u < left + 128; u++) {
            const alpha = rgba[(v * img.width + u) * 4 + 3]
            if (!alpha) continue
            if (alpha !== 255 || u < x || u >= x + w || v < y || v >= y + h) return true
            maxY = v
          }
        return maxY !== top + 125
      })
    },
    {
      regions,
      url: 'data:image/webp;base64,' + readFileSync('src/assets/actors.webp', 'base64'),
      columns: poseColumns,
    }
  )
  expect(failures).toEqual([])
})

test('encounter poses and headshots have hard masks, matching occupied cells and a two-pixel stance margin', async ({
  page,
}) => {
  for (const face of [false, true]) {
    const url =
      'data:image/webp;base64,' +
      readFileSync('src/assets/' + (face ? 'headshots' : 'bestiary') + '.webp', 'base64')
    const boxes = Array.from({ length: 12 }, (_, i) => pilotRect(i, face))
    const cells = await page.evaluate(
      async ({ url, boxes }) => {
        const img = new Image()
        img.src = url
        await img.decode()
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(img, 0, 0)
        return boxes.map(([x, y, w, h]) => {
          const rgba = ctx.getImageData(x, y, w, h).data
          let bottom = -1,
            partial = 0,
            visible = 0
          for (let i = 3; i < rgba.length; i += 4) {
            if (!rgba[i]) continue
            if (rgba[i] !== 255) partial++
            visible++
            bottom = Math.floor(i / 4 / w)
          }
          return { bottom, partial, visible }
        })
      },
      { url, boxes }
    )
    for (const c of cells.slice(0, 11)) {
      expect(c.partial).toBe(0)
      expect(c.visible).toBeGreaterThan(300)
      if (!face) expect(c.bottom).toBe(125)
    }
    expect(cells.at(-1)?.visible).toBe(0)
  }
})

test('Journey inventory · unique native drawings with binary masks', async ({ page }) => {
  const cells = await page.evaluate(
    async ({ src, columns }) => {
      const img = new Image()
      img.src = src
      await img.decode()
      const ctx = document.createElement('canvas').getContext('2d')!
      return Array.from({ length: 16 }, (_, i) => {
        ctx.clearRect(0, 0, 16, 16)
        ctx.drawImage(img, -(i % columns) * 16, -Math.floor(i / columns) * 16)
        const data = ctx.getImageData(0, 0, 16, 16).data
        const alpha = [...new Set(data.filter((_, i) => i % 4 === 3))].sort()
        return { alpha, src: ctx.canvas.toDataURL() }
      })
    },
    {
      src: 'data:image/webp;base64,' + readFileSync('src/assets/wares.webp', 'base64'),
      columns: wareColumns,
    }
  )
  expect(new Set(wares).size).toBe(16)
  expect(new Set(cells.map((c) => c.src)).size).toBe(16)
  for (const [i, c] of cells.entries()) expect(c.alpha, wares[i]).toEqual([0, 255])
})

test('Exploration · each tile and walking frame is distinct with hard alpha', async ({ page }) => {
  for (const file of [
    'src/assets/vault.webp',
    'src/assets/steps.webp',
    'src/assets/residents.webp',
    'src/assets/hills.webp',
    'src/assets/village.webp',
    'src/assets/kiln.webp',
  ]) {
    const [kind, cols, rows] = sheets[file]
    const [w, h] = nativePixels[kind]
    const cells = await page.evaluate(
      async ({ src, w, h }) => {
        const img = new Image()
        img.src = src
        await img.decode()
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')!
        const all = new Set<string>()
        for (let y = 0; y < img.height; y += h)
          for (let x = 0; x < img.width; x += w) {
            ctx.clearRect(0, 0, w, h)
            ctx.drawImage(img, -x, -y)
            const bytes = ctx.getImageData(0, 0, w, h).data
            const alpha = bytes.filter((_, i) => i % 4 === 3)
            if (!alpha.includes(255) || alpha.some((a) => a !== 0 && a !== 255))
              throw Error('Mask at ' + x + ',' + y)
            all.add(bytes.join(','))
          }
        return all.size
      },
      { src: 'data:image/webp;base64,' + readFileSync(file, 'base64'), w, h }
    )
    expect(cells, file).toBe(cols * rows)
  }
})

import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { build } from 'vite'

let script: string
test.beforeAll(async () => {
  const result = await build({
    configFile: false,
    logLevel: 'error',
    publicDir: false,
    define: { 'process.env.NODE_ENV': '"production"' },
    build: {
      write: false,
      lib: { entry: 'tests/display.fixture.tsx', formats: ['iife'], name: 'LayoutProbe' },
    },
  })
  const output = Array.isArray(result) ? result[0] : result
  if (!('output' in output)) throw Error('Missing display probe')
  script = output.output[0].code
})
test('The installed app requests fullscreen landscape', () => {
  expect(JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))).toMatchObject({
    display: 'fullscreen',
    orientation: 'landscape',
  })
})
test('Isolated layout centers whole pixels and disconnects input while blocked', async ({ browser }) => {
  for (const [width, height, dpr, scale] of [
    [960, 540, 1, 1],
    [1920, 1080, 1, 2],
    [844, 390, 3, 2],
    [1366, 768, 1.25, 1],
    [812, 375, 2.625, 1],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: dpr,
      isMobile: dpr > 2,
      hasTouch: dpr > 2,
    })
    await page.setContent(
      '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><div id="probe"></div>'
    )
    for (const path of ['src/style.css', 'src/bellwater.css']) await page.addStyleTag({ path })
    await page.evaluate(() => Object.defineProperty(document, 'fullscreenEnabled', { value: false }))
    await page.addScriptTag({ content: script })
    await expect(page.locator('main')).toBeVisible()
    const boxes = await page.locator('main, .columns > div, aside').evaluateAll((els) =>
      els.map((el) => {
        const b = el.getBoundingClientRect()
        return [b.x, b.y, b.width, b.height].map((n) => Math.round(n * devicePixelRatio))
      })
    )
    const x = Math.floor((width * dpr - scale * 960) / 2),
      y = Math.floor((height * dpr - scale * 540) / 2)
    expect(boxes[0]).toEqual([x, y, 960 * scale, 540 * scale])
    for (let i = 0; i < 5; i++)
      expect(boxes[i + 1]).toEqual([x + i * 136 * scale, y, 136 * scale, 540 * scale])
    expect(boxes[6]).toEqual([x + 680 * scale, y, 280 * scale, 540 * scale])
    await page.keyboard.press('a')
    await expect(page.locator('aside')).toHaveText('1')
    await page.setViewportSize({ width: height, height: width })
    if (dpr > 2) {
      await expect(page.locator('html')).toHaveAttribute('data-rotated', '')
      await expect(page.locator('main')).toBeVisible()
      const frame = await page.locator('main').boundingBox()
      expect(Math.round(frame!.width * dpr)).toBe(540 * scale)
      expect(Math.round(frame!.height * dpr)).toBe(960 * scale)
    } else {
      await expect(page.getByRole('status')).toContainText('Rotate')
      await expect(page.locator('main')).toBeHidden()
    }
    await page.keyboard.press('a')
    await page.setViewportSize({ width: 280, height: 140 })
    await expect(page.getByRole('status')).toContainText('Enlarge')
    await page.keyboard.press('a')
    await page.setViewportSize({ width, height })
    await expect(page.locator('main')).toBeVisible()
    await expect(page.locator('aside')).toHaveText(dpr > 2 ? '2' : '1')
    await page.keyboard.press('a')
    await expect(page.locator('aside')).toHaveText(dpr > 2 ? '3' : '2')
    await page.close()
  }
})

test('A portrait launch without OS lock keeps landscape and respects safe insets', async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  })
  await page.setContent(
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><div id="probe"></div>'
  )
  await page.addStyleTag({ path: 'src/style.css' })
  await page.addStyleTag({ content: 'body{padding:0 60px 0 20px}' })
  await page.evaluate(() =>
    Object.defineProperty(screen.orientation, 'lock', {
      value: () => Promise.reject(new Error('Unsupported')),
    })
  )
  await page.addScriptTag({ content: script })
  await expect(page.locator('main')).toBeVisible()
  const turn = (await page.locator('main').boundingBox())!
  expect([turn.x, turn.y, turn.width, turn.height].map((n) => Math.round(n * 3))).toEqual([
    255, 786, 540, 960,
  ])
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(page.locator('main')).toBeVisible()
  await expect(page.locator('html')).not.toHaveAttribute('data-rotated', '')
  const box = await page.locator('main').boundingBox()
  expect(box).toEqual({ x: 82, y: 15, width: 640, height: 360 })
  await page.close()
})

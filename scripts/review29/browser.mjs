// Launch the production build with the normal title, Journey, save picker and worker.
// node scripts/review29/browser.mjs [build directory]
import { preview } from 'vite'
import { chromium, expect } from '@playwright/test'
import assert from 'node:assert/strict'
import { journey, advance, encode, restore, slot } from '../../src/journey/journey.ts'
import { area } from '../../src/world/travel.ts'
import { worldGrid } from '../../src/exploration/valley.ts'
import { paths, step, node, px, py } from '../../src/exploration/navigation.ts'
import { district } from '../../src/world/atlas.ts'
import { tile } from '../../src/world/scale.ts'
assert.equal(slot, 'journey-v17')
const start = advance(journey(13, 0), { type: 'explore', native: true })
const map = area(start),
  g = worldGrid(map, start.world)
function walkTo(x, y) {
  const target = node(x * 64 + 32, y * 64 + 32)
  let j = start
  for (const p of paths(g, start.world.foot, (q) => q === target).route)
    j = advance(j, { type: 'stride', dir: step.indexOf(p - j.world.foot) })
  assert.equal(j.world.foot, target)
  return j
}
function crossing() {
  for (let y = 6; y < map.height - 6; y++) {
    for (let x = 6; x < map.width - 25; x++) {
      if (district(map, tile(x, y)) === district(map, tile(x + 1, y))) continue
      if (!map.roads.has(tile(x, y))) continue
      const target = district(map, tile(x + 1, y))
      if (district(map, tile(x - 3, y)) === target || district(map, tile(x + 18, y)) !== target) continue
      const n = node(x * 64 + 32, y * 64 + 32)
      if (g.cells.slice(n - 30, n + 184).every(Boolean)) return walkTo(x - 3, y)
    }
  }
  throw Error('Need a longer crossing')
}
const bridge = crossing()
const server = await preview({
  build: { outDir: process.argv[2] ?? 'dist' },
  preview: { host: '127.0.0.1', port: 4199, strictPort: true },
})
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  for (const phone of [false, true]) {
    const page = await browser.newPage(
      phone
        ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }
        : { viewport: { width: 960, height: 540 }, hasTouch: true }
    )
    page.setDefaultTimeout(20000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error(msg.text().slice(0, 220))
    })
    const button = (name) => page.getByRole('button', { name, exact: true })
    const field = page.locator('.explore-field canvas')
    const snap = async (name) => {
      if (process.env.CAPTURES)
        await page.screenshot({
          path: process.env.CAPTURES + '/' + (phone ? 'phone' : 'desktop') + '-' + name + '.png',
        })
    }
    async function load(j) {
      await page.goto(server.resolvedUrls.local[0])
      await button('Manage Saves').tap()
      await page.locator('input[type=file]').setInputFiles({
        name: 'review.json',
        mimeType: 'application/json',
        buffer: Buffer.from(encode(j)),
      })
      await button('Export').last().waitFor()
      await button('Back').tap()
      await button('Continue').tap()
      const t = performance.now()
      await page.locator('.saves button').first().tap()
      await field.waitFor()
      await page.locator('.explore-field [role=status]').waitFor({ state: 'hidden' })
      return performance.now() - t
    }
    const loadMs = await load(bridge)
    assert.equal(await field.getAttribute('aria-label'), district(map, bridge.world.pos))
    const box = await field.boundingBox()
    assert(Math.abs(box.width * (phone ? 3 : 1) - 680 * (phone ? 2 : 1)) < 0.01)
    await snap('border')
    await page.evaluate(() => {
      window.clock = []
      let last = performance.now()
      function mark(t) {
        if (window.clock) {
          window.clock.push(t - last)
          last = t
          requestAnimationFrame(mark)
        }
      }
      requestAnimationFrame(mark)
    })
    const begin = performance.now()
    if (phone) {
      const c = await page.context().newCDPSession(page)
      const r = await button('East').boundingBox()
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: r.x + r.width / 2, y: r.y + r.height / 2 }],
      })
      await page.waitForTimeout(3600)
      await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } else {
      await page.keyboard.down('ArrowRight')
      await page.waitForTimeout(3600)
      await page.keyboard.up('ArrowRight')
    }
    const seconds = (performance.now() - begin) / 1000
    const stats = await page.evaluate(() => {
      const f = window.clock.slice(1).sort((a, b) => a - b)
      window.clock = null
      return {
        p95ms: +f[Math.floor(f.length * 0.95)].toFixed(1),
        over50ms: f.filter((v) => v > 50.5).length,
        jsHeapMiB: Math.round(performance.memory.usedJSHeapSize / 1048576),
      }
    })
    await page.waitForTimeout(400)
    await snap('crossed')
    const region = await field.getAttribute('aria-label')
    assert.notEqual(region, district(map, bridge.world.pos))
    await button('Map').first().tap()
    await expect(page.getByRole('dialog')).toBeVisible()
    await snap('map')
    await page.keyboard.press('Space')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await page.context().setOffline(true)
    await page.reload()
    await button('Continue').tap()
    await page.locator('.saves button').first().tap()
    await field.waitFor()
    await page.locator('.explore-field [role=status]').waitFor({ state: 'hidden' })
    assert.equal(await field.getAttribute('aria-label'), region)
    const raw = await page.evaluate(async () => {
      const db = await new Promise((res) => {
        const r = indexedDB.open('mutts-crawl')
        r.onsuccess = () => res(r.result)
      })
      const rows = await new Promise((res) => {
        const r = db.transaction('runs').objectStore('runs').getAll()
        r.onsuccess = () => res(r.result)
      })
      db.close()
      return rows.map((s) => JSON.parse(s)).find((x) => x.raw).raw
    })
    const resumed = restore(raw)
    const pixels = px(resumed.world.foot) - px(bridge.world.foot)
    assert.equal(py(resumed.world.foot), py(bridge.world.foot))
    assert(pixels > 256)
    assert.deepEqual(errors, [])
    console.log(
      JSON.stringify({
        device: phone ? 'phone' : 'desktop',
        loadMs: Math.round(loadMs),
        ...stats,
        pixels,
        seconds: +seconds.toFixed(2),
        speed: Math.round(pixels / seconds),
        region,
        offline: true,
      })
    )
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}

// Launch the exact portable file with no server, cache or network.
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const html = readFileSync(process.argv[2] ?? 'dist-review29/field.html', 'utf8')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  for (const phone of [false, true]) {
    const ctx = await browser.newContext(
      phone
        ? {
            viewport: { width: 844, height: 390 },
            isMobile: true,
            hasTouch: true,
            deviceScaleFactor: 3,
            offline: true,
          }
        : { viewport: { width: 960, height: 540 }, offline: true }
    )
    const page = await ctx.newPage()
    const issues = []
    page.on('pageerror', (e) => {
      console.error(e.message)
      issues.push(e.message)
    })
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) issues.push(r.url())
    })
    page.setDefaultTimeout(15000)
    await page.setContent(html)
    const canvas = page.locator('canvas')
    await canvas.waitFor()
    const tap = async (x, y) => {
      const box = await canvas.boundingBox()
      const u = box.x + (x * box.width) / 960,
        v = box.y + (y * box.height) / 540
      if (phone) await page.touchscreen.tap(u, v)
      else await page.mouse.click(u, v)
    }
    const snapshot = async (name) => {
      if (process.env.CAPTURES)
        await canvas.screenshot({
          path: process.env.CAPTURES + '/' + (phone ? 'touch-' : 'keys-') + name + '.png',
          scale: 'css',
        })
    }
    async function ready() {
      await page.waitForFunction(
        () =>
          document.querySelector('canvas').getContext('2d').getImageData(692, 20, 1, 1).data[0] === 204
      )
    }
    // A completed frame has a coloured panel. Compare the field independently
    // of the status panel, so a changed label cannot fake a successful walk.
    const frame = () =>
      page.evaluate(() => {
        const a = document.querySelector('canvas').getContext('2d').getImageData(0, 0, 680, 540).data
        let check = 0
        for (let i = 0; i < a.length; i += 68) check = (Math.imul(check, 31) + a[i]) | 0
        return check
      })
    async function changed(before) {
      for (let i = 0; i < 80; i++) {
        await page.waitForTimeout(100)
        if ((await frame()) !== before) return
      }
      throw Error('View did not change after input')
    }
    await ready()
    const initial = await frame()
    await snapshot('town')
    if (phone) await tap(805, 300)
    else await page.keyboard.press('m')
    await page.waitForTimeout(180)
    assert.notEqual(await frame(), initial)
    await snapshot('map')
    const overview = await frame()
    await tap(465, 284)
    await changed(overview)
    const arrival = await frame()
    await tap(820, 405)
    await changed(arrival)
    await snapshot('bridge')
    const before = await frame()
    if (phone) await tap(630, 316)
    else await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(1050)
    if (!phone) await page.keyboard.up('ArrowRight')
    await page.waitForTimeout(250)
    await snapshot('walk')
    assert.notEqual(await frame(), before, 'walk across bridge')
    const walked = await frame()
    await tap(810, 350)
    await changed(walked)
    await snapshot('second')
    await tap(810, 460)
    await page.waitForTimeout(200)
    await ready()
    assert.notEqual(await frame(), initial)
    await snapshot('seed18')
    assert.deepEqual(issues, [])
    console.log(
      phone ? 'touch' : 'keyboard',
      'passed: offline start, map, town jumps, crossing, movement, next seed'
    )
    await ctx.close()
  }
} finally {
  await browser.close()
}

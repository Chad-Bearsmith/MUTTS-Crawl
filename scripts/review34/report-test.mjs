import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { parseSave } from '../../src/journey/saves.ts'
import { readFileSync } from 'node:fs'
const folder = '.artifacts/review34/'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const failures = []
try {
  for (const [width, height] of [
    [1112, 900],
    [844, 390],
    [390, 850],
    [320, 720],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    page.on('pageerror', (err) => failures.push(err.message))
    await page.setContent(readFileSync(process.argv[2] || folder + 'review.html', 'utf8'))
    await page.evaluate(() => document.fonts.ready)
    const check = async () => {
      const w = await page.evaluate(() => document.documentElement.scrollWidth)
      if (w > width) failures.push([width, w, await page.locator('section:visible').getAttribute('id')])
    }
    await check()
    if (width === 1112) await page.screenshot({ path: folder + 'report.png' })
    for (let i = 0; i < 5; i++) {
      await page.selectOption('#sample', String(i))
      await page.click('#reset')
      assert.equal(await page.inputValue('#scrub'), '0')
      await page.click('#full')
      assert.equal(await page.locator('svg').count(), 2)
      await check()
    }
    await page.click('[data-panel="loot"]')
    for (const id of ['all', '-chests', '-vault']) {
      await page.selectOption('#strategy', id)
      await check()
    }
    if (width === 390) await page.screenshot({ path: folder + 'small.png', fullPage: true })
    await page.click('[data-panel="evidence"]')
    for (let i = 0; i < 3; i++) {
      await page.selectOption('#capture', String(i))
      for (const button of await page.locator('#buttons button').all()) {
        await button.click()
        await page.locator('#frame').evaluate((img) => img.decode())
        await check()
      }
    }
    if (width === 1112)
      for (const a of await page.locator('#saves a').all()) {
        const [file] = await Promise.all([page.waitForEvent('download'), a.click()])
        assert(parseSave(readFileSync(await file.path(), 'utf8')).dungeon)
      }
    await page.close()
    console.log(width, 'checked')
  }
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}

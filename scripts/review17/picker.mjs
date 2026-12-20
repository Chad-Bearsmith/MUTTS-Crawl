import { createServer } from 'vite'
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
const server = await createServer({
  server: { host: '127.0.0.1', port: 4187, open: false },
  cacheDir: process.env.TMPDIR + '/picker-review17',
})
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  for (const phone of [false, true]) {
    const page = await browser.newPage({
      viewport: phone ? { width: 780, height: 360 } : { width: 960, height: 540 },
      deviceScaleFactor: phone ? 3 : 1,
      hasTouch: phone,
      isMobile: phone,
    })
    page.setDefaultTimeout(15000)
    const errors = []
    page.on('pageerror', (e) => {
      console.log(e.message)
      errors.push(e)
    })
    const click = async (item) => (phone ? item.tap() : item.click())
    await page.goto(server.resolvedUrls.local[0] + 'scripts/review17/picker.html')
    try {
      const use = page.getByRole('button', { name: /^Use/ })
      await click(use)
      const modal = page.getByRole('dialog', { name: 'Multiremoval' })
      await modal.waitFor()
      const list = modal.locator('button[aria-pressed]')
      assert.equal(await list.count(), 128)
      await click(list.nth(5))
      await page.keyboard.press('Escape')
      assert.equal(await page.evaluate(() => window.result), undefined)
      await click(use)
      const submit = modal.locator('.removal-actions button').last()
      assert.match(await submit.textContent(), /Skip Remove/)
      await click(modal.getByText('Select All'))
      assert.match(await submit.textContent(), /Remove 128/)
      await click(modal.getByText('Clear All'))
      if (!phone) {
        await click(list.nth(127))
        await click(list.nth(1))
      }
      assert(
        await modal.evaluate((d) => d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight)
      )
      await click(submit)
      await page.waitForFunction(() => window.result !== undefined)
      const result = await page.evaluate(() => window.result)
      if (phone) assert.equal(typeof result, 'number')
      else assert.deepEqual(result.remove, [1, 127])
      assert.deepEqual(errors, [])
      console.log(phone ? 'touch' : 'desktop', JSON.stringify(result))
    } catch (e) {
      console.log((await page.locator('body').innerText()).slice(0, 350))
      throw e
    } finally {
      await page.close()
    }
  }
} finally {
  await browser.close()
  await server.close()
}

import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  for (const width of [390, 1024]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setContent(readFileSync(process.argv[2], 'utf8'))
    assert.deepEqual(errors, [])
    for (const [group, n, baseline, proposal] of [
      ['old', 16, 161, 240],
      ['new', 15, 127, 209],
    ]) {
      await page.click('#' + group)
      assert.equal(await page.locator('#parties tbody tr').count(), n)
      for (let i = 0; i < 9; i++) {
        await page.selectOption('#policy', String(i))
        const expected = await page.locator('#table tr.active td').nth(4).textContent()
        assert.equal(await page.locator('#stats strong').last().textContent(), expected + ' / ' + 32 * n)
        if (!i) assert.equal(Number(expected), baseline)
      }
      await page.click('#reset')
      assert.equal(await page.locator('#stats strong').last().textContent(), proposal + ' / ' + 32 * n)
      await page.locator('summary').first().click()
      await page.selectOption('#person', '8')
      assert.equal(await page.locator('#visits tbody tr').count(), 32)
      assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
      await page.locator('summary').first().click()
    }
    assert.deepEqual(errors, [])
    console.log(width, 'all comparisons passed')
    await page.close()
  }
} finally {
  await browser.close()
}

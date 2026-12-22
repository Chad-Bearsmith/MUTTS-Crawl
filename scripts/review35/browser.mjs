import { chromium, expect } from '@playwright/test'
import { preview } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = '.artifacts/review35/'
const data = readFileSync(dir + 'summary.json', 'utf8')
const report = readFileSync('scripts/review35/ledger.html', 'utf8').replace('REPORT_DATA', () =>
  data.replaceAll('<', '\\u003c')
)
const server = await preview({ preview: { host: '127.0.0.1', port: 4387 } })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const errors = []
try {
  for (const phone of [false, true]) {
    const page = await browser.newPage({
      viewport: phone ? { width: 844, height: 390 } : { width: 960, height: 540 },
      deviceScaleFactor: phone ? 3 : 1,
      hasTouch: true,
      isMobile: phone,
    })
    page.on('pageerror', (e) => errors.push(e.message))
    const button = (name) => page.getByRole('button', { name, exact: true })
    await page.goto(server.resolvedUrls.local[0])
    await button('Manage Saves').tap()
    await page.locator('input[type=file]').setInputFiles(dir + 'blocked-3-16.json')
    await button('Export').waitFor()
    await button('Back').tap()
    await button('Continue').tap()
    await page.locator('.saves button').first().tap()
    await button('Market').tap()
    const item = page.locator('.desk .service').filter({ hasText: 'Acid Crook' }).last()
    const sell = item.getByRole('button', { name: /Sell/ })
    await expect(sell).toBeEnabled()
    page.once('dialog', (d) => d.accept())
    await sell.tap()
    await expect(item).toBeVisible()
    await expect(page.locator('.notice').first()).toContainText('Missing dependency')
    console.log(
      'Sale rejection',
      phone,
      await page
        .locator('.notice')
        .first()
        .innerText({ timeout: 3000 })
        .catch(() =>
          page
            .locator('body')
            .innerText()
            .then((t) => t.slice(-100))
        )
    )
    await expect(page.locator('.desk h3').first()).toContainText('275')
    await page.close()
  }
  for (const [width, height] of [
    [1280, 900],
    [844, 390],
    [375, 780],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setContent(report)
    await expect(page.locator('#figures')).toContainText('184.5')
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (width === 1280) await page.screenshot({ path: dir + 'desktop.png' })
    for (const key of Object.keys(JSON.parse(data).examples)) {
      await page.selectOption('#policy', key)
      await expect(page.locator('#figures')).not.toContainText('undefined')
    }
    await page.selectOption('#target', '700')
    await expect(page.locator('#afford')).toContainText('0 of 128')
    const compared = await page.evaluate(() => {
      let count = 0
      for (let n = 0; n < 64; n++)
        for (const index of [16, 17]) {
          const d = document.querySelector('#draft')
          d.value = n
          document.querySelector('#entrance').value = index
          d.dispatchEvent(new Event('change'))
          const results = document.querySelector('#individual')
          if (results.innerText.includes('undefined') || results.querySelectorAll('tr').length !== 5)
            throw Error('Row ' + n)
          count++
        }
      return count
    })
    assert.equal(compared, 128)
    await page.locator('#visit').press('End')
    await expect(page.locator('#timeline')).toContainText('625 Wealth')
    await expect(page.locator('#timeline')).toContainText('21/64')
    await page.fill('#primary', '150')
    await expect(page.locator('#quote')).toContainText('Ineligible')
    await page.fill('#secondary', '151')
    await expect(page.locator('#quote')).toContainText('176 BP')
    await expect(page.locator('#quote')).toContainText('250 Wealth')
    await page.close()
  }
  assert.deepEqual(errors, [])
  writeFileSync(dir + 'review.html', report)
  console.log('Verified study')
} finally {
  await browser.close()
  await server.close()
}

import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  for (const [width, height] of [
    [1180, 820],
    [844, 390],
    [390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setContent(readFileSync('.artifacts/review59/MUTTS-Review-59.html', 'utf8'))
    assert.deepEqual(errors, [])
    assert.equal(await page.locator('#generation tbody tr').count(), 12)
    assert.equal(await page.locator('#other tbody tr').count(), 12)
    assert.equal(await page.locator('#checkpoints tbody tr').count(), 5)
    assert.equal(await page.locator('#ladder tbody tr').count(), 5)
    assert.equal(await page.locator('#earned tbody tr').count(), 6)
    assert.match(await page.locator('#earned').innerText(), /Reed Piper/)
    assert.match(await page.locator('#skills').innerText(), /Scale Outer Guard/)
    assert.equal(await page.locator('#plan').inputValue(), 'Molting')
    assert.match(await page.locator('#pace').innerText(), /441/)
    for (const sample of ['World', 'Patrol', 'Lineup', 'Earned', 'Additional', 'Guardian']) {
      await page.selectOption('#sample', sample)
      assert(await page.locator('#pace tbody tr').count())
    }
    await page.selectOption('#plan', 'Kiln')
    assert(!/N×|\)\% Wounded/.test(await page.locator('#skills').innerText()))
    await page.screenshot({ path: '.artifacts/review59/report-' + width + '.png', fullPage: true })
    const results = await page.evaluate(() => {
      const errors = []
      for (const t of Array.from(document.querySelector('#tier').options)) {
        const change = (id, value) => {
          const e = document.getElementById(id)
          e.value = value
          e.dispatchEvent(new Event('change'))
        }
        change('tier', t.value)
        for (const p of Array.from(document.querySelector('#plan').options)) {
          change('plan', p.value)
          if (
            !document.querySelector('#skills .pair') ||
            document.documentElement.scrollWidth > innerWidth
          )
            errors.push(t.value + ' ' + p.value)
        }
      }
      return errors
    })
    assert.deepEqual(results, [])
    assert.deepEqual(errors, [])
    console.log('Verified', width, height)
    await page.close()
  }
} finally {
  await browser.close()
}

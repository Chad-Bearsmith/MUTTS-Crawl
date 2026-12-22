import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
const file = (process.argv[2] ?? '.artifacts/review39') + '/MUTTS-Crawl-Review-39'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1120, height: 880 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(4000)
  await p.setContent(readFileSync(file + '.html', 'utf8'))
  assert.deepEqual(errors, [])
  assert.equal(await p.locator('#role option').count(), 64)
  assert.equal(await p.locator('#tier option').count(), 12)
  assert.equal(await p.locator('#family option').count(), 15)
  assert.equal(await p.locator('table').count(), 4)
  await p.click('a[href="#browse"]')
  await p.selectOption('#family', 'Entangled')
  assert.match(await p.innerText('#detail'), /Clearing Immobile/)
  await p.click('#next')
  await p.click('#reset')
  assert.match(await p.innerText('#count'), /1,428/)
  await p.click('#enemy')
  assert.match(await p.innerText('#cards'), /Exposed Core/)
  await p.screenshot({ path: '.artifacts/review39/desktop.png' })
  await p.setViewportSize({ width: 390, height: 844 })
  await p.selectOption('#tier', 'Mythic Boss')
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= 390), true)
  await p.click('#pc')
  assert.equal(
    await p.evaluate(() => {
      for (pos = 0; pos < rows.length; pos++) {
        show()
        if (/undefined|NaN|null|\[object/.test(el('detail').textContent)) return false
      }
      for (const a of el('role').options)
        for (const b of el('tier').options) {
          el('role').value = a.value
          el('tier').value = b.value
          draw()
          if (
            el('cards').childElementCount !== 3 ||
            /undefined|NaN|null|\[object/.test(el('cards').textContent)
          )
            return false
        }
      return true
    }),
    true
  )
  assert.deepEqual(errors, [])
  await p.setViewportSize({ width: 1100, height: 900 })
  await p.pdf({ path: file + '.pdf', preferCSSPageSize: true, printBackground: true })
  console.log('All 1,428 player records and 768 Enemy comparisons render. Filters and print checked.')
} finally {
  await browser.close()
}

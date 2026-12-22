import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
const file = (process.argv[2] ?? '.artifacts/review38') + '/MUTTS-Crawl-Review-38'
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] })
try {
  const p = await browser.newPage({ viewport: { width: 1100, height: 925 } })
  let errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(4000)
  await p.setContent(readFileSync(file + '.html', 'utf8'))
  assert.deepEqual(errors, [])
  assert.equal(await p.locator('h2').count(), 3)
  assert.equal(await p.locator('table').count(), 2)
  assert.match(await p.innerText('#count'), /1,428/)
  assert.equal(await p.locator('#plan option').count(), 65)
  assert.equal(await p.locator('#family option').count(), 11)
  await p.click('a[href="#browse"]')
  await p.screenshot({ path: '.artifacts/review38/desktop.png' })
  assert.equal(
    await p.evaluate(() => {
      if (cases.length !== 1428) return false
      for (i = 0; i < cases.length; i++) {
        show()
        if (/undefined|null|NaN|\[object/.test(document.querySelector('#detail').textContent))
          return false
      }
      return true
    }),
    true
  )
  await p.click('#reset')
  await p.click('#next')
  assert.match(await p.innerText('#count'), /^2 of/)
  await p.click('#prev')
  await p.selectOption('#family', 'Dispel')
  assert.match(await p.innerText('#count'), /of 70$/)
  await p.selectOption('#tier', 'Basic Boss')
  assert.match(await p.innerText('#count'), /of 51$/)
  await p.click('#reset')
  await p.selectOption('#outcome', 'flip')
  assert.match(await p.innerText('#count'), /of 18$/)
  await p.selectOption('#outcome', 'loss')
  assert.match(await p.innerText('#count'), /of 15$/)
  await p.selectOption('#outcome', 'gain')
  assert.match(await p.innerText('#count'), /of 3$/)
  await p.click('#reset')
  for (const width of [320, 390, 844, 1024]) {
    await p.setViewportSize({ width, height: 810 })
    await p.click('a[href="#browse"]')
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    assert.equal(
      await p.evaluate(() => {
        const nav = document.querySelector('nav>div')
        return nav.scrollWidth <= nav.clientWidth
      }),
      true
    )
    if (width === 390) await p.screenshot({ path: '.artifacts/review38/mobile.png' })
  }
  assert.deepEqual(errors, [])
  await p.pdf({
    path: file + '.pdf',
    printBackground: true,
    preferCSSPageSize: true,
    outline: true,
    tagged: true,
  })
  console.log('Verified 1,428 examples, filters, links, four widths and print export')
} finally {
  await browser.close()
}

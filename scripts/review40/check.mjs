import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
const path = (process.argv[2] ?? '.artifacts/review40') + '/MUTTS-Crawl-Review-40'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1120, height: 900 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(4000)
  await p.setContent(readFileSync(path + '.html', 'utf8'))
  assert.deepEqual(errors, [])
  assert.equal(await p.locator('#plan option').count(), 8)
  assert.match(await p.innerText('#cards'), /Thin Glass/)
  await p.click('a[href="#browse"]')
  await p.click('#next')
  await p.click('#prev')
  await p.click('#reward')
  assert.equal(await p.locator('#plan option').count(), 64)
  assert.match(await p.innerText('#cards'), /Morning Balm/)
  assert.match(await p.innerText('#cards'), /Hold the Crossing/)
  await p.screenshot({ path: '.artifacts/review40/compare.png' })
  await p.setViewportSize({ width: 390, height: 844 })
  assert.equal(
    await p.evaluate(() => {
      let n = 0
      for (const reward of [false, true]) {
        setSource(reward)
        for (const opt of el('plan').options) {
          el('plan').value = opt.value
          choices()
          for (let i = 0; i < draws.length; i++) {
            draws.selectedIndex = i
            draw()
            const size = el('cards').children.length
            if (
              size !== (reward ? 2 : 1) ||
              /undefined|NaN|null|×10\)%|\[object/.test(el('cards').textContent) ||
              document.documentElement.scrollWidth > 390
            )
              throw Error(el('source').textContent)
            n += size
          }
        }
      }
      return n
    }),
    1600
  )
  assert.deepEqual(errors, [])
  await p.setViewportSize({ width: 1100, height: 900 })
  await p.pdf({ path: path + '.pdf', preferCSSPageSize: true, printBackground: true })
  console.log('Verified 64 starting cards and 768 pairs of Reward cards at mobile width.')
} finally {
  await browser.close()
}

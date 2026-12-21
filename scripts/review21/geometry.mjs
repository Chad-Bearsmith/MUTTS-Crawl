import { chromium } from '@playwright/test'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const folder = resolve(process.argv[2] ?? '../scratch/review21')
const html = readFileSync(resolve(folder, 'MUTTS-Review-21.html'), 'utf8')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
let checks = 0
try {
  for (const [width, height, dpr, scale] of [
    [960, 540, 1, 1],
    [1920, 1080, 1, 2],
    [844, 390, 2, 1],
    [915, 412, 2.625, 2],
    [390, 844, 2, 1],
  ]) {
    const touch = dpr > 1
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      deviceScaleFactor: dpr,
    })
    const issues = []
    p.on('pageerror', (e) => issues.push(e.message))
    p.setDefaultTimeout(5000)
    await p.setContent(html, { timeout: 20000 })
    await p.waitForSelector('main')
    const hit = (loc) => (touch ? loc.tap() : loc.click())
    const button = (text) => p.getByRole('button', { name: text, exact: true })
    async function verify(label) {
      const result = await p.evaluate(() => {
        const rect = (e) => {
          const r = e.getBoundingClientRect()
          return document.documentElement.hasAttribute('data-rotated')
            ? { width: r.height, height: r.width, left: r.top }
            : r
        }
        const m = rect(document.querySelector('main'))
        const native = (n) => Math.round((n * 960) / m.width)
        return {
          screen: [m.width, m.height].map((n) => Math.round(n * devicePixelRatio)),
          panel: [...document.querySelectorAll('aside .portrait')].map((e) => [
            native(rect(e).left - m.left),
            native(rect(e).width),
            native(rect(e).height),
          ]),
          outside: [
            ...document.querySelectorAll(
              '.review .page,.review .review-unit,.review .turn-page,.review .report,.review .hit,.review .rollcall,.review .rbox'
            ),
          ]
            .filter((e) => e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2)
            .map((e) => e.className),
          poses: [...document.querySelectorAll('img.stance')].map((e) => [
            native(rect(e).width),
            native(rect(e).height),
          ]),
          columns: [...document.querySelectorAll('.columns button')].map((e) => native(rect(e).width)),
        }
      })
      assert.deepEqual(result.screen, [960 * scale, 540 * scale])
      assert(result.panel.length > 0, label)
      for (const a of result.panel) assert.deepEqual(a, [698, 72, 72], label + ' ' + JSON.stringify(a))
      for (const size of result.poses) assert.deepEqual(size, [128, 128])
      if (result.columns.length) assert.deepEqual(result.columns, [136, 136, 136, 136, 136])
      if (result.outside.length) issues.push(label + ' ' + JSON.stringify(result.outside))
      checks++
    }
    await verify('Approach')
    await hit(button('Fight'))
    await verify('Turn')
    await hit(p.locator('[data-unit=enemy2]'))
    assert.equal(await p.locator('.reticle').getAttribute('data-unit'), 'enemy2')
    await hit(button('Choose Target'))
    await verify('Picker')
    await hit(button('Next ▸'))
    assert.equal(await p.locator('.people button').count(), 1)
    await hit(button('◂ Previous'))
    await hit(p.locator('.people button').first())
    await hit(button('Select'))
    assert.equal(await p.locator('.reticle').getAttribute('data-unit'), 'enemy0')
    await hit(button('End Turn'))
    await verify('React')
    await hit(button('Pass'))
    await verify('Result')
    await hit(button('Continue'))
    await verify('Result 2')
    await hit(button('Menu'))
    await hit(p.locator('dialog').getByText('Other Encounters'))
    await hit(p.locator('dialog button').filter({ hasText: 'Flooded Belfry' }))
    await hit(button('Fight'))
    await verify('Belfry')
    // Check the visible center of a non-selected creature inside a shared Zone.
    await hit(p.locator('[data-unit=enemy2]'))
    assert.equal(await p.locator('.reticle').count(), 2)
    await hit(p.locator('[data-unit=enemy2]'))
    assert.equal(await p.locator('.reticle').count(), 1)
    await hit(button('Combat Zone III').locator('b'))
    await verify('Zone')
    for (let i = 1; i < 4; i++) await hit(p.locator('.people button').nth(i))
    await hit(button('Select'))
    assert.equal(await p.locator('.fighter.reticle').count(), 4)
    await hit(button('Use · 1 AP'))
    await verify('Four hits')
    await hit(button('Continue'))
    assert.equal(await p.locator('.fighter').count(), 3)
    await verify('Survivors')
    console.log(width, height, dpr, scale, issues)
    assert.deepEqual(issues, [])
    await p.close()
  }
  console.log(checks, 'geometry checks')
} finally {
  await browser.close()
}

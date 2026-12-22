import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = process.argv[2] ?? '.artifacts/review46'
const html = readFileSync(dir + '/MUTTS-46-Market.html', 'utf8')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
})
try {
  for (const width of [390, 1200]) {
    const p = await browser.newPage({ viewport: { width, height: 880 }, offline: true })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.setContent(html)
    const count = () => p.locator('.count').innerText()
    const fit = async () =>
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.match(await count(), /of 19 offers/)
    await fit()
    await p.click('#next')
    assert.match(await count(), /9–16/)
    await p.click('button:text-is("Linked")')
    assert.match(await count(), /of 7 offers/)
    await fit()
    await p.click('button:text-is("All")')
    assert.match(await count(), /of 768 offers/)
    await p.selectOption('#plan', 'Orchard Keeper')
    await p.selectOption('#town', 'Bellwater')
    assert.match(await count(), /of 6 offers/)
    await p.fill('#q', 'Tonic')
    assert.match(await count(), /of 2 offers/)
    await fit()
    assert.deepEqual(errors, [])
    await p.close()
    console.log(width, 'OK')
  }
} finally {
  await browser.close()
}

import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  for (const width of [390, 1120]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (req) => errors.push(req.url()))
    await p.setContent(readFileSync(process.argv[2], 'utf8'))
    assert.deepEqual(errors, [])
    const stats = () => p.locator('#stats strong').allTextContents()
    assert.deepEqual(await stats(), ['95 / 512', '154 / 512', '+59 wins'])
    assert.match(await p.locator('#name').textContent(), /Millwright · 8 /)
    assert.equal(await p.locator('#tiles button.gain').count(), 21)
    if (process.argv[3]) await p.screenshot({ path: join(process.argv[3], 'report-' + width + '.png') })
    const options = [
      [150, 150, 24, 38, 63, 50],
      [175, 150, 62, 71, 156, 115],
      [175, 175, 24, 31, 57, 41],
      [200, 150, 80, 94, 159, 159],
      [200, 175, 46, 63, 93, 93],
      [200, 200, 95, 154, 160, 160],
    ]
    for (const [b, t, base, alt, all, same] of options) {
      await p.selectOption('#band', String(b))
      assert.equal(await p.locator('#tier option').count(), (b - 125) / 25)
      await p.selectOption('#tier', String(t))
      for (const [mode, wins, n] of [
        ['pair', base, 8],
        ['all', all, b === 200 ? 15 : 20],
        ['same', same, 15],
      ]) {
        await p.selectOption('#mode', mode)
        const per = t === 200 ? 64 : 12
        const display = await stats()
        assert.equal(display[0], wins + ' / ' + per * n)
        if (mode === 'pair') assert.equal(display[1], alt + ' / ' + per * n)
        assert.equal(await p.locator('#scores tbody tr').count(), n)
        await p.click('button[data-seed="36"]')
        assert.match(await p.locator('#name').textContent(), /Millwright · 36 /)
        assert.equal(await p.locator('#tiles button').count(), per)
        await p.locator('#tiles button').last().click()
        assert.equal(
          await p.locator('#tiles button[aria-pressed="true"]').getAttribute('data-i'),
          String(per - 1)
        )
        assert.equal(
          await p
            .locator('#match')
            .textContent()
            .then((s) => s.includes('personal Flaws')),
          t === 200
        )
        assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth))
      }
    }
    assert.deepEqual(await p.locator('#formula tr').last().locator('td').allTextContents(), [
      '55',
      '0',
      '0',
    ])
    assert.equal(await p.locator('#controls b').nth(1).textContent(), '160 / 960')
    assert.deepEqual(errors, [])
    console.log(width, 'passed all 18 views, row selection, matchup controls and width checks')
    await p.close()
  }
} finally {
  await browser.close()
}

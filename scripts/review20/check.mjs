// Validate the offline review at phone and desktop widths.
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
const [root] = process.argv.slice(2)
const data = JSON.parse(readFileSync(join(root, 'stats.json')))
const html = readFileSync(join(root, 'MUTTS-Build-Review-20.html'), 'utf8')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  for (const width of [360, 1100]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    const errs = []
    page.on('pageerror', (e) => errs.push(e.message))
    page.on('request', (req) => errs.push(req.url()))
    await page.setContent(html)
    assert.deepEqual(errs, [])
    const visible = async () =>
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    let states = 0
    for (const t of [137.5, 150, 175, 187.5, 200, 225, 237.5, 275, 287.5]) {
      await page.selectOption('#band', String(t))
      const expected = data.summary.filter((x) => x.sample.startsWith(t + ' '))
      assert(expected.length > 0)
      assert.equal(await page.locator('#groups .result').count(), expected.length)
      const rows = await page.locator('#groups .score').allTextContents()
      for (const [i, x] of expected.entries())
        assert(rows[i].startsWith(x.wins + ' / ' + x.n + ' wins' + x.early + ' early'))
      await visible()
      const players = data.players.filter((x) => x.target === t)
      const seen = new Set(players.map((x) => x.seed))
      assert.equal(seen.size, expected[0].characters)
      for (const seed of seen) {
        await page.selectOption('#player', String(seed))
        const inputs = players.filter((x) => x.seed === seed)
        const scores = await page.locator('#groups .score').allTextContents()
        assert.equal(inputs.length, expected.length)
        assert.equal(scores.length, inputs.length)
        for (const [i, x] of inputs.entries())
          assert(scores[i].startsWith(x.wins + ' / ' + x.n + ' wins' + x.early + ' early'))
        await visible()
        states++
      }
      await page.selectOption('#player', 'all')
      for (const x of expected) {
        const filtered = players.filter((y) => y.sample === x.sample)
        for (const field of ['wins', 'n', 'early'])
          assert.equal(
            filtered.reduce((a, b) => a + b[field], 0),
            x[field]
          )
      }
    }
    for (const rank of ['Basic', 'Heroic', 'Both']) {
      await page.selectOption('#route', rank)
      assert.equal(await page.locator('#route-table tbody tr').count(), 6)
      assert.equal(await page.locator('#wounds tbody tr').count(), 4)
      const a = data.routes.find((x) => x.rank === rank && x.branch === 'mixed')
      assert.equal(
        await page.locator('#route-table tbody tr:nth-child(5) td:last-child').textContent(),
        a.won + ' / ' + a.n
      )
      await visible()
    }
    for (const n of [10, 20, 30]) {
      await page.selectOption('#rate', n + '%')
      const a = data.placement.find((x) => x.area === 'dungeon' && x.target === 200)
      assert.equal(
        await page.locator('#placements tbody tr:nth-child(6) td:nth-child(3)').textContent(),
        String(a['maps' + n])
      )
      await visible()
    }
    for (const i of [0, 1, 2]) {
      await page.selectOption('#streak', String(i))
      assert.equal(
        await page.locator('#wealth tbody tr:last-child td:nth-child(2)').textContent(),
        String(10 + 5 * i)
      )
      assert.equal(
        await page.locator('#wealth tbody tr:last-child td:last-child').textContent(),
        '18.55%'
      )
      await visible()
    }
    assert.equal(await page.locator('#progress tbody tr').count(), data.history.length)
    assert.deepEqual(errs, [])
    await page.selectOption('#band', '137.5')
    await page.evaluate(() => scrollTo(0, 0))
    await page.screenshot({ path: join(root, 'preview-' + width + '.png') })
    console.log(width, 'passed', 18 + states, 'states, offline')
    await page.close()
  }
} finally {
  await browser.close()
}

import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { join } from 'node:path'
const [root, captures] = process.argv.slice(2)
const html = readFileSync(join(root, 'MUTTS-Build-Review-19.html'), 'utf8')
const table = readFileSync(join(root, 'summary.csv'), 'utf8')
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((s) => s.split(','))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  for (const width of [390, 1120]) {
    const page = await browser.newPage({ viewport: { width, height: 960 } })
    const errors = []
    page.on('request', (r) => errors.push(r.url()))
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setContent(html)
    assert.deepEqual(errors, [])
    assert.deepEqual(await page.locator('#hero strong').allTextContents(), [
      '48 / 128',
      '73 / 128',
      '87 / 128',
    ])
    assert.equal(await page.locator('#summary tbody tr').count(), 8)
    assert.deepEqual(await page.locator('#thresholds tbody th').allTextContents(), [
      '100',
      '125',
      '137.5',
      '150',
      '175',
      '187.5',
      '200',
      '225',
      '237.5',
      '250',
      '275',
      '287.5',
      '300',
    ])
    assert.equal(await page.locator('#reorder tbody tr').count(), 4)
    if (captures) await page.screenshot({ path: join(captures, 'overview-' + width + '.png') })
    let views = 0,
      comparisons = 0
    for (const t of ['125', '140', '145', '150', '175', '185', '200']) {
      await page.selectOption('#power', t)
      for (const sample of t !== '145' ? ['main', 'check'] : ['main']) {
        if (t !== '145') await page.selectOption('#sample', sample)
        else assert.equal(await page.inputValue('#sample'), 'main')
        const extra = sample === 'check'
        assert.equal(await page.isVisible('#training'), !extra)
        for (const arm of extra ? ['take'] : ['both', 'take', 'universal']) {
          if (!extra) await page.selectOption('#training', arm)
          const expected = table.filter(
            ([s, b, f, a]) =>
              b === t &&
              a === arm &&
              f !== 'h' &&
              s !== 'reverse' &&
              ['check', 'heroes', 'laterCheck'].includes(s) === extra
          )
          const labels = await page.locator('#scores tbody td:nth-child(2)').allTextContents()
          assert.deepEqual(labels.sort(), expected.map((x) => x[5] + ' / ' + x[4]).sort())
          const tests = await page.evaluate(() => {
            const opt = (id) => Array.from(document.getElementById(id).options, (o) => o.value)
            const change = (id, k) => {
              const el = document.getElementById(id)
              el.value = k
              el.dispatchEvent(new Event('change'))
            }
            let n = 0
            for (const l of opt('left')) {
              change('left', l)
              for (const r of opt('right')) {
                if (l === r) throw Error('Same option')
                change('right', r)
                const count = [...document.querySelectorAll('#totals strong')].reduce(
                  (x, y) => x + Number(y.textContent),
                  0
                )
                if (
                  count !== Number(document.querySelector('#scores tbody td').textContent.split('/')[1])
                )
                  throw Error('Invalid sum')
                n++
              }
            }
            for (const k of opt('character')) {
              change('character', k)
              const end = document.querySelector('#matchups button:last-child')
              end.click()
              if (end.getAttribute('aria-pressed') !== 'true' || !document.querySelector('#match p'))
                throw Error('Missing draw')
            }
            if ([...document.querySelectorAll('.scroll')].some((e) => e.scrollWidth > e.clientWidth + 1))
              throw Error('Wide table')
            if (document.body.scrollWidth > innerWidth) throw Error('Body exceeds viewport')
            return n
          })
          assert.equal(tests, expected.length * (expected.length - 1))
          assert.equal(
            await page.locator('#matchups button').count(),
            extra ? 5 : arm === 'both' ? 16 : 8
          )
          assert.deepEqual(errors, [])
          comparisons += tests
          views++
        }
      }
    }
    assert.equal(views, 27)
    if (captures) {
      await page.locator('#detail').scrollIntoViewIfNeeded()
      await page.screenshot({ path: join(captures, 'detail-' + width + '.png') })
    }
    console.log(width, views, 'views', comparisons, 'comparisons passed with all Journey selectors')
    await page.close()
  }
} finally {
  await browser.close()
}

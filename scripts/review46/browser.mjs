// Use only the public Import, Continue, Party and Market controls after
// funding each isolated test Journey. Never write to a player's profile.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { journey, townStock } from '../../src/journey/journey.ts'
import { encodeState } from '../../src/journey/direct.ts'
const dir = resolve(process.argv[2] ?? '.artifacts/review46')
mkdirSync(dir, { recursive: true })
const app = await preview({ preview: { host: '127.0.0.1', port: 4291, strictPort: true } })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
})
try {
  for (const seed of [15, 20]) {
    const phone = seed === 20
    const j = journey(seed, 0)
    j.party.wealth = 300
    const offer = townStock(j)[2]
    const name = offer.skill.name
    const p = await browser.newPage(
      phone
        ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
        : { viewport: { width: 960, height: 540 } }
    )
    p.setDefaultTimeout(30000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const btn = (name) => p.getByRole('button', { name, exact: true })
    const click = async (locator) => (phone ? locator.tap() : locator.click())
    const back = async () => click(btn('Back'))
    const start = async () => {
      await click(btn('Continue'))
      await click(p.locator('.saves button').first())
      await btn('Market').waitFor()
    }
    const screen = async (tag) => p.screenshot({ path: resolve(dir, tag + '.png') })
    const desk = p.locator('.desk .scroll')
    const fit = async () => assert.equal(await desk.evaluate((e) => e.scrollWidth - e.clientWidth), 0)
    try {
      await p.goto('http://127.0.0.1:4291/MUTTS-Crawl/')
      await click(btn('Manage Saves'))
      await p
        .locator('input[type=file]')
        .setInputFiles({
          name: 'review.json',
          mimeType: 'application/json',
          buffer: Buffer.from(encodeState(j)),
        })
      await btn('Export').waitFor()
      await back()
      await start()
      await click(btn('Market'))
      const buy = btn('Buy ' + name + ' · 200¤')
      await buy.waitFor()
      const service = p.locator('.desk .service').filter({ has: buy })
      if (offer.independent) await click(service.locator('summary'))
      const other = offer.independent?.skills[0] ?? offer.attachments[0]
      await service.getByText(other.name, { exact: true }).first().waitFor()
      await service.evaluate((el) => el.scrollIntoView({ block: 'start' }))
      await fit()
      await screen('market-' + seed)
      await click(buy)
      await btn('Sold').waitFor()
      await btn('Sell · 50¤').waitFor()
      await fit()
      await back()
      await click(btn('Party'))
      await click(p.getByRole('button', { name: /^Equipment / }))
      await p.locator('.collection').getByText(name, { exact: true }).first().waitFor()
      if (offer.independent) {
        await click(p.locator('.members button').last())
        await click(p.getByRole('button', { name: /^Skills / }))
        await p.locator('.collection').getByText(other.name, { exact: true }).first().waitFor()
      }
      await screen('party-' + seed)
      await p.reload()
      await start()
      await click(btn('Market'))
      await btn('Sold').waitFor()
      await fit()
      assert.equal(await p.getByText(/^Give to /).count(), 0)
      p.once('dialog', (d) => d.accept())
      await click(btn('Sell · 50¤'))
      await btn('Sell · 50¤').waitFor({ state: 'detached' })
      await p.getByText('150¤', { exact: true }).first().waitFor()
      assert(await btn('Sold').isDisabled())
      assert.deepEqual(errors, [])
      console.log(name, 'passed', phone ? 'mobile' : 'native')
    } catch (e) {
      await screen('error-' + seed)
      console.error((await p.locator('body').innerText()).slice(-480), errors)
      throw e
    } finally {
      await p.close()
    }
  }
} finally {
  await browser.close()
  await app.close()
}

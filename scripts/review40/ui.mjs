// Exercise an imported Journey in the production bundle, through the actual Party UI.
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { preview } from 'vite'
import {
  journey,
  encode,
  variedFlawGenerator,
  partnerGenerator,
  variedPartnerGenerator,
  currentGenerator,
} from '../../src/journey/journey.ts'
const server = await preview({
  configFile: false,
  root: process.argv[2] ?? process.cwd(),
  base: '/MUTTS-Crawl/',
  preview: { port: 4219, host: '127.0.0.1', strictPort: true },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  for (const mobile of [false, true]) {
    for (const [seed, choice, name, label, amount, signature] of [
      [48, 1, 'Tail Fin', 'Under 70% Wounded', 70],
      [1, 1, 'Coal Bed', 'Over 50% Wounded', 50],
      [16, 2, 'Wisp', 'Support', 0],
      [1457684129, 2, 'Wisp', 'Self-Directed', 0],
      [1457684129, 2, 'Wisp', 'Stationary', 0, 'Pin to the Bank'],
      [2571255623, 0, 'Patter', '2 Targets', 0, 'Hide the Trail'],
      [3098215656, 0, 'Rattle', 'Over 20% Wounded', 20, 'Stitch the Gap'],
    ]) {
      const v = signature
        ? currentGenerator
        : seed === 1457684129
          ? variedPartnerGenerator
          : mobile && amount
            ? variedFlawGenerator
            : partnerGenerator
      const j = journey(seed, choice, undefined, undefined, v)
      const p = await browser.newPage({
        isMobile: mobile,
        hasTouch: mobile,
        viewport: mobile ? { width: 854, height: 390 } : { width: 1100, height: 650 },
        deviceScaleFactor: mobile ? 2 : 1,
      })
      p.setDefaultTimeout(10000)
      const button = (name) => p.getByRole('button', { name, exact: true })
      const select = async (el) => (mobile ? el.tap() : el.press('Enter'))
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      await p.goto('http://127.0.0.1:4219/MUTTS-Crawl/')
      await select(button('Manage Saves'))
      await p.locator('input[type=file]').setInputFiles({
        name: 'play.json',
        mimeType: 'application/json',
        buffer: Buffer.from(encode(j)),
      })
      await button('Export').waitFor()
      await select(button('Back'))
      await select(button('Continue'))
      await select(p.locator('.saves button'))
      await select(button('Party'))
      await select(p.locator('.collection button').filter({ hasText: name }).first())
      const tag = button('[' + label + ']')
      await tag.waitFor()
      await select(tag)
      const pop = p.locator('.tip:popover-open')
      await pop.waitFor()
      if (signature) assert((await p.locator('dialog').innerText()).includes(signature))
      if (amount) assert((await pop.innerText()).includes(amount + '% of your Defeat Threshold'))
      else if (!signature)
        assert.match(
          await p.locator('dialog').innerText(),
          v === variedPartnerGenerator ? /Crack the Shell/ : /Thin Glass/
        )
      assert.doesNotMatch(await p.locator('dialog').textContent(), /×10\)%/)
      assert(await p.locator('dialog').evaluate((n) => n.scrollWidth <= n.clientWidth))
      assert.deepEqual(errors, [])
      await p.screenshot({
        path:
          (signature ? '.artifacts/review42/' : '.artifacts/review40/') +
          (mobile ? 'touch' : 'desktop') +
          seed +
          '.png',
      })
      console.log(v, mobile ? 'touch' : 'keyboard', name, label)
      await p.close()
    }
  }
} finally {
  await browser.close()
  await server.close()
}

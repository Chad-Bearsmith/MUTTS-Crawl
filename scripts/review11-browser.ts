// Verify guardian interactions against the packaged Journey.
import { preview } from 'vite'
import { chromium, expect } from '@playwright/test'
import { strict as assert } from 'node:assert'
import { encode, slot } from '../src/journey/journey.ts'
import { valleyJourney as journey } from './valley-fixture.ts'
import { here } from '../src/dungeon/explore.ts'
import { approach, use, visit } from './play-route.ts'
assert.equal(slot, 'journey-v17')
const server = await preview({
  preview: { host: '127.0.0.1', port: 4179, strictPort: true },
})
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  for (const phone of [false, true]) {
    const page = await browser.newPage(
      phone
        ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }
        : {
            viewport: { width: 960, height: 540 },
            screen: { width: 1920, height: 1080 },
            hasTouch: true,
          }
    )
    page.setDefaultTimeout(18000)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    let seed = 0,
      j
    do {
      j = visit(journey(seed++, 0), phone ? 3 : 2)
    } while (j.dungeon!.depth !== 1 || j.dungeon!.goal === 'seal')
    j = use(use(j, 2), 3)
    const m = here(j.dungeon!),
      guard = m.spawns.findIndex((s) => s.guardian)
    assert(guard >= 0)
    const save = encode(phone ? approach(j, guard, true) : approach(j, 1))
    await page.goto(server.resolvedUrls!.local[0])
    await button('Manage Saves').tap()
    await page
      .locator('input[type=file]')
      .setInputFiles({ name: 'sample.json', mimeType: 'application/json', buffer: Buffer.from(save) })
    await button('Export').waitFor()
    await button('Back').tap()
    await button('Continue').tap()
    await page.locator('.saves button').first().tap()
    await page.locator('.explore-panel button').nth(1).waitFor()
    await expect(page.locator('.explore-panel button').nth(1)).toBeEnabled({ timeout: 12000 })
    await page.locator('.map-hit').tap()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('Defeat the guardian at the objective.')
    await expect(dialog).toContainText('+30 Wealth')
    await expect(dialog).not.toContainText(/Power Value|Power Band|[0-9]+ BP/)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    if (phone) await button('Enemy').tap()
    else await page.keyboard.press('Space')
    await expect(dialog).toContainText(
      phone ? 'This guardian protects the objective.' : 'Defeat the guardian first.'
    )
    if (phone) {
      await expect(dialog).toContainText('Victory +10 Wealth')
      await button('Fight').tap()
      await button('Menu').waitFor()
      await button('Menu').tap()
      await button('Flee').tap()
      await button('Flee').last().tap()
      await button('Leave Town').waitFor()
    }
    assert.deepEqual(errors, [])
    console.log('Passed', phone ? 'phone' : 'desktop', seed - 1, j.dungeon!.goal)
    await page.close()
  }
} finally {
  await browser.close()
  server.httpServer.close()
}

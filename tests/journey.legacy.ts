import { test, expect, type Page } from '@playwright/test'
import { clearBelfry } from '../scripts/belfry.ts'
import { encode, journey } from '../src/journey/journey.ts'
import { readFile } from 'node:fs/promises'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
test.use({ reducedMotion: 'reduce', viewport: { width: 1024, height: 576 } })
async function start(p: Page, seed: number) {
  await p.goto('./#journey')
  await button(p, 'New Journey').click()
  await p.getByLabel('Journey Seed').fill(String(seed))
  await button(p, 'Start Journey').press('Enter')
  await expect(p.getByTitle('Saved Locally')).toHaveCount(1)
}
test('Journey · touch, offline Reward, reload and paired Independent fusion', async ({
  browser,
  baseURL,
}) => {
  const ctx = await browser.newContext({
    baseURL,
    hasTouch: true,
    reducedMotion: 'reduce',
    viewport: { width: 320, height: 680 },
  })
  try {
    const p = await ctx.newPage()
    p.on('dialog', (dialog) => dialog.accept())
    const tap = (name: string) => button(p, name).tap()
    await start(p, 344)
    await tap('Depart')
    await tap('Beacon')
    await tap('Begin Beacon · Win 10¤')
    await tap('Combat Zone V')
    await tap('Deploy')
    await tap('Light the Beacon · 1 AP')
    await expect(p.getByTitle('Saved Locally')).toHaveCount(1)
    await p.waitForFunction(() => !!navigator.serviceWorker.controller)
    await ctx.setOffline(true)
    await p.reload()
    await tap('Light the Beacon · 1 AP')
    await tap('Collect Rewards')
    await expect(p.locator('dialog')).toContainText('Lantern Echo')
    await expect(p.getByTitle('Saved Locally')).toHaveCount(1)
    await p.reload()
    await tap('Rewards')
    await expect(p.locator('dialog')).toContainText('Quill Thrust')
    await tap('Accept Reward')
    await tap('Return to Town')
    await expect(p.locator('.place')).toContainText('110¤')
    await tap('Fusion')
    await p.locator('select').first().selectOption({ index: 5 })
    await expect(p.locator('dialog')).toContainText(
      'Lost permanently · Lantern Echo, Quill Thrust, Unsteady'
    )
    await p.locator('select').last().selectOption({ index: 1 })
    await tap('Fuse · 100¤')
    await tap('Confirm +25 BP')
    await tap('Confirm +25 BP')
    await expect(p.locator('.place')).toContainText('10¤')
    await tap('Depart')
    await tap('Begin Skirmish · Win 10¤')
    await expect(p.getByTitle('Saved Locally')).toHaveCount(1)
    await p.reload()
    await expect(button(p, 'Deploy')).toBeVisible()
  } finally {
    await ctx.close()
  }
})
test('Journey · evolution, replay, import and an unrestricted second Rest', async ({ page: p }) => {
  await start(p, 53)
  p.on('dialog', (d) => d.accept())
  const click = (name: string) => button(p, name).click()
  await click('Menu')
  await p
    .getByLabel('Import Journey')
    .setInputFiles({
      name: 'clear.json',
      mimeType: 'application/json',
      buffer: Buffer.from(encode(clearBelfry(journey(53, 0)))),
    })
  await click('Training')
  await click('Pip · 10¤')
  await click('Train · 10¤')
  await click('Pip · Roll')
  await click('[Detached]')
  await click('Confirm +4 BP')
  await expect(p.locator('.forms img')).toHaveCount(2)
  await expect(p.getByTitle('Saved Locally')).toHaveCount(1)
  await p.reload()
  await click('Evolution')
  await click('Adopt Pip Wanderer')
  await click('Menu')
  const downloading = p.waitForEvent('download')
  await click('Export Journey')
  const file = await downloading
  const buffer = await readFile(await file.path())
  await click('Close')
  for (let i = 0; i < 2; i++) {
    await click('Rest')
    await click('Full Rest · Free')
  }
  await expect(button(p, 'Training')).toHaveCount(0)
  await expect(p.locator('.place')).toContainText('120¤')
  await click('Menu')
  await p
    .getByLabel('Import Journey')
    .setInputFiles({ name: 'journey.json', mimeType: 'application/json', buffer })
  await expect(p.locator('.place')).toContainText('120¤')
  await p.locator('.journal-card').click()
  await expect(p.locator('dialog')).toContainText('Pip Wanderer')
})

import { test, expect, type Page } from '@playwright/test'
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
    await tap('Market')
    await tap('Buy Springwater Tonic · 20¤')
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
    await expect(p.locator('.place')).toContainText('90¤')
    await tap('Fusion')
    await p.locator('select').first().selectOption({ index: 5 })
    await expect(p.locator('dialog')).toContainText(
      'Lost permanently · Lantern Echo, Quill Thrust, Unsteady'
    )
    await p.locator('select').last().selectOption({ index: 1 })
    await tap('Fuse · 20¤')
    await tap('Confirm +25 BP')
    await tap('Confirm +25 BP')
    await expect(p.locator('.place')).toContainText('70¤')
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
  await click('Rest & Train')
  await click('Pip · 10¤')
  await click('Rest & Train · 10¤')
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
  await click('Rest & Train')
  await click('Health · 2¤')
  await click('Rest & Train · 2¤')
  await click('Health · Roll')
  await p.getByRole('button', { name: /Confirm \+/ }).click()
  await expect(p.locator('.place')).toContainText('88¤')
  await click('Menu')
  await p
    .getByLabel('Import Journey')
    .setInputFiles({ name: 'journey.json', mimeType: 'application/json', buffer })
  await expect(p.locator('.place')).toContainText('90¤')
  await p.locator('.journal-card').click()
  await expect(p.locator('dialog')).toContainText('Pip Wanderer')
})

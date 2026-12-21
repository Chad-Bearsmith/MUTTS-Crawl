import { test, expect } from '@playwright/test'
import { earnedRemoval } from '../scripts/zone-study/earned.ts'
import { encode } from '../src/journey/journey.ts'

for (const phone of [false, true])
  test.describe(phone ? 'landscape phone' : 'desktop', () => {
    test.use(
      phone
        ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
        : { viewport: { width: 960, height: 540 }, hasTouch: true }
    )
    test('Environmental Zones · inspect, target, remove and resume a shared effect', async ({
      page,
    }) => {
      test.setTimeout(90000)
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      const raw = encode(earnedRemoval())
      await page.goto('./')
      await button('Manage Saves').tap()
      await page
        .locator('input[type=file]')
        .setInputFiles({ name: 'journey.json', mimeType: 'application/json', buffer: Buffer.from(raw) })
      await expect(button('Export')).toBeVisible({ timeout: 20000 })
      await button('Back').tap()
      const markers = page.locator('.source-mark')
      const resume = async () => {
        await button('Continue').tap()
        await page.locator('.saves button').first().tap()
        await expect(markers).toHaveCount(2, { timeout: 20000 })
      }
      await resume()
      await expect(markers).toHaveText(['EZ', 'EZ'])
      const capture = async (name: string) => {
        if (process.env.CAPTURES)
          await page.locator('.game-window').screenshot({
            path: process.env.CAPTURES + '/zones-' + (phone ? 'phone' : 'desktop') + '-' + name + '.png',
          })
      }
      await capture('field')
      const box = await markers.first().boundingBox()
      expect(Math.round(box!.width * (phone ? 3 : 1))).toBe(phone ? 96 : 48)
      if (phone) await markers.first().tap()
      else await markers.first().press('Enter')
      const dialog = page.getByRole('dialog', { name: 'Cinder Vent' })
      await expect(dialog).toContainText('Recurring Fire')
      await expect(dialog).toContainText('Hinder Action')
      await expect(dialog).toContainText('Zones II · IV')
      await expect(dialog).toContainText('[Interactable]')
      await expect(dialog.locator('.Bane')).toHaveCount(2)
      await capture('inspect')
      await button('Close').tap()
      for (let i = 0; i < 12 && !(await button('Action Skills').innerText()).includes('Unweave'); i++)
        await button('Next Skill').tap()
      await expect(button('Action Skills')).toContainText('Unweave')
      await markers.last().tap()
      await button('Target Cinder Vent').tap()
      await expect(page.locator('.source-mark[data-targeted=true]')).toHaveCount(2)
      await capture('target')
      await page.locator('.use').tap()
      await page.locator('.removal-list button').filter({ hasText: 'Recurring Fire' }).tap()
      await page.locator('.removal-actions button').last().tap()
      await button('Continue').tap()
      await markers.first().tap()
      await expect(dialog).not.toContainText('Recurring Fire')
      await expect(dialog).toContainText('Hinder Action')
      await button('Close').tap()
      await button('Menu').tap()
      await expect(button('Return to Title')).toBeEnabled()
      await page.reload()
      await resume()
      await markers.last().tap()
      await expect(dialog).not.toContainText('Recurring Fire')
      await expect(dialog).toContainText('Hinder Action')
      expect(errors).toEqual([])
    })
  })

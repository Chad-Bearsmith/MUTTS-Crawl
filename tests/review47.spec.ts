import { expect, test } from '@playwright/test'
import { journey } from '../src/journey/journey.ts'
import { encodeState } from '../src/journey/direct.ts'
import { stepParty } from '../src/rules/party.ts'
import { linkedTool } from '../src/journey/merchandise.ts'
import { stock } from '../src/journey/goods.ts'

for (const phone of [false, true]) {
  const device = phone ? 'phone' : 'desktop'
  test.describe('47 · ' + device, () => {
    test.use(
      phone
        ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }
        : { viewport: { width: 960, height: 540 } }
    )
    test('Market · high-tier prices, actual balance and the resale floor', async ({ page }) => {
      test.setTimeout(90000)
      const j = journey(12, 0)
      // Simulate an already stocked shelf and a funded wallet.
      if (!j.market.owned) throw Error('Missing snapshot')
      j.market.limit = 300
      j.party.wealth = 140000
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const press = async (name: string) => (phone ? button(name).tap() : button(name).click())
      await page.goto('./')
      await press('Manage Saves')
      await page.locator('input[type=file]').setInputFiles({
        name: 'market.json',
        mimeType: 'application/json',
        buffer: Buffer.from(encodeState(j)),
      })
      await button('Export').waitFor()
      await press('Back')
      await press('Continue')
      await page.locator('.saves button').first().click()
      await press('Market')
      const desk = page.locator('.desk .scroll')
      await expect(desk).toContainText('300 BP')
      await press('Buy Waystone · 46950¤')
      await press('Buy Gull Whistle · 78200¤')
      await expect(desk).toContainText('14850¤')
      await press('Back')
      await press('Fusion')
      await press('Equipment')
      await expect(desk).toContainText('Waystone → 313 BP')
      await expect(desk).toContainText('6275 Wealth after Fusion')
      await expect(button('Fuse · 8575¤')).toBeEnabled()
      expect(await desk.evaluate((n) => n.scrollWidth - n.clientWidth)).toEqual(0)
      if (process.env.CAPTURES)
        await page.screenshot({ path: process.env.CAPTURES + '/47-' + device + '-high.png' })
      const choices = desk.locator('select')
      await expect(choices.last()).toBeDisabled()
      await choices.first().selectOption('1')
      await expect(desk).toContainText('Gull Whistle → 313 BP')
      await expect(button('Fuse · 31250¤')).toBeDisabled()
      await choices.first().selectOption('0')
      await expect(button('Fuse · 8575¤')).toBeEnabled()
    })
    test('Equipment Fusion keeps a linked set through a saved Tag choice', async ({ page }) => {
      test.setTimeout(120000)
      const j = journey(12, 0)
      j.party.wealth = 1500
      for (const item of [linkedTool(1, false), linkedTool(5, true, 175), stock(2, 1)[1]])
        j.party = stepParty(j.party, { type: 'buyEquipment', ...item })
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const press = async (name: string) => (phone ? button(name).tap() : button(name).click())
      const resume = async () => {
        await press('Continue')
        await page.locator('.saves button').first().click()
      }
      const desk = page.locator('.desk .scroll')
      const shot = async (tag: string) => {
        await expect(desk).toBeVisible()
        expect(await desk.evaluate((n) => n.scrollWidth - n.clientWidth)).toEqual(0)
        if (process.env.CAPTURES)
          await page.screenshot({ path: process.env.CAPTURES + '/47-' + device + '-' + tag + '.png' })
      }
      await page.goto('./')
      await press('Manage Saves')
      await page.locator('input[type=file]').setInputFiles({
        name: 'gear.json',
        mimeType: 'application/json',
        buffer: Buffer.from(encodeState(j)),
      })
      await button('Export').waitFor()
      await press('Back')
      await resume()
      await press('Fusion')
      await press('Equipment')
      await expect(desk.locator('select')).toHaveCount(2)
      await expect(desk).toContainText('Frost Grip')
      await expect(desk).toContainText('Lost permanently · Coal Lance, Fire Grip')
      await expect(desk.locator('option')).toHaveCount(2)
      await expect(desk.locator('select:enabled')).toHaveCount(0)
      await expect(desk).toContainText('Ice Lance → 138 BP')
      await shot('preview')
      await desk.locator('summary').click()
      await desk.evaluate((n) => (n.scrollTop = n.scrollHeight))
      await shot('loss')
      page.once('dialog', (d) => d.dismiss())
      await press('Fuse · 10¤')
      await expect(button('Fuse · 10¤')).toBeVisible()
      page.once('dialog', (d) => d.accept())
      await press('Fuse · 10¤')
      const options = desk.locator('.growth-list button')
      await expect(options).toHaveCount(4)
      const before = await options.allTextContents()
      await press('Menu')
      await page.getByText('Saved Locally', { exact: true }).waitFor()
      await page.reload()
      await resume()
      await expect(options).toHaveCount(4)
      expect(await options.allTextContents()).toEqual(before)
      expect((await desk.locator('option').allTextContents()).join(' ')).not.toMatch(
        /No Improvement|Transferable/
      )
      await options.nth(2).click()
      await desk.locator('.growth-list').evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await shot('upgrade')
      await press('Confirm +63 BP')
      await press('Keep Ice Lance')
      await press('Party')
      await page.getByRole('button', { name: /^Equipment / }).click()
      const kit = page.locator('.collection')
      await expect(kit).toContainText('Ice Lance')
      await expect(kit).toContainText('Frost Grip')
      await expect(kit).not.toContainText('Coal Lance')
      await kit.getByRole('button', { name: /Ice Lance/ }).click()
      await expect(page.getByRole('dialog')).toContainText('138 BP')
      expect(errors).toEqual([])
    })
  })
}

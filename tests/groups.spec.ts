// Earned parties from scripts/review23/progression.mjs, saved with SRD 42 Health beside
// the first optional group. Exercise the actual import, renderer and controls.
import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
test.use({ viewport: { width: 960, height: 540 }, hasTouch: true, reducedMotion: 'reduce' })
for (const [seed, size] of [
  [36, 2],
  [23, 4],
]) {
  test('Review 21 · approach, inspect and target ' + size + ' Enemies', async ({ page }) => {
    test.setTimeout(150000)
    page.setDefaultTimeout(45000)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const shot = async (name: string) => {
      if (process.env.CAPTURES)
        await page.screenshot({ path: process.env.CAPTURES + '/' + seed + name + '.png' })
    }
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('./')
    await button('Manage Saves').click()
    await page.locator('input[type=file]').setInputFiles({
      name: 'group.json',
      mimeType: 'application/json',
      buffer: readFileSync('tests/fixtures/journey-' + seed + '.json'),
    })
    await button('Export').waitFor({ timeout: 45000 })
    await button('Back').click()
    await button('Continue').click()
    // The patrol can leave interaction range during a slow screenshot.
    // Keep the saved position until Fight. review44.spec covers real idle ticks.
    const clock = Date.now()
    await page.clock.install({ time: clock })
    await page.clock.pauseAt(clock + 60000)
    await page.locator('.saves button').first().click({ timeout: 60000 })
    await button('Enemy').waitFor({ timeout: 45000 })
    // Let the painter render its first frame before capturing the map.
    await expect
      .poll(
        async () => {
          await page.clock.runFor(32)
          return page.locator('.explore-field [role=status]').isHidden()
        },
        { timeout: 45000 }
      )
      .toBe(true)
    await shot('map')
    await page.keyboard.press('Space')
    await button('Fight').waitFor({ timeout: 5000 })
    await shot('approach')
    await expect(page.locator('.scout-list .target-row')).toHaveCount(size)
    await expect(page.locator('.scout-list')).not.toContainText(/Skills|Flaws|BP/)
    await page.keyboard.press('Escape')
    await button('Enemy').tap()
    await button('Fight').tap()
    await page.clock.resume()
    await button('Deploy').waitFor()
    const log = button('Battle Log')
    await expect(log).toContainText('Deployment Round')
    await expect(log).toHaveAccessibleDescription('Deployment Round')
    await shot('deploy')
    await log.click()
    const journal = page.getByRole('dialog', { name: 'Battle Log' })
    await expect(journal.locator('.log-who')).toContainText('Deployment Round')
    await expect(journal.locator('.ledger')).toContainText('Deployment Round')
    await page.keyboard.press('Escape')
    await button('Deploy').click()
    for (let n = 0; n < 20 && (await button('Continue').isVisible()); n++)
      await button('Continue').click()
    await button('Choose Target').waitFor({ timeout: 5000 })
    await expect(log).toContainText('Round 1')
    await expect(log).toHaveAccessibleDescription('Round 1')
    await shot('turn')
    await log.click()
    await expect(journal.locator('.log-who')).toContainText('Round 1')
    await expect(journal.locator('.ledger')).toContainText('Deployment Round')
    await expect(journal.locator('.ledger')).toContainText('Round 1')
    await expect(journal).not.toContainText(/Round 0|Surprise/)
    await shot('round-log')
    await page.keyboard.press('Escape')
    await button('Choose Target').tap()
    const rows = page.locator('.target-row')
    await rows.first().waitFor({ timeout: 5000 })
    await shot('picker')
    await expect(rows).toHaveCount(Math.min(4, 1 + size))
    const overflow = await page
      .locator('.rollcall,.rollcall .people,.target-row,.turn-page')
      .evaluateAll((items) =>
        items
          .filter((i) => i.scrollHeight > i.clientHeight || i.scrollWidth > i.clientWidth)
          .map((i) => [i.className, i.scrollWidth, i.clientWidth, i.scrollHeight, i.clientHeight])
      )
    expect(overflow).toEqual([])
    if (size === 4) {
      await button('Next ▸').tap()
      await shot('next')
      await button('◂ Prev').tap()
    }
    await button('Back').tap()
    const keys = page.locator('.fighter.reticle')
    const original = await keys.first().getAttribute('data-unit')
    await page.keyboard.press('ArrowDown')
    await shot('aim')
    if (size === 2) expect(await keys.first().getAttribute('data-unit')).not.toBe(original)
    await button('Choose Target').click()
    await button('Select').click()
    await expect(button('End Turn')).toBeVisible()
    await page.locator('.columns button:enabled b').first().tap({ timeout: 4000 })
    await expect(button('All Zones')).toBeVisible()
    await button('All Zones').click()
    await page.keyboard.press('Escape')
    await expect(button('End Turn')).toBeVisible()
    expect(original).toBeTruthy()
    expect(errors).toEqual([])
  })
}

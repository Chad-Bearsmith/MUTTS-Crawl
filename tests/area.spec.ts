// Reuse the approved demonstration purchases, with the live controls and
// combat engine. Never add test routes to the Journey.
import { test, expect } from '@playwright/test'
import { build } from 'vite'
import { readdirSync } from 'node:fs'
let script: string
test.beforeAll(async () => {
  const result = await build({
    configFile: false,
    logLevel: 'error',
    publicDir: false,
    define: { 'process.env.NODE_ENV': '"production"' },
    build: {
      write: false,
      lib: { entry: 'scripts/review23/fixture.jsx', formats: ['es'], name: 'CombatProbe' },
    },
  })
  const output = Array.isArray(result) ? result[0] : result
  if (!('output' in output)) throw Error('No combat fixture')
  script = output.output[0].code
})
test.use({ viewport: { width: 960, height: 540 }, reducedMotion: 'reduce', hasTouch: true })
for (const [scene, name] of [
  [4, 'Flashover'],
  [2, 'Firebreak'],
  [6, 'Forked Flame'],
] as const) {
  test('Review 21 · ' + name + ' targets in the live combat panel', async ({ page, baseURL }) => {
    page.setDefaultTimeout(6000)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const css = readdirSync('dist/assets').find((f) => f.endsWith('.css'))
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('**/combat-fixture*', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body:
          '<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="./assets/' +
          css +
          '"><div id="root"></div>',
      })
    )
    await page.goto(baseURL + 'combat-fixture#' + scene)
    await page.route('**/combat-probe.js', (route) =>
      route.fulfill({ contentType: 'text/javascript', body: script })
    )
    await page.addScriptTag({ type: 'module', url: baseURL + 'combat-probe.js' })
    await page.waitForSelector('.group-play')
    await button('Action Skills').click()
    await button('Select ' + name).click()
    await button('Choose Target').tap()
    const rows = page.locator('.target-row')
    const selected = page.locator('.target-row[aria-pressed=true]')
    if (scene === 4) {
      await expect(selected).toHaveCount(2)
      await rows.first().click()
      await expect(selected).toHaveCount(3)
      await button('Select').click()
      await page.locator('button.use').tap()
      await expect(page.getByRole('dialog')).toContainText('Rowan')
      await button('Back').tap()
      await button('Choose Target').click()
      await rows.first().click()
    } else {
      await expect(selected).toHaveCount(1)
      await page
        .locator('.target-row[aria-pressed=false]:enabled')
        .filter({ hasNotText: 'Rowan' })
        .first()
        .tap()
    }
    await expect(selected).toHaveCount(2)
    await button('Select').click()
    await expect(page.locator('.fighter.reticle')).toHaveCount(2)
    await page.locator('button.use').tap()
    await expect(button('Continue')).toBeVisible()
    if (process.env.CAPTURES) await page.screenshot({ path: process.env.CAPTURES + '/' + name + '.png' })
    expect(errors).toEqual([])
    if (scene === 6) {
      for (let i = 0; i < 8 && (await button('Continue').isVisible()); i++)
        await button('Continue').click()
      await expect(button('Collect Rewards')).toBeVisible()
      await expect(page.locator('.page')).toContainText('+10 Wealth')
    }
  })
}

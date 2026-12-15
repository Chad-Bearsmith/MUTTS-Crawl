import { test, expect, type Page } from '@playwright/test'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
test.use({ reducedMotion: 'reduce', viewport: { width: 1024, height: 576 } })
async function start(p: Page) {
  p.on('dialog', (d) => d.accept())
  await p.goto('./#journey')
  await button(p, 'New Journey').click()
  await p.getByLabel('Journey Seed').fill('3')
  await button(p, 'Start Journey').click()
  await button(p, 'Flooded Belfry').click()
  await button(p, 'Enter Dungeon').click()
  await expect(button(p, 'Town Exit')).toBeVisible()
}
test('Journey · a fresh profile can use Tideglass, pick any solo tier and enter a Moonlit Belfry', async ({
  page: p,
}) => {
  const click = (name: string) => button(p, name).click()
  await p.goto('./#journey')
  await click('Menu')
  await click('Discoveries')
  await expect(p.locator('dialog')).toContainText('Explore the Belfry to earn achievements.')
  await click('Tideglass Colors · Off')
  await expect(button(p, 'Tideglass Colors · On')).toBeVisible()
  await click('Close')
  await click('New Journey')
  await p.getByLabel('Journey Seed').fill('3')
  await click('Start Journey')
  await click('Depart')
  for (const kind of ['Elite', 'Boss']) {
    await click(kind)
    await expect(p.locator('dialog')).toContainText('Basic ' + kind)
  }
  await click('Close')
  await click('Flooded Belfry')
  await expect(button(p, 'Guardian Challenge · Boss')).toBeEnabled()
  await click('Moonlit Belfry')
  await expect(button(p, 'Town Exit')).toBeVisible()
})
test('Belfry · touch, keyboard, pause, offline map, physical return and permanent discoveries', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    viewport: { width: 320, height: 680 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  try {
    const p = await context.newPage()
    const tap = (name: string) => button(p, name).tap()
    await start(p)
    await tap('South')
    await expect(button(p, 'Floor Map')).toBeVisible()
    for (let i = 0; i < 11; i++) await p.keyboard.press('ArrowDown')
    await expect(button(p, 'Sluice Wheel')).toBeVisible()
    await p.keyboard.press('m')
    await p.keyboard.press('ArrowUp')
    await expect(p.locator('dialog')).toContainText('Flooded')
    await tap('Close')
    await tap('Sluice Wheel')
    await expect(p.getByRole('status')).toContainText('Shortcut open')
    await p.waitForFunction(() => !!navigator.serviceWorker.controller)
    await expect(p.getByTitle('Saved Locally')).toHaveCount(1)
    await context.setOffline(true)
    await p.reload()
    await tap('Open Map')
    await expect(p.locator('dialog')).toContainText('Drained')
    await tap('Close')
    for (let i = 0; i < 12; i++) await p.keyboard.press('w')
    await tap('Town Exit')
    await tap('Revisit Belfry')
    await expect(button(p, 'Regenerate Dungeon')).toHaveCount(0)
    await tap('Revisit Dungeon')
    await tap('Open Map')
    await expect(p.locator('dialog')).toContainText('Drained')
    await tap('Close')
    await tap('Menu')
    await tap('Discoveries')
    await expect(p.locator('dialog')).toContainText('Waterwright')
    await tap('Tideglass Colors · Off')
    await tap('Close')
    await tap('Menu')
    await tap('New Journey')
    await tap('Start Journey')
    await tap('Menu')
    await tap('Discoveries')
    await expect(button(p, 'Tideglass Colors · On')).toBeVisible()
  } finally {
    await context.close()
  }
})
test('Belfry · import a stationary encounter, inspect Mist, back away, deploy and resume offline', async ({
  page: p,
  context,
}) => {
  await start(p)
  const click = (name: string) => button(p, name).click()
  await click('Menu')
  // Seed 16, first floor. Walk to the Watch.
  const route = [
    [0, 2],
    [1, 29],
    [0, 2],
    [1, 1],
    [0, 1],
    [1, 5],
    [0, 9],
    [1, 2],
  ]
  const history = [{ type: 'enter' }, ...route.map(([dir, count]) => ({ type: 'walk', dir, count }))]
  await p.locator('input[type=file]').setInputFiles({
    name: 'encounter.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 'journey-v2', seed: 16, choice: 0, history })),
  })
  await click('Scout Enemy')
  await expect(p.locator('dialog')).toContainText('Magnitude 5 [Blind]')
  await click('Back Away')
  await p.keyboard.press('e')
  await click('Engage')
  await expect(p.locator('.tower .mist')).toContainText('[Blind] 5')
  await click('Combat Zone I')
  await expect(button(p, 'Combat Zone I')).toContainText('2')
  await click('Deploy')
  await p.waitForFunction(() => !!navigator.serviceWorker.controller)
  await expect(p.getByTitle('Saved Locally')).toHaveCount(1)
  await context.setOffline(true)
  await p.reload()
  await expect(p.locator('.tower .mist')).toBeVisible()
  await expect(button(p, 'Deploy')).toHaveCount(0)
  await expect(p.locator('.objective-strip')).toContainText('Sluice Breached')
})

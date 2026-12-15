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
    await expect(p.locator('.controls .do').last()).toHaveText(/Sluice Wheel|Nearby/)
    await p.keyboard.press('m')
    await p.keyboard.press('ArrowUp')
    await expect(p.locator('dialog')).toContainText('Flooded')
    await tap('Close')
    await p.locator('.controls .do').last().tap()
    if (await p.getByRole('dialog', { name: 'Nearby' }).isVisible()) await tap('Sluice Wheel')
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
    await tap('Flooded Belfry')
    await expect(button(p, 'Regenerate Dungeon')).toHaveCount(0)
    await tap('Enter Dungeon')
    await tap('Open Map')
    await expect(p.locator('dialog')).toContainText('Flooded')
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
    buffer: Buffer.from(JSON.stringify({ version: 'journey-v3', seed: 16, choice: 0, history })),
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
test('Downtime · independent activities survive offline reload, a clear offers exactly one Training', async ({
  page: p,
  context,
}) => {
  await start(p)
  const click = (name: string) => button(p, name).click()
  await click('Downtime · 3 Left')
  await click('Begin Downtime Scene')
  await button(p, 'Rest · Clear Fatigue').last().click()
  await expect(button(p, 'Rest · Clear Fatigue')).toHaveCount(1)
  await p.waitForFunction(() => !!navigator.serviceWorker.controller)
  await expect(p.getByTitle('Saved Locally')).toHaveCount(1)
  await context.setOffline(true)
  await p.reload()
  await click('Resume Downtime')
  await click('Rest · Clear Fatigue')
  await click('End Scene')
  await expect(button(p, 'Downtime · 2 Left')).toBeVisible()
  const walk = async (dir: string, n: number) => {
    for (let i = 0; i < n; i++) await p.keyboard.press(dir)
  }
  await walk('s', 12)
  await p.keyboard.press('e')
  if (await p.getByRole('dialog', { name: 'Nearby' }).isVisible()) await click('Sluice Wheel')
  await walk('s', 1)
  await walk('a', 35)
  await click('Brass Key')
  await walk('a', 18)
  await click('Recover the Relic')
  await click('Town Lift')
  await click('Health & Stamina · 10¤')
  await click('Train · 10¤')
  await click('Stamina · Roll')
  await p.getByRole('button', { name: /Confirm \+/ }).click()
  await expect(p.locator('.place')).toContainText('120¤')
  await expect(button(p, 'Training')).toHaveCount(0)
  await click('Flooded Belfry')
  await click('Enter Dungeon')
  await expect(button(p, 'Downtime · 3 Left')).toBeEnabled()
})

test('Downtime · locked Critical, paid repeat and no consumable roll on a fully recovered Rowan', async ({
  page: p,
}) => {
  await start(p)
  const click = (name: string) => button(p, name).click()
  await click('Menu')
  // A real seed 16 win after buying a 5 Uses tonic. Replay to 83 Damage Value.
  const picks = [1, 2, 8, 0, 2, 2, 2, 2, 0, 0, 0, 2, 2, 2, 0, 0, 2, 2, 0, 0, 4, 2, 0, 0, 4, 2]
  const history = [
    { type: 'buy', index: 1 },
    { type: 'enter' },
    { type: 'walk', dir: 3, count: 15 },
    { type: 'engage', index: 0 },
    ...picks.map((index) => ({ type: 'pick', index })),
    { type: 'finish' },
  ]
  await p.locator('input[type=file]').setInputFiles({
    name: 'wounded.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 'journey-v3', seed: 16, choice: 0, history })),
  })
  await click('Downtime · 3 Left')
  await click('Begin Downtime Scene')
  // Two uses were spent during the encounter.
  await expect(p.locator('dialog')).toContainText('3 Uses Remaining')
  await click('Roll Once · Rowan')
  await expect(p.locator('dialog')).toContainText('Rolled 77')
  await expect(p.getByTitle('Saved Locally')).toHaveCount(1)
  await p.reload()
  await click('Resume Downtime')
  await expect(p.locator('dialog')).toContainText('Rolled 77')
  await click('Double Degrees')
  await expect(p.locator('dialog')).toContainText('2 Uses Remaining')
  await expect(p.locator('dialog')).toContainText('83 → 7')
  await click('Roll Once · Rowan')
  await expect(p.locator('dialog')).toContainText('1 Use Remaining')
  await expect(p.locator('dialog')).toContainText('7 → 0')
  await expect(button(p, 'Roll Once · Rowan')).toHaveCount(0)
  await click('End Scene')
  await expect(button(p, 'Downtime · 2 Left')).toBeEnabled()
})

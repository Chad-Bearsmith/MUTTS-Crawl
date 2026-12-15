import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
test.use({ reducedMotion: 'reduce', viewport: { width: 1024, height: 576 } })

test('Patrol · inspect, select a target by Zone, attack and restore an exported decision', async ({
  page: p,
}) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('dialog', (d) => d.accept())
  await p.goto('./')
  await button(p, 'Encounters').click()
  await button(p, 'Scout Enemies').click()
  await p.getByRole('button', { name: /^View Needle/ }).click()
  await expect(p.locator('.record-sheet')).toContainText('Basic Foe')
  await p.keyboard.press('Escape')
  await p.keyboard.press('Escape')
  await button(p, 'Deploy').press('Enter')
  await expect(p.locator('.fighter')).toHaveCount(5)
  await button(p, 'Combat Zone III').locator('b').click()
  await button(p, 'Choose Umbra Ibis Gryphon').click()
  await expect(button(p, 'Inspect Umbra Ibis Gryphon')).toBeVisible()
  await button(p, 'Action Skills').click()
  await button(p, 'Storm Surge').hover()
  await expect(p.getByRole('tooltip')).toContainText('Electric')
  await p.keyboard.press('Escape')
  await button(p, '[Attack]').hover()
  await expect(p.getByRole('tooltip')).toContainText('target')
  await button(p, 'Use · 1 AP').click()
  await button(p, 'Battle Log').click()
  await expect(p.getByRole('log')).toContainText('Storm Surge → Umbra Ibis Gryphon')
  await button(p, 'Close').click()
  const before = await p.locator('aside').innerText()
  await button(p, 'Menu').click()
  const waiting = p.waitForEvent('download')
  await button(p, 'Export Encounter').click()
  const file = await readFile(await (await waiting).path())
  expect(JSON.parse(file.toString()).picks).toHaveLength(2)
  await button(p, 'New Encounter').click()
  await button(p, 'Boss').click()
  await button(p, 'Start Encounter').click()
  await expect(p.locator('.scout img')).toHaveAttribute('data-look', 'golem')
  await button(p, 'Menu').click()
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'patrol.json', mimeType: 'application/json', buffer: file })
  await expect(p.getByRole('dialog')).toHaveCount(0)
  expect(await p.locator('aside').innerText()).toBe(before)
  expect(errors).toEqual([])
})

test('touch · light the Beacon in Zone III across an offline reload, then start a Boss fight', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    reducedMotion: 'reduce',
    viewport: { width: 320, height: 680 },
  })
  try {
    const p = await context.newPage()
    await p.goto('./#encounters')
    await button(p, 'New Encounter').tap()
    await p.getByLabel('Encounter Seed').fill('14')
    await button(p, 'Beacon').tap()
    await button(p, 'Build 2').tap()
    await button(p, 'Start Encounter').tap()
    await button(p, 'Combat Zone III').tap()
    await button(p, 'Deploy').tap()
    await button(p, 'Light the Beacon · 1 AP').tap()
    await expect(p.locator('.objective-strip')).toContainText('1/2 AP')
    await expect(p.getByTitle('Saved Locally')).toHaveCount(1)
    await p.waitForFunction(() => !!navigator.serviceWorker.controller)
    await context.setOffline(true)
    await p.setViewportSize({ width: 844, height: 390 })
    await p.reload()
    await expect(p.locator('.objective-strip')).toContainText('1/2 AP')
    await button(p, 'Light the Beacon · 1 AP').tap()
    await expect(p.locator('aside')).toContainText('Objective Complete')
    await button(p, 'New Encounter').tap()
    await button(p, 'Boss').tap()
    await button(p, 'Build 3').tap()
    await p.getByLabel('Encounter Seed').fill('3')
    await button(p, 'Start Encounter').tap()
    await button(p, 'Deploy').tap()
    await expect(p.locator('aside')).toContainText('Reaction')
    await expect(p.locator('.fighter img[data-look=golem]')).toHaveJSProperty('naturalWidth', 128)
    await button(p, 'Pass').tap()
    // The Boss's attack applied Recurring, opening its own Reaction window.
    await expect(p.locator('aside')).toContainText('Recurring → Rowan')
    await button(p, 'Pass').tap()
    await expect(p.locator('aside')).toContainText('After Resolution')
  } finally {
    await context.close()
  }
})

test('six combatants · command an Independent and retain the scene across reloads', async ({
  page: p,
}) => {
  await p.goto('./#encounters')
  await button(p, 'New Encounter').click()
  await p.getByLabel('Encounter Seed').fill('133')
  await button(p, 'Start Encounter').click()
  await button(p, 'Deploy').click()
  await expect(p.locator('.fighter')).toHaveCount(6)
  await expect(p.locator('.columns button')).toHaveCount(5)
  await button(p, 'Command Units').click()
  await button(p, 'Command Glim').click()
  await expect(button(p, 'Action Skills')).toContainText('Boulder Break')
  await button(p, 'Menu').click()
  const select = p.getByLabel('Battlefield', { exact: true })
  await select.selectOption({ label: 'Ember Foundry' })
  const region = await select.inputValue()
  await button(p, 'Close').click()
  await expect(p.getByTitle('Saved Locally')).toHaveCount(1)
  await p.reload()
  await expect(p.locator('.group-play')).toHaveAttribute('data-region', region)
  await expect(p.locator('.fighter')).toHaveCount(6)
})

test('simultaneous Recurring effects show the Damage type, Degrees and target', async ({ page: p }) => {
  await p.goto('./#encounters')
  await button(p, 'New Encounter').click()
  await p.getByLabel('Encounter Seed').fill('14')
  await button(p, 'Boss').click()
  await button(p, 'Build 2').click()
  await button(p, 'Start Encounter').click()
  await button(p, 'Deploy').click()
  await expect(button(p, 'Acid Damage · 20 Degrees → Bell Wisp')).toBeVisible()
  await button(p, 'Piercing Damage · 5 Degrees → Bell Wisp').click()
  await expect(p.locator('aside')).not.toContainText('player/')
})

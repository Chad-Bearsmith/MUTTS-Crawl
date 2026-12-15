import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { encode, journey, advance, restore } from '../src/journey/journey.ts'
import { presets } from '../src/world/style.ts'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function start(p: Page) {
  await p.goto('./#journey')
  await button(p, 'New Journey').click()
  await p.getByLabel('Journey Seed').fill('3')
  await button(p, 'Start Journey').click()
}
test.use({ viewport: { width: 1024, height: 576 }, reducedMotion: 'reduce' })
test('Windmill Hills · walk, pause, travel offline and transfer an appearance into the Kiln', async ({
  page: p,
  context,
  browser,
  baseURL,
}) => {
  test.setTimeout(90000)
  const click = (name: string) => button(p, name).click()
  await start(p)
  await click('Appearance')
  await click('Mariner')
  await click('Keep Hair')
  await click('Randomize')
  await expect(p.getByLabel('hair', { exact: true })).toHaveValue('1')
  await click('Mariner')
  await click('Save Appearance')
  await click('Explore')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('m')
  await expect(p.getByRole('dialog')).toContainText('Windmill Hills')
  await p.keyboard.press('ArrowUp')
  await p.keyboard.press('Escape')
  await expect(button(p, 'Bellwater')).toHaveCount(0)
  await p.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await p.reload()
  await click('Destinations')
  await p.locator('.destinations button').filter({ hasText: 'Sunken Kiln' }).click()
  await button(p, 'Sunken Kiln').click({ timeout: 22000 })
  await click('Enter Dungeon')
  await expect(p.getByLabel('Sunken Kiln')).toBeVisible()
  await expect(button(p, 'Downtime · 3 Left')).toBeEnabled()
  await click('Menu')
  const download = p.waitForEvent('download')
  await click('Export Journey')
  const buffer = await readFile(await (await download).path())
  const state = restore(buffer.toString())
  expect(state.looks.player.style).toEqual(presets.Mariner)
  expect(state.dungeon?.kiln).toBe(true)
  const phone = await browser.newPage({ baseURL, viewport: { width: 320, height: 680 }, hasTouch: true })
  try {
    await phone.goto('./#journey')
    await button(phone, 'Menu').tap()
    await phone
      .locator('input[type=file]')
      .setInputFiles({ name: 'journey.json', mimeType: 'application/json', buffer })
    await expect(phone.getByLabel('Sunken Kiln')).toBeVisible()
    await expect(phone.getByTitle('Saved Locally')).toBeVisible()
    await phone.reload()
    await expect(phone.getByLabel('Sunken Kiln')).toBeVisible()
  } finally {
    await phone.close()
  }
})
test('Town · tap to walk to the merchant and use the local service', async ({ browser, baseURL }) => {
  const p = await browser.newPage({ baseURL, hasTouch: true, viewport: { width: 320, height: 680 } })
  try {
    const tap = (name: string) => button(p, name).tap()
    await start(p)
    await tap('Walk Town')
    await tap('Open Map')
    await p.locator('.destinations button').filter({ hasText: 'Mira' }).tap()
    await tap('Talk · Mira')
    await tap('Market')
    await expect(p.getByRole('dialog')).toContainText('Crook')
    await tap('Close')
    await tap('Town Menu')
    await expect(button(p, 'Rest')).toBeEnabled()
  } finally {
    await p.close()
  }
})

test('Kiln · the furnace stage and custom portrait survive offline deployment', async ({
  page: p,
  context,
}) => {
  // Seed 3 has a stationary Enemy east of the first gate.
  let j = advance(journey(3, 0), { type: 'dress', style: presets.Twilight })
  j = advance(j, { type: 'enter', kiln: true })
  j = advance(j, { type: 'walk', dir: 0 })
  j = advance(j, { type: 'walk', dir: 1, count: 38 })
  j = advance(j, { type: 'engage', index: 1 })
  await p.goto('./#journey')
  await button(p, 'Menu').click()
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'kiln.json', mimeType: 'application/json', buffer: Buffer.from(encode(j)) })
  await expect(p.locator('.scenery')).toHaveCSS('background-image', /furnace-.*webp/)
  await button(p, 'Combat Zone III').click()
  await button(p, 'Deploy').click()
  const image = p.locator('aside [data-look=rowan]').first()
  await expect(image).toBeVisible()
  const face = await image.getAttribute('src')
  await expect(p.getByTitle('Saved Locally')).toHaveCount(1)
  await p.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await p.reload()
  await expect(p.locator('.scenery')).toHaveCSS('background-image', /furnace-.*webp/)
  await expect(image).toHaveAttribute('src', face!)
})

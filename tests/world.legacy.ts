import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { encode, journey, advance, restore } from '../src/journey/journey.ts'
import { area } from '../src/world/travel.ts'
import { route } from '../src/world/region.ts'
import { directions } from '../src/dungeon/layout.ts'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function start(p: Page) {
  await p.goto('./#journey')
  await button(p, 'New Journey').click()
  await p.getByLabel('Journey Seed').fill('3')
  await button(p, 'Start Journey').click()
}
test.use({ viewport: { width: 1024, height: 576 }, reducedMotion: 'reduce' })
test('Windmill Hills · walk, pause, travel offline and continue into the Kiln', async ({
  page: p,
  context,
  browser,
  baseURL,
}) => {
  test.setTimeout(90000)
  const click = (name: string) => button(p, name).click()
  await start(p)
  await expect(button(p, 'Appearance')).toHaveCount(0)
  await click('Leave Town')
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
  expect(state.looks.player.name).toBe('Rowan')
  expect(state.dungeon?.kiln).toBe(true)
  const phone = await browser.newPage({ baseURL, viewport: { width: 960, height: 540 }, hasTouch: true })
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
test('Town · access the merchant without the retired town map', async ({ browser, baseURL }) => {
  const p = await browser.newPage({ baseURL, hasTouch: true, viewport: { width: 960, height: 540 } })
  try {
    const tap = (name: string) => button(p, name).tap()
    await start(p)
    await expect(button(p, 'Walk Town')).toHaveCount(0)
    await tap('Market')
    await expect(p.getByRole('dialog')).toContainText('Crook')
    await tap('Close')
    await expect(button(p, 'Rest')).toBeEnabled()
  } finally {
    await p.close()
  }
})

test('Kiln · combat stays identifiable offline without retired art', async ({ page: p, context }) => {
  // Seed 3 has a stationary Enemy east of the first gate.
  let j = advance(journey(3, 0), { type: 'explore' })
  const m = area(j)
  const index = m.sites.findIndex((s) => s.type === 'dungeon' && s.kiln)
  for (const p of route(m, j.world.pos, m.sites[index].pos).slice(0, -1))
    j = advance(j, { type: 'stride', dir: directions.indexOf(p - j.world.pos) })
  j = advance(j, { type: 'interact', index })
  j = advance(j, { type: 'walk', dir: 0 })
  j = advance(j, { type: 'walk', dir: 1, count: 38 })
  j = advance(j, { type: 'engage', index: 1 })
  await p.goto('./#journey')
  await button(p, 'Menu').click()
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'kiln.json', mimeType: 'application/json', buffer: Buffer.from(encode(j)) })
  await expect(p.locator('.scenery')).toHaveCSS('background-image', 'none')
  await button(p, 'Combat Zone III').click()
  await button(p, 'Deploy').click()
  const player = p.locator('.fighter .unit-label').filter({ hasText: 'Rowan' })
  await expect(player).toBeVisible()
  await expect(p.getByTitle('Saved Locally')).toHaveCount(1)
  await p.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await p.reload()
  await expect(p.locator('.scenery')).toHaveCSS('background-image', 'none')
  await expect(player).toBeVisible()
})

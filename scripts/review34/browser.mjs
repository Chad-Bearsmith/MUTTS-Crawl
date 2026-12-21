import { chromium, expect } from '@playwright/test'
import { candidate } from './study.mjs'
import { preview } from 'vite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { parseSave } from '../../src/journey/saves.ts'
import { encode } from '../../src/journey/journey.ts'
const dir = '.artifacts/review34/'
const proposed = process.argv.includes('--candidate')
const server = proposed
  ? await candidate()
  : await preview({ preview: { host: '127.0.0.1', port: 4394, strictPort: false } })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const errors = []
async function start(name, phone = false) {
  const page = await browser.newPage({
    ...(phone
      ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true }
      : { viewport: { width: 960, height: 540 } }),
    hasTouch: true,
  })
  page.setDefaultTimeout(18000)
  page.on('pageerror', (e) => errors.push(e.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const field = page.locator('.explore-field canvas')
  const panel = page.locator('.explore-panel button').nth(1)
  const dialog = page.getByRole('dialog')
  const shot = async (suffix) => {
    await page.waitForTimeout(160)
    await page
      .locator('.game-window')
      .screenshot({ path: dir + name + (phone ? '-phone' : '') + '-' + suffix + '.png' })
  }
  const raw = readFileSync(dir + name + '.json', 'utf8')
  assert.equal(encode(parseSave(raw)), raw)
  await page.goto(server.resolvedUrls.local[0])
  await button('Manage Saves').tap()
  await page.locator('input[type=file]').setInputFiles(dir + name + '.json')
  await button('Export').waitFor()
  await button('Back').tap()
  const resume = async () => {
    await button('Continue').tap()
    await page.locator('.saves button').first().tap()
    await field.waitFor()
    await page.waitForFunction(
      () =>
        !document.querySelector('.explore-field')?.hasAttribute('inert') &&
        document.querySelector('.explore-panel button:not(.map-hit):enabled')
    )
    await page.waitForTimeout(220)
  }
  await resume()
  const interact = () => (phone ? panel.tap() : page.keyboard.press('Space'))
  return { page, field, panel, button, dialog, shot, interact, resume }
}
async function duplicate(phone) {
  const { page, button, dialog, shot, interact } = await start('duplicate', phone)
  await interact()
  await expect(dialog).toContainText('Rainfall Tonic')
  if (proposed) {
    await expect(
      dialog
        .locator('.service')
        .filter({ hasText: 'Rainfall Tonic' })
        .getByRole('button', { name: 'Owned' })
    ).toBeDisabled()
    await dialog
      .getByRole('button', { name: 'Owned' })
      .first()
      .evaluate((b) => b.scrollIntoView({ block: 'center' }))
    await shot('owned')
    await page.close()
    return
  }
  const buy = dialog
    .locator('.service')
    .filter({ hasText: 'Rainfall Tonic' })
    .getByRole('button', { name: /Buy/ })
  await expect(buy).toBeEnabled()
  await buy.evaluate((b) => b.scrollIntoView({ block: 'center' }))
  await shot('shelf')
  await buy.tap()
  await expect(page.locator('.notice')).toHaveText('Duplicate Reward')
  await shot('result')
  await interact()
  await expect(dialog).toContainText('Rainfall Tonic')
  await expect(buy).toBeEnabled()
  console.log(
    phone ? 'phone' : 'desktop',
    'Duplicate purchase offered and rejected, item still available'
  )
  await page.close()
}
try {
  if (!process.argv.includes('--resume')) for (const phone of [false, true]) await duplicate(phone)
  if (proposed)
    for (const phone of [false, true]) {
      const { page, field, panel, interact, shot, dialog } = await start('Kiln-vault', phone)
      await page.waitForTimeout(1800)
      await expect(panel).toHaveAttribute('aria-label', 'Treasure Chest')
      await shot('stable')
      if (!phone) {
        await field.tap({ position: { x: 396, y: 343 } })
        await expect(dialog).toContainText('Crescent Ibis Gryphon')
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
      }
      await interact()
      await expect(dialog).toContainText(/Treasure|Found/)
      await page.keyboard.press('Space')
      await expect(panel).toHaveAttribute('aria-label', 'Enemy')
      console.log(
        'Study',
        phone ? 'phone' : 'desktop',
        'Owned, chest focus, target after opening passed.'
      )
      await page.close()
    }
  else
    for (const [name, phone] of [
      ['Belfry-wheel', false],
      ['Kiln-wheel', true],
      ['Belfry-guard', false],
      ['Belfry-stairs', true],
      ['Kiln-vault', false],
      ['Belfry-return', false],
      ['Belfry-water', false],
      ['Kiln-water', false],
    ]) {
      if (
        process.argv.includes('--resume') &&
        !['Kiln-vault', 'Belfry-return', 'Belfry-water', 'Kiln-water'].includes(name)
      )
        continue
      const { page, button, panel, dialog, field, shot, interact, resume } = await start(name, phone)
      console.log(name, await panel.getAttribute('aria-label'))
      await shot('field')
      if (name.endsWith('wheel')) {
        await interact()
        await expect(dialog).toContainText('Treasure passage open')
        if (phone) await button('Close').tap()
        else await page.keyboard.press('Space')
        await expect(dialog).toBeHidden()
        await page.reload()
        await resume()
        await page.locator('.map-hit').tap()
        await expect(dialog).toContainText('Passage Open')
        await expect(dialog).toContainText('3 Left')
        await shot('journal')
      } else if (name.endsWith('guard')) {
        await interact()
        await expect(dialog).toContainText('Defeat the guardian first')
        await shot('notice')
      } else if (name.endsWith('stairs')) {
        await interact()
        await expect(panel).toHaveAttribute('aria-label', 'Stairs Up')
        await interact()
        await expect(panel).toHaveAttribute('aria-label', 'Stairs Down')
      } else if (name.endsWith('return')) {
        await page.keyboard.press('m')
        await expect(dialog).toContainText('Passage Open')
        await expect(dialog).toContainText('Brass Key Found')
        await expect(dialog).not.toContainText('Downtime')
      } else if (name.endsWith('vault')) {
        // Seed 6 has an Aggressive Enemy one tick away from taking focus.
        await expect(panel).toHaveAttribute('aria-label', 'Enemy')
        await shot('enemy')
        await interact()
        await expect(dialog).toContainText('Crescent Ibis Gryphon')
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
        await field.tap({ position: { x: 276, y: 348 } })
        await expect(dialog).toContainText(/Treasure|Found/)
        await page.keyboard.press('Space')
        await expect(dialog).toBeHidden()
        await shot('opened')
      } else {
        const before = await field.screenshot()
        await page.keyboard.down('ArrowRight')
        await page.waitForTimeout(400)
        await page.keyboard.up('ArrowRight')
        if (before.equals(await field.screenshot())) {
          await page.keyboard.down('ArrowLeft')
          await page.waitForTimeout(400)
          await page.keyboard.up('ArrowLeft')
          assert(!before.equals(await field.screenshot()))
        }
      }
      await page.close()
    }
  if (!proposed)
    console.log('Field, interactions, water, stairs, gate, Journal, import and reload passed.')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}

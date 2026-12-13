import { test, expect, type Page } from '@playwright/test'
import { ai, legal, start, step } from '../src/engine.ts'
import { serialize } from '../src/storage.ts'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function screen(p: Page, name: string) {
  await p.screenshot({ path: test.info().outputPath(name + '.png'), fullPage: true })
  expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}
test('deployment, move, paid attacks, Defend, pass, offline resume and restart', async ({
  page: p,
  context,
}) => {
  await p.setViewportSize({ width: 1366, height: 850 })
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto('./')
  await expect(button(p, 'Deploy')).toBeVisible()
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await expect.poll(() => p.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await p.evaluate(() => document.fonts.ready)
  await screen(p, 'desktop')
  await p.keyboard.press('1')
  await expect(button(p, 'Zone 1 Rowan')).toHaveAttribute('aria-pressed', 'true')
  await p.keyboard.press('2')
  await p.keyboard.press('Enter')
  await expect(button(p, 'Strike Same zone')).toBeDisabled()
  await screen(p, 'actions')
  await p.keyboard.press('f')
  await expect(button(p, 'End turn Keep 2 AP')).toBeVisible()
  await p.keyboard.press('f')
  await p.keyboard.press('e')
  await expect(button(p, 'Pass')).toBeVisible()
  await p.keyboard.press('p')
  await expect(button(p, 'Late Defend · 1 AP')).toBeVisible()
  await button(p, 'Continue').click()
  await expect(p.getByText(/Incoming · 34/)).toBeVisible()
  await screen(p, 'reaction')
  await context.setOffline(true)
  await p.reload()
  await expect(p.getByText(/Incoming · 34/)).toBeVisible()
  await button(p, 'Defend · 1 AP').click()
  await expect(button(p, 'Move left')).toBeEnabled()
  await button(p, 'Move left').click()
  await expect(button(p, 'Fire Bolt Too far')).toBeDisabled()
  await button(p, 'Expand battle log').click()
  await expect(p.getByRole('dialog').getByText(/64 opposition/)).toBeVisible()
  await p.keyboard.press('Escape')
  await button(p, 'Restart and saves').click()
  await button(p, 'Start duel').click()
  await expect(button(p, 'Deploy')).toBeVisible()
  expect(errors).toEqual([])
})
test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('touch controls and both end choices', async ({ page: p }) => {
    await p.goto('./')
    await button(p, 'Zone 1').tap()
    await screen(p, 'mobile')
    await button(p, 'Deploy').tap()
    await expect(button(p, 'Move right')).toBeEnabled()
    await button(p, 'Move right').tap()
    await screen(p, 'mobile-actions')
    await button(p, 'Field guide').tap()
    await p.getByText('Skills & Tags').tap()
    await expect(p.getByText('[On Attack]', { exact: true })).toBeVisible()
    await button(p, 'Close').tap()
    // Import the prefix of a legal simulation, then play the last choice.
    let s = start(3)
    while (s.phase !== 'defeat' && legal(s).length && s.commands.length < 200) s = step(s, ai(s))
    expect(s.phase).toBe('defeat')
    await button(p, 'Restart and saves').tap()
    p.once('dialog', (dialog) => dialog.accept())
    await p.locator('input[type=file]').setInputFiles({
      name: 'duel.json',
      mimeType: 'application/json',
      buffer: Buffer.from(serialize(s)),
    })
    const offer = await p.getByText(/Static Magnitude 10/).innerText()
    await p.reload()
    await expect(p.getByText(offer)).toBeVisible()
    await button(p, 'Death').tap()
    await button(p, 'Go back').tap()
    await button(p, 'Accept Flaw').tap()
    await expect(p.getByText('Rowan survived')).toBeVisible()
    await expect(p.getByText(offer)).toBeVisible()
    await screen(p, 'survivor')
    await button(p, 'New duel').tap()
    p.once('dialog', (dialog) => dialog.accept())
    await p.locator('input[type=file]').setInputFiles({
      name: 'duel.json',
      mimeType: 'application/json',
      buffer: Buffer.from(serialize(s)),
    })
    await button(p, 'Death').tap()
    await button(p, 'Confirm death').tap()
    await expect(p.getByText('The marsh bells toll for Rowan.')).toBeVisible()
  })
})

test('portable HTML runs standalone without fetching any assets', async ({ page: p, context }) => {
  const { readFile } = await import('node:fs/promises')
  const html = await readFile('.artifacts/MUTTS-Crawl.html', 'utf8')
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await context.setOffline(true)
  await p.setContent(html)
  await expect(p.locator('canvas')).toBeVisible()
  await button(p, 'Deploy').click()
  await expect(button(p, 'Fire Bolt 60 · 1 AP')).toBeEnabled()
  expect(errors).toEqual([])
})

test('a complete player victory with a chosen Critical effect', async ({ page: p }) => {
  await p.goto('./')
  await button(p, 'Restart and saves').click()
  await p.getByLabel('Seed', { exact: true }).fill('175')
  await button(p, 'Start duel').click()
  await button(p, 'Zone 3').click()
  await button(p, 'Deploy').click()
  await button(p, 'Fire Bolt 60 · 1 AP').click()
  await button(p, 'Double degrees').click()
  await expect(p.getByText(/98 Fire Damage/)).toBeVisible()
  await button(p, 'Fire Bolt 60 · 1 AP').click()
  await expect(p.getByText('The causeway falls quiet.', { exact: false })).toBeVisible()
  await expect(button(p, 'New duel')).toBeVisible()
})

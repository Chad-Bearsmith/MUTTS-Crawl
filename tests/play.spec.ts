import { test, expect, type Page } from '@playwright/test'
import { ai, legal, start, step } from './duel.ts'
import { serialize } from '../src/storage.ts'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function inspectText(p: Page, name: string, action: 'hover' | 'tap' = 'hover') {
  const control = button(p, name)
  const appearance = () =>
    control.evaluate((el) => {
      const { backgroundColor, color, filter } = getComputedStyle(el)
      return { backgroundColor, color, filter }
    })
  const before = await appearance()
  await control[action]()
  expect(await appearance()).toEqual(before)
}
async function reloadSaved(p: Page) {
  // A visible decision can precede the IndexedDB transaction's completion.
  await expect(p.getByTitle('Saved Locally')).toBeAttached()
  await p.reload()
}
async function fixture(p: Page, s = start(7)) {
  await menu(p, 'Restart and Saves')
  p.once('dialog', (d) => d.accept())
  await p.locator('input[type=file]').setInputFiles({
    name: 'duel.json',
    mimeType: 'application/json',
    buffer: Buffer.from(serialize(s)),
  })
  await expect(button(p, 'Deploy')).toBeVisible()
}
async function example(p: Page, seed = 7) {
  await fixture(p, start(seed, undefined, ['pip', 'cog', 'glim']))
  await expect(button(p, 'Glim · Start Deployed')).toBeVisible()
}
async function loadFixed(p: Page, id: 'cog' | 'glim' | 'pip') {
  await fixture(p, step(start(7, undefined, [id]), 'zone4'))
}
async function screen(p: Page, name: string) {
  await p.screenshot({ path: test.info().outputPath(name + '.png'), fullPage: true })
  expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

async function menu(p: Page, option: string) {
  if (option === 'Independent Skills') await p.locator('aside:not([data-phase=waiting])').waitFor()
  await button(p, 'Menu').click()
  await button(p, option).click()
}
async function selectSkill(p: Page, name: string) {
  await button(p, 'Action Skills').click()
  await button(p, 'Select ' + name).click()
}
async function party(p: Page, name: string) {
  await menu(p, 'Independent Skills')
  await button(p, name).click()
}
async function logged(p: Page, t: string | RegExp) {
  await button(p, 'Expand Battle Log').click()
  await expect(p.getByRole('log')).toContainText(t)
  await button(p, 'Close').click()
}
test('deployment, move, paid attacks, Defend, pass, offline resume and restart', async ({
  page: p,
  context,
}) => {
  await p.setViewportSize({ width: 1366, height: 850 })
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto('./')
  await fixture(p)
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await expect.poll(() => p.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await p.evaluate(() => document.fonts.ready)
  await screen(p, 'desktop')
  await p.keyboard.press('1')
  await expect(button(p, 'Deploy')).toBeFocused()
  await expect(button(p, 'Zone 1 Rowan')).toHaveAttribute('aria-pressed', 'true')
  await p.keyboard.press('2')
  await p.keyboard.press('Enter')
  await expect(button(p, 'Use Strike · 1 AP')).toBeDisabled()
  await inspectText(p, 'Action Skills')
  await button(p, 'Action Skills').click()
  await inspectText(p, 'Fire Bolt')
  await expect(p.getByRole('tooltip')).toContainText('Fire Damage')
  await p.mouse.move(0, 0)
  await button(p, 'Select Fire Bolt').click()
  await inspectText(p, '[Fire]')
  await p.mouse.move(0, 0)
  await button(p, '[Fire]').focus()
  await expect(button(p, '[Fire]')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(p.getByRole('tooltip')).toContainText('Final Degrees')
  await p.keyboard.press('Escape')
  await expect(p.getByRole('tooltip')).toHaveCount(0)
  await screen(p, 'actions')
  await p.keyboard.press('f')
  await expect(button(p, 'End Turn')).toBeVisible()
  await expect(p.getByRole('tooltip')).toHaveCount(0)
  await p.keyboard.press('f')
  await p.keyboard.press('e')
  await expect(button(p, 'Pass')).toBeVisible()
  await p.keyboard.press('p')
  await expect(button(p, 'Late Defend · 1 AP')).toBeVisible()
  await button(p, 'Continue').click()
  await expect(p.getByText(/Incoming · 34/)).toBeVisible()
  await screen(p, 'reaction')
  await context.setOffline(true)
  await reloadSaved(p)
  await expect(p.getByText(/Incoming · 34/)).toBeVisible()
  await button(p, 'Defend · 1 AP').click()
  await expect(button(p, 'Move')).toBeEnabled()
  await button(p, 'Move').click()
  await button(p, 'Move Left').click()
  await selectSkill(p, 'Fire Bolt')
  await expect(button(p, 'Use Fire Bolt · 1 AP')).toBeDisabled()
  await button(p, 'Expand Battle Log').click()
  await expect(p.getByRole('dialog').getByText(/64 opposition/)).toBeVisible()
  await p.keyboard.press('Escape')
  await menu(p, 'Restart and Saves')
  await button(p, 'Start Duel').click()
  await expect(button(p, 'Deploy')).toBeVisible()
  expect(errors).toEqual([])
})
test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('touch controls and both end choices', async ({ page: p }) => {
    await p.goto('./')
    await fixture(p)
    await button(p, 'Zone 1').tap()
    await screen(p, 'mobile')
    await button(p, 'Deploy').tap()
    await expect(button(p, 'Move')).toBeEnabled()
    await button(p, 'Move').click()
    await button(p, 'Move Right').click()
    await screen(p, 'mobile-actions')
    await menu(p, 'Field Guide')
    await p.getByText('Skills & Tags').tap()
    await expect(
      p.getByRole('dialog').getByRole('button', { name: '[On Attack]', exact: true })
    ).toBeVisible()
    await button(p, 'Close').tap()
    // Import the prefix of a legal simulation, then play the last choice.
    let s = start(3)
    while (s.phase !== 'defeat' && legal(s).length && s.commands.length < 200) s = step(s, ai(s))
    expect(s.phase).toBe('defeat')
    await menu(p, 'Restart and Saves')
    p.once('dialog', (dialog) => dialog.accept())
    await p.locator('input[type=file]').setInputFiles({
      name: 'duel.json',
      mimeType: 'application/json',
      buffer: Buffer.from(serialize(s)),
    })
    const offer = await p.getByText(/Static Magnitude 10/).innerText()
    await reloadSaved(p)
    await expect(p.getByText(offer)).toBeVisible()
    await button(p, 'Death').tap()
    await button(p, 'Go Back').tap()
    await button(p, 'Accept Flaw').tap()
    await expect(p.getByText('Rowan Survived')).toBeVisible()
    await expect(p.getByText(offer)).toBeVisible()
    await screen(p, 'survivor')
    await button(p, 'New Duel').tap()
    p.once('dialog', (dialog) => dialog.accept())
    await p.locator('input[type=file]').setInputFiles({
      name: 'duel.json',
      mimeType: 'application/json',
      buffer: Buffer.from(serialize(s)),
    })
    await button(p, 'Death').tap()
    await button(p, 'Confirm Death').tap()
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

  await expect(p.locator('.scenery')).toHaveCSS('background-image', /data:image\/webp/)
  await button(p, 'Deploy').click()
  await selectSkill(p, 'Reverie Cry')
  await expect(button(p, 'Use Reverie Cry · 1 AP')).toBeVisible()
  expect(errors).toEqual([])
})

test('a complete player victory with a chosen Critical effect', async ({ page: p }) => {
  await p.goto('./')
  await fixture(p, start(175))
  await button(p, 'Zone 3').click()
  await button(p, 'Deploy').click()
  await selectSkill(p, 'Fire Bolt')
  await button(p, 'Use Fire Bolt · 1 AP').click()
  await expect(button(p, 'Spend No AP')).toBeVisible()
  await expect(button(p, 'Next Roll Advantage')).toBeVisible()
  await expect(p.getByRole('button', { name: /narrative/i })).toHaveCount(0)
  await screen(p, 'critical')
  await button(p, 'Double Degrees').click()
  await logged(p, /98 Fire Damage/)
  await button(p, 'Use Fire Bolt · 1 AP').click()
  await expect(p.getByText('The battlefield falls quiet.', { exact: false })).toBeVisible()
  await expect(button(p, 'New Duel')).toBeVisible()
})

test('Pip moves separately, uses Rowan’s AP and attacks from its own zone', async ({ page: p }) => {
  await p.setViewportSize({ width: 1366, height: 850 })
  await p.goto('./')
  await loadFixed(p, 'pip')
  await expect(button(p, 'Zone 2 Rowan + Pip')).toBeVisible()
  await p.waitForTimeout(350)
  await screen(p, 'lineup')
  await button(p, 'Deploy').click()
  await menu(p, 'Independent Skills')
  await expect(button(p, 'Command Pip').locator('.damage')).toHaveText('Damage 0/150')
  await button(p, 'Command Pip').click()
  await expect(button(p, 'Use Bell Bash · 1 AP')).toBeDisabled()
  await p.keyboard.press('d')
  await expect(button(p, 'Zone 3 Pip')).toBeVisible()
  await p.keyboard.press('d')
  await expect(button(p, 'Zone 4 Pip + Lantern Frog')).toBeVisible()
  await expect(button(p, 'End Turn')).toBeVisible()
  await p.waitForTimeout(400)
  await screen(p, 'bellcat')
  await p.keyboard.press('s')
  await logged(p, /Bell Bash · 70/)
  await expect(button(p, 'Use Bell Bash · 1 AP')).toBeDisabled()
})
test('Cog can choose an AP payer, Defend and resume offline', async ({ page: p, context }) => {
  await p.setViewportSize({ width: 1280, height: 850 })
  await p.goto('./')
  await loadFixed(p, 'cog')
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await expect.poll(() => p.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await button(p, 'Deploy').click()
  await party(p, 'Command Cog')
  await party(p, 'Rowan · 3 AP')
  await screen(p, 'clockwork')
  await button(p, 'Use Kiln Spark · 1 AP').click()
  await menu(p, 'Independent Skills')
  await expect(button(p, 'Rowan · 2 AP')).toHaveAttribute('aria-pressed', 'true')
  await button(p, 'Close').click()
  await p.keyboard.press('e')
  await expect(button(p, 'Defend · 1 AP')).toBeVisible()
  await context.setOffline(true)
  await reloadSaved(p)
  await menu(p, 'Independent Skills')
  await expect(button(p, 'Command Cog')).toHaveAttribute('aria-pressed', 'true')
  await button(p, 'Cog · 1 AP').click()
  await button(p, 'Defend · 1 AP').click()
  await logged(p, '1 AP from Cog.')
})
test.describe('Summon', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('withdraw, summon, move and spend only Glim’s AP', async ({ page: p }) => {
    await p.goto('./')
    await loadFixed(p, 'glim')
    await p.waitForTimeout(400)
    await screen(p, 'summon')
    await button(p, 'Glim · Start Deployed').tap()
    await button(p, 'Deploy').tap()
    await party(p, 'Summon Glim · Free')
    await party(p, 'Command Rowan')
    await button(p, 'Move').click()
    await button(p, 'Move Right').click()
    await party(p, 'Command Glim')
    await expect(button(p, 'Zone 2 Glim')).toBeVisible()
    await p.waitForTimeout(400)
    await screen(p, 'starlight')
    await button(p, 'Use Starflare · 1 AP').tap()
    await party(p, 'Withdraw Glim · Free')
    await party(p, 'Summon Glim · Free')
    await party(p, 'Command Glim')
    await expect(button(p, 'Use Starflare · 1 AP')).toBeDisabled()
    await expect(button(p, 'Zone 3 Rowan + Glim')).toBeVisible()
  })
})

test('three independents, one zone, targeted Reaction and offline resume', async ({
  page: p,
  context,
}) => {
  await p.setViewportSize({ width: 1366, height: 850 })
  await p.goto('./')
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await expect.poll(() => p.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await example(p, 175)
  await button(p, 'Zone 3').click()
  await expect(p.getByText('View Skills · 1200 BP')).toBeVisible()
  await p.waitForTimeout(400)
  await screen(p, 'team-deploy')
  await button(p, 'Deploy').click()
  await button(p, 'Move').click()
  await button(p, 'Move Right').click()
  await party(p, 'Command Pip')
  await p.keyboard.press('d')
  await party(p, 'Withdraw Glim · Free')
  await party(p, 'Summon Glim · Free')
  await expect(button(p, 'Zone 4 Rowan + Pip + Cog + Glim + Lantern Frog')).toBeVisible()
  await party(p, 'Command Cog')
  await p.waitForTimeout(400)
  await screen(p, 'team')
  await button(p, 'Choose Target').click()
  const picker = p.getByRole('dialog', { name: 'Choose Target' })
  await expect(picker.locator('.targets button')).toHaveCount(5)
  await expect(picker.getByText('Distance 0')).toHaveCount(5)
  await screen(p, 'packed-targets')
  await picker.getByRole('button', { name: /Glim · Zone/ }).click()
  await expect(button(p, 'Target Glim')).toHaveAttribute('aria-pressed', 'true')
  await button(p, 'Use Kiln Spark · 1 AP').click()
  await button(p, 'Double Degrees').click()
  await expect(p.locator('aside')).toContainText('Glim')
  await context.setOffline(true)
  await reloadSaved(p)
  await expect(p.locator('aside')).toContainText('Glim')
  await button(p, 'Pass').click()
  await menu(p, 'Independent Skills')
  await expect(button(p, 'Command Glim')).toBeDisabled()
  await expect(button(p, 'Command Cog')).toBeEnabled()
  await expect(button(p, 'Command Pip')).toBeEnabled()
})
test.describe('party touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('inspect purchased Skills, change AP payer, reposition and summon', async ({ page: p }) => {
    await p.goto('./')
    await example(p)
    await expect(p.getByText('Choose companions')).toHaveCount(0)
    await p.locator('.inspect').tap()
    await button(p, '[Anchored]').tap()
    await expect(p.getByRole('tooltip')).toContainText('Combat Zone')
    await button(p, 'Close').tap()
    await button(p, 'Glim · Start Deployed').tap()
    await screen(p, 'party-phone')
    await button(p, 'Deploy').tap()
    await party(p, 'Summon Glim · Free')
    await party(p, 'Command Pip')
    await button(p, 'Move').click()
    await button(p, 'Move Right').click()
    await party(p, 'Command Cog')
    await party(p, 'Rowan · 2 AP')
    await p.waitForTimeout(400)
    await screen(p, 'team-phone')
    await button(p, 'Use Kiln Spark · 1 AP').tap()
    await menu(p, 'Independent Skills')
    await expect(button(p, 'Cog · 1 AP')).toBeVisible()
    await expect(button(p, 'Rowan · 1 AP')).toHaveAttribute('aria-pressed', 'true')
    await p.setViewportSize({ width: 320, height: 720 })
    await screen(p, 'team-small')
  })
})

test('choose recovery order after reloading a party with two Defeated independents', async ({
  page: p,
}) => {
  let s = start(11, undefined, ['cog', 'glim', 'pip'])
  if (s.turn === 1) s = step(s, ai(s))

  while (s.phase !== 'recover' && s.commands.length < 100) s = step(s, ai(s))
  expect(s.phase).toBe('recover')
  await p.goto('./')
  await menu(p, 'Restart and Saves')
  p.once('dialog', (d) => d.accept())
  await p.locator('input[type=file]').setInputFiles({
    name: 'party.json',
    mimeType: 'application/json',
    buffer: Buffer.from(serialize(s)),
  })
  await expect(button(p, 'Pip · 50')).toBeVisible()
  await reloadSaved(p)
  await expect(button(p, 'Cog · 10')).toBeVisible()
  await button(p, 'Pip · 50').click()
  await menu(p, 'Independent Skills')
  await expect(button(p, 'Command Rowan')).toBeEnabled()
  await expect(button(p, 'Pip · 50')).toHaveCount(0)
})

test('roll and inspect builds, attack at exact distance and resume offline', async ({
  page: p,
  context,
}) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.setViewportSize({ width: 1366, height: 900 })
  await p.goto('./')
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await expect.poll(() => p.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await button(p, 'Roll Builds').click()
  const modal = p.getByRole('dialog')
  await expect(modal.locator('.roll .gold')).toHaveCount(3)
  for (const [i, option] of (await modal.locator('.roll .gold').all()).entries())
    await expect(option).toContainText('Build ' + (i + 1))
  await screen(p, 'draft')
  await modal.locator('.skill-rows .tag').first().click()
  await expect(modal.getByRole('tooltip')).toContainText('Action Point')
  await modal.getByText(/Lantern Frog ·/).click()
  await expect(modal.getByText(/Basic Foe ·/)).toBeVisible()
  await expect(modal.locator('.skill-rows').first().locator('.skill-info')).toHaveCount(6)
  await button(p, 'Use Build').click()
  await button(p, 'Zone 1').click()
  await button(p, 'Deploy').click()
  await expect(p.locator('.use')).toBeDisabled()
  await button(p, 'Next Skill').click()
  await expect(p.locator('.use')).toBeEnabled()
  await screen(p, 'generated')
  await button(p, 'Action Skills').click()
  await button(p, 'Hollow Stagger').hover()
  await expect(p.getByRole('tooltip')).toContainText('Hinder Attack')
  await p.getByRole('dialog').getByRole('button', { name: '[5 Charges]', exact: true }).focus()
  await expect(p.getByRole('tooltip')).toContainText('5 time')
  await button(p, 'Select Hollow Stagger').click()
  await p.keyboard.press('2')
  await p.locator('.use').click()
  await logged(p, 'Hollow Stagger')
  await expect(p.getByText('React to Defend')).toBeVisible()
  await context.setOffline(true)
  await reloadSaved(p)
  await button(p, 'Pass').click()
  await button(p, 'Continue').click()
  await selectSkill(p, 'Hollow Stagger')
  await expect(p.getByText(/4 left/)).toBeVisible()
  expect(errors).toEqual([])
})

test.describe('generated touch controls', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('reroll without replacing a duel, then choose a solo build and use a long-range Skill', async ({
    page: p,
  }) => {
    await p.goto('./')
    await button(p, 'Roll Builds').tap()
    await button(p, 'Reroll').tap()
    await p.getByLabel('Build Seed').fill('175')
    await p.locator('.roll .gold').last().tap()
    await screen(p, 'draft-mobile')
    await button(p, 'Use Build').tap()
    await button(p, 'Zone 1').tap()
    await button(p, 'Deploy').tap()
    await button(p, 'Action Skills').click()
    await expect(p.locator('.skill-pick')).toHaveCount(4)
    await button(p, 'Close').click()
    await expect(p.locator('aside')).toBeInViewport({ ratio: 1 })
    const right = await button(p, 'Move').boundingBox()
    expect(right!.width).toBeGreaterThanOrEqual(42)
    expect(right!.height).toBeGreaterThanOrEqual(44)
    await button(p, 'Choose Target').tap()
    await p.getByRole('button', { name: /Rowan · Zone/ }).tap()
    await expect(button(p, 'Target Rowan')).toHaveAttribute('aria-pressed', 'true')
    await selectSkill(p, 'Frost Malison')
    await expect(p.locator('.use')).toBeDisabled()
    await button(p, 'Choose Target').tap()
    await p.getByRole('button', { name: /Lantern Frog · Zone/ }).tap()
    await screen(p, 'generated-phone')
    await p.setViewportSize({ width: 320, height: 720 })
    await screen(p, 'generated-small')
    await p.getByRole('button', { name: /Use Frost Malison/ }).tap()
    await expect(button(p, 'Double Degrees')).toBeVisible()
    await button(p, 'Double Degrees').tap()
    await logged(p, /Cold Damage/)
    await menu(p, 'Restart and Saves')
    await button(p, 'Start Duel').tap()
    await expect(button(p, 'Roll Builds')).toBeVisible()
  })
})

test('previewing another seed preserves the duel until committed, then deploy a Flaw-funded Independent Skill', async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 720 })
  await p.goto('./')
  await menu(p, 'Restart and Saves')
  await p.getByRole('textbox').fill('18')
  await p.getByRole('dialog').getByRole('button', { name: 'Roll Builds' }).click()
  await expect(p.getByLabel('Build Seed')).toHaveValue('18')
  await p.getByLabel('Build Seed').fill('4294967296')
  await expect(button(p, 'Use Build')).toHaveCount(0)
  await button(p, 'Close').click()
  await button(p, 'Menu').click()
  await expect(p.getByRole('dialog')).toContainText('Seed 7')
  await button(p, 'Close').click()
  await button(p, 'Roll Builds').click()
  await p.getByLabel('Build Seed').fill('30')
  await expect(p.getByRole('dialog')).toContainText('100 Flaw Points')
  await expect(p.getByRole('dialog')).toContainText('Funds a 100 BP Skill')
  await screen(p, 'independent-flaw')
  await button(p, 'Use Build').click()
  await button(p, 'Cog · Start Deployed').click()
  await button(p, 'Deploy').click()
  await menu(p, 'Independent Skills')
  await expect(button(p, 'Command Cog')).toBeDisabled()
  await button(p, 'Close').click()
  await party(p, 'Summon Cog · Free')
  await menu(p, 'Independent Skills')
  await expect(button(p, 'Command Cog')).toBeEnabled()
  await button(p, 'Close').click()
  await screen(p, 'summons-small')
  await party(p, 'Command Cog')
  await button(p, 'Action Skills').click()
  await expect(p.locator('.skill-pick')).toHaveCount(1)
  await button(p, 'Close').click()
  await menu(p, 'Banes and Boons')
  await expect(p.getByRole('dialog')).toContainText('Amplify Slashing · Magnitude 9')
})

test('the stage stays put and all generated Actions, movement and End Turn fit on a short laptop', async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 1280, height: 720 })
  await p.goto('./')
  await expect(button(p, 'Deploy')).toBeVisible()
  await p.evaluate(() => document.fonts.ready)
  const stage = p.locator('.field')
  const bounds = await stage.boundingBox()
  await fixture(p, start(175, 2))
  await button(p, 'Zone 1').click()
  await button(p, 'Deploy').click()
  await button(p, 'Action Skills').click()
  await expect(p.locator('.skill-pick')).toHaveCount(4)
  await button(p, 'Close').click()
  expect(await stage.boundingBox()).toEqual(bounds)
  await expect(p.locator('aside')).toBeInViewport({ ratio: 1 })
  const target = button(p, 'Choose Target')
  await target.click()
  await p.keyboard.press('4')
  await p.keyboard.press('Escape')
  await expect(target).toBeFocused()
  await button(p, 'Action Skills').click()
  await expect(p.locator('.skill-pick')).toHaveCount(4)
  await button(p, 'Close').click()
  await screen(p, 'laptop-spells')
})

test.describe('compact battlefield', () => {
  test.use({
    viewport: { width: 320, height: 680 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  test('inspect five occupants without moving, targeting or spending AP', async ({ page: p }) => {
    await p.goto('./')
    await example(p, 175)
    await button(p, 'Zone 3').click()
    await button(p, 'Deploy').tap()
    await p.evaluate(() => document.fonts.ready)
    await expect(button(p, 'Move')).toBeEnabled()
    await expect(p.locator('.field')).toBeInViewport()
    await screen(p, 'compact-party')
    await button(p, 'Move').click()
    await button(p, 'Move Right').click()
    await party(p, 'Command Pip')
    await button(p, 'Move').click()
    await button(p, 'Move Right').click()
    await party(p, 'Withdraw Glim · Free')
    await party(p, 'Summon Glim · Free')
    await party(p, 'Command Cog')
    await expect(p.locator('aside')).toBeInViewport({ ratio: 1 })
    const before = await p.locator('aside').innerText()
    await screen(p, 'compact-shared')
    await button(p, 'Zone 4 Rowan + Pip + Cog + Glim + Lantern Frog').tap({ position: { x: 20, y: 10 } })
    const zone = p.getByRole('dialog', { name: 'Combat Zone IV' })
    await expect(zone.locator('.occupants > div')).toHaveCount(5)
    await screen(p, 'compact-inspect')
    await button(p, 'Close').tap()
    expect(await p.locator('aside').innerText()).toEqual(before)
    await menu(p, 'Independent Skills')
    await expect(button(p, 'Command Cog')).toHaveAttribute('aria-pressed', 'true')
    await button(p, 'Close').click()
    await expect(button(p, 'Choose Target')).toBeVisible()
  })
})

test('React to Defend after import, inspect both Skills and resolve in reverse order', async ({
  page: p,
}) => {
  let s = start(6, 0)
  while (s.commands.length < 44) s = step(s, ai(s))
  await p.goto('./')
  await menu(p, 'Restart and Saves')
  p.once('dialog', (d) => d.accept())
  await p.locator('input[type=file]').setInputFiles({
    name: 'counter.json',
    mimeType: 'application/json',
    buffer: Buffer.from(serialize(s)),
  })
  await button(p, '[Oppose]').hover()
  await expect(p.getByRole('tooltip')).toContainText('Final Degrees')
  await button(p, 'Tidal Interruption').focus()
  await expect(p.getByRole('tooltip')).toContainText('before Defend')
  await screen(p, 'oppose')
  await p.keyboard.press('r')
  await logged(p, /65 Radiant Damage/)
})
test.describe('SRD reference', () => {
  test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
  test('touch inspection spends no AP and the complete reference works offline', async ({
    page: p,
    context,
  }) => {
    await p.goto('./')
    await fixture(p)
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
    await expect.poll(() => p.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    await context.setOffline(true)
    await reloadSaved(p)
    await button(p, 'Deploy').tap()
    await button(p, 'Action Skills').tap()
    await inspectText(p, 'Fire Bolt', 'tap')
    await expect(p.getByRole('tooltip')).toContainText('Fire Damage')
    await screen(p, 'skill-tip')
    await button(p, 'Select Fire Bolt').tap()
    await inspectText(p, '[Fire]', 'tap')
    await expect(p.getByRole('tooltip')).toContainText('Final Degrees')
    await expect(button(p, 'End Turn')).toBeVisible()
    await menu(p, 'Field Guide')
    await p.getByText(/Full MUTTS Reference/).tap()
    await expect(p.getByText('290 results')).toBeVisible()
    await p.getByLabel('Reference Category').selectOption('Boon')
    await p.getByLabel('Find a Rule').fill('Regenerate')
    await p.getByText('Regenerate · Boon').tap()
    await expect(p.locator('.reference')).toContainText('beginning of each of your turns')
    await screen(p, 'offline-reference')
  })
})
test('no Stunt control and a rolled Move permits a destination choice', async ({ page: p }) => {
  await p.goto('./')
  await menu(p, 'Restart and Saves')
  await p.getByLabel('Seed', { exact: true }).fill('15')
  await button(p, 'Start Duel').click()
  await button(p, 'Zone 1').click()
  await button(p, 'Deploy').click()
  await expect(p.getByRole('button', { name: /Stunt/ })).toHaveCount(0)
  await expect(p.locator('.use')).toBeVisible()
  await p.keyboard.press('3')
  await button(p, 'Use Mirror Stride · 1 AP').click()
  await expect(button(p, 'Zone 1 · Stay')).toBeVisible()
  await reloadSaved(p)
  await p.locator('aside').getByRole('button', { name: 'Zone 3', exact: true }).click()
  await logged(p, 'Move · Zone 3')
})

test('choose a Bane before rolling, then use a free Reaction without spending the banked AP', async ({
  page: p,
}) => {
  const { start: current } = await import('../src/engine.ts')
  let s = current(29)
  while (s.commands.length < 11) s = step(s, ai(s))
  await p.goto('./')
  async function load(state: typeof s) {
    await menu(p, 'Restart and Saves')
    p.once('dialog', (d) => d.accept())
    await p.locator('input[type=file]').setInputFiles({
      name: 'duel.json',
      mimeType: 'application/json',
      buffer: Buffer.from(serialize(state)),
    })
  }
  await load(s)
  await selectSkill(p, 'Petal Ablution')
  await button(p, 'Use Petal Ablution · 1 AP').click()
  await expect(button(p, 'Misfortune Attack')).toBeVisible()
  await reloadSaved(p)
  await button(p, 'Misfortune Attack').click()
  await logged(p, 'Remove Misfortune Attack · Magnitude 0')
  s = current(5)
  while (s.commands.length < 9) s = step(s, ai(s))
  await load(s)
  await expect(button(p, 'Defend · 1 AP')).toBeEnabled()
  await button(p, 'Defend · Free').click()
  await logged(p, 'Defend · [1 Free]')
})

test('retire old autosaves and reject old imports without replacing the current duel', async ({
  page: p,
}) => {
  await p.goto('./')
  await expect(button(p, 'Deploy')).toBeVisible()
  const current = JSON.parse(serialize(start(7, 0)))
  const old = JSON.stringify({ ...current, revision: current.revision - 1, commands: ['retired'] })
  async function local(write?: string) {
    return p.evaluate(
      (write) =>
        new Promise<string>((resolve, reject) => {
          const open = indexedDB.open('mutts-crawl')
          open.onerror = () => reject(open.error)
          open.onsuccess = () => {
            const db = open.result
            const tx = db.transaction('runs', write ? 'readwrite' : 'readonly')
            const runs = tx.objectStore('runs')
            if (write) runs.put(write, 'current')
            const read = runs.get('current')
            tx.oncomplete = () => {
              db.close()
              resolve(read.result)
            }
            tx.onabort = () => reject(tx.error)
          }
        }),
      write
    )
  }
  await expect.poll(() => local()).toContain('"zone4"')
  expect(await local(old)).toEqual(old)
  await reloadSaved(p)
  await expect(button(p, 'Deploy')).toBeVisible()
  await expect.poll(() => local()).toContain('"zone4"')
  const fresh = await local()
  expect(JSON.parse(fresh)).toEqual({ ...current, commands: ['zone4'] })
  await menu(p, 'Restart and Saves')
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'old.json', mimeType: 'application/json', buffer: Buffer.from(old) })
  await expect(p.getByRole('alert')).toContainText('Current save unchanged')
  expect(await local()).toEqual(fresh)
})

test('the battlefield and all five sprites stay still between commands with motion enabled', async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.addInitScript(() => {
    // Check sprite transforms separately so a static but distorted pose still fails.
    const draw = CanvasRenderingContext2D.prototype.drawImage
    const samples = new Map<CanvasImageSource, Set<string>>()
    Object.assign(window, { samples })
    CanvasRenderingContext2D.prototype.drawImage = function (
      this: CanvasRenderingContext2D,
      ...args: Parameters<typeof draw>
    ) {
      const [image, ...coords] = args
      if (this.canvas.closest('.scenery') && image instanceof HTMLCanvasElement) {
        if (!samples.has(image)) samples.set(image, new Set())
        const matrix = this.getTransform()
        if (Math.abs(Math.hypot(matrix.a, matrix.b) - Math.hypot(matrix.c, matrix.d)) > 0.00001) {
          samples.get(image)!.add('non-uniform')
        }
        samples.get(image)!.add([matrix.toString(), ...coords].join())
      }
      return draw.apply(this, args)
    } as typeof draw
  })
  await p.goto('./')
  await example(p, 175)
  await button(p, 'Zone 3').click()
  await p.waitForTimeout(1000)
  const samples = await p.evaluate(async () => {
    const { samples } = window as unknown as Window & { samples: Map<unknown, Set<string>> }
    samples.clear()
    const canvas = document.querySelector<HTMLCanvasElement>('.scenery canvas')!
    const frame = canvas.toDataURL()
    await new Promise((resolve) => setTimeout(resolve, 1250))
    return {
      still: canvas.toDataURL() === frame,
      poses: Array.from(samples.values(), (set) => set.size),
    }
  })
  expect(samples).toEqual({ still: true, poses: [1, 1, 1, 1, 1] })
})

test.describe('square pixels on a dense phone display', () => {
  test.use({
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  test('a shared appearance survives draft, resize and offline replay', async ({ page: p, context }) => {
    await p.goto('./')
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
    await button(p, 'Roll Builds').tap()
    await p.getByLabel('Build Seed').fill('36')
    await expect(p.locator('.sheet [data-look=riverbell]')).toBeVisible()
    await button(p, 'Use Build').tap()
    const canvas = p.locator('.scenery canvas')
    const checkRatio = async () => {
      const portraits = p.locator('img[data-look]')
      await expect(portraits.first()).toBeVisible()
      expect(
        await portraits.evaluateAll((images) =>
          images.every((img) => getComputedStyle(img).objectFit === 'contain')
        )
      ).toBe(true)
      await expect
        .poll(() =>
          canvas.evaluate((el: HTMLCanvasElement) => {
            const rect = el.getBoundingClientRect()
            return (
              el.width * 288 === el.height * 370 &&
              Math.abs(rect.width / rect.height - 370 / 288) < 0.001 &&
              Math.abs(el.width - Math.min(2220, rect.width * devicePixelRatio)) <= 185
            )
          })
        )
        .toBe(true)
    }
    await checkRatio()
    await button(p, 'Deploy').tap()
    await menu(p, 'Independent Skills')
    const face = button(p, 'Command Cog').locator('img[data-look=riverbell]')
    await expect(face).toBeVisible()
    await expect(button(p, 'Command Cog')).toBeEnabled()
    await screen(p, 'riverbell')
    await p.setViewportSize({ width: 320, height: 680 })
    await checkRatio()
    await p.setViewportSize({ width: 844, height: 390 })
    await checkRatio()
    await context.setOffline(true)
    await reloadSaved(p)
    await menu(p, 'Independent Skills')
    await expect(face).toBeVisible()
    await checkRatio()
  })
})

test('battlefields and pixel icons survive an offline scene change without changing the duel', async ({
  page: p,
  context,
}) => {
  await p.goto('./')
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await expect.poll(() => p.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await button(p, 'Roll Builds').click()
  await p.getByLabel('Build Seed').fill('10')
  await p.locator('.roll .gold').nth(2).click()
  await screen(p, 'review-build')
  await button(p, 'Use Build').click()
  await expect(button(p, 'Zone 2 Rowan')).toHaveAttribute('aria-pressed', 'true')
  await button(p, 'Deploy').click()
  await expect(p.locator('.turn-page').first()).toBeVisible()
  await context.setOffline(true)
  const sizes = await p.evaluate(async () => {
    const manifest = await (await fetch('./manifest.webmanifest')).json()
    const urls = ['./favicon.png', ...manifest.icons.map((entry: { src: string }) => entry.src)]
    return Promise.all(
      urls.map(async (src) => {
        const icon = new Image()
        icon.src = src
        await icon.decode()
        return [icon.naturalWidth, icon.naturalHeight]
      })
    )
  })
  expect(sizes).toEqual([
    [48, 48],
    [192, 192],
    [512, 512],
  ])
  await button(p, 'Action Skills').click()
  await expect(p.locator('.skill-info img')).toHaveCount(0)
  await expect(p.locator('.skill-pick')).toHaveCount(4)
  await button(p, 'Close').click()
  const state = await p.locator('aside').textContent()
  for (const region of ['bellwater', 'meadow', 'causeway', 'forge']) {
    if (region !== 'bellwater') {
      await menu(p, 'Restart and Saves')
      await p.getByRole('combobox', { name: 'Battlefield' }).selectOption(region)
      await button(p, 'Close').click()
    }
    await expect(p.locator('main')).toHaveAttribute('data-region', region)
    await expect(p.locator('.scenery canvas')).toHaveCount(1)
    expect(await p.locator('aside').textContent()).toEqual(state)
    for (const [width, height] of [
      [1280, 900],
      [360, 800],
    ]) {
      await p.setViewportSize({ width, height })
      await expect
        .poll(() => p.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width)
      const malformed = await p.locator('img[data-icon]').evaluateAll(async (els) => {
        const images = els as HTMLImageElement[]
        await Promise.all(images.map((image) => image.decode()))
        return images.flatMap((el) => {
          const { width, height } = el.getBoundingClientRect()
          const validSize =
            Math.abs(width - 16 * parseFloat(getComputedStyle(document.documentElement).fontSize)) < 0.1
          const rendering = getComputedStyle(el).imageRendering
          if (
            el.naturalWidth === 16 &&
            el.naturalHeight === 16 &&
            validSize &&
            width === height &&
            rendering === 'pixelated'
          )
            return []
          return [
            {
              icon: el.dataset.icon,
              width,
              height,
              rendering,
              source: [el.naturalWidth, el.naturalHeight],
            },
          ]
        })
      })
      expect(malformed).toEqual([])
      await p.evaluate(() => document.fonts.ready.then(() => true))
      await screen(p, 'review-' + region + '-' + width)
    }
  }
  await reloadSaved(p)
  await expect(p.locator('main')).toHaveAttribute('data-region', 'forge')
  await expect(p.locator('.turn-page').first()).toBeVisible()
})
test('Riverside Plaza shows ordered Tags, status effects and a separate Reaction decision', async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 512, height: 288 })
  await p.goto('./')
  await button(p, 'Roll Builds').click()
  await p.getByLabel('Build Seed').fill('47')
  await expect(p.locator('.roll .entry')).toHaveCount(18)
  await expect(p.locator('.roll img')).toHaveCount(0)
  await inspectText(p, 'Wildfire Eclipse')
  await button(p, 'Wildfire Eclipse').click()
  const details = p.getByRole('dialog', { name: 'Skill Details' })
  await expect(details).toContainText('100 BP')
  await details.getByRole('button', { name: 'Close' }).click()
  await button(p, 'Select Build 2').click()
  await button(p, 'Use Build').click()
  await button(p, 'Deploy').click()
  await button(p, 'Next Skill').click({ timeout: 12000 })
  await expect(p.locator('.use')).toBeDisabled()
  await expect(p.locator('.current-skill')).toContainText('45 → 38')
  await expect(p.locator('.current-skill .tag')).toHaveText([
    '[Action]',
    '[Attack]',
    '[Fire]',
    '[Blind]',
    '[If Target Wounded]',
    '[1]',
    '[2]',
    '[3]',
  ])
  for (const cls of ['.page', '.use', '.current-skill'])
    expect(await p.locator(cls).evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(
      1
    )
  await button(p, 'Banes and Boons').click()
  await p.getByText('Bane · Hinder Attack · Magnitude 7').click()
  await expect(p.getByRole('dialog')).toContainText('Boon · Reduce Bane')
  await button(p, 'Close').click()
  await button(p, 'End Turn').click()
  await expect(p.getByText(/Incoming · 15/)).toBeVisible()
  await button(p, 'Defend · 1 AP').click()
  await logged(p, 'Defend')
})

test('Damage Value fills the meter and Regenerate updates the log, zone and saved state', async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 512, height: 288 })
  await p.goto('./')
  await fixture(p, start(20, 0))
  await button(p, 'Deploy').click()
  const rowan = button(p, 'Inspect Rowan Status')
  await expect(rowan).toHaveAccessibleDescription('Damage Value 37 / Defeat Threshold 165', {
    timeout: 12000,
  })
  await expect(p.locator('.vitals .damage')).toHaveText(['Damage 37/165', 'Damage 0/120'])
  const fills = await p
    .locator('.vitals i i')
    .evaluateAll((els) => els.map((el) => parseFloat((el as HTMLElement).style.width)))
  expect(fills[0]).toBeCloseTo((100 * 37) / 165)
  expect(fills[1]).toBe(0)
  await screen(p, 'damage-compact')
  await button(p, 'Expand Battle Log').click()
  await expect(p.getByRole('log')).toContainText('47 Acid Damage · 47/165')
  await expect(p.getByRole('log')).toContainText('Regenerate · Damage Value reduced by 10 · 37/165')
  await button(p, 'Close').click()
  await button(p, 'Zone 2 Rowan').click({ position: { x: 30, y: 12 } })
  await expect(p.getByRole('dialog')).toContainText('Damage Value 37 / Defeat Threshold 165')
  await button(p, 'Close').click()
  await reloadSaved(p)
  await expect(rowan.locator('.damage')).toHaveText('Damage 37/165')
  await p.setViewportSize({ width: 1024, height: 576 })
  const ap = p.locator('.focus-row b').first()
  await ap.hover()
  await expect(ap.locator('xpath=ancestor::button')).toHaveCount(0)
  await expect(ap).not.toHaveCSS('cursor', 'pointer')
  const acting = button(p, 'Banes and Boons')
  await acting.hover()
  await expect(acting).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(acting).toHaveCSS('text-decoration-line', 'underline')
  await screen(p, 'damage-desktop')
  const badge = rowan.locator('em')
  const box = await badge.boundingBox()
  expect(box!.y + box!.height).toBeLessThanOrEqual((await acting.boundingBox())!.y)
  await expect(badge).toHaveCSS('white-space', 'nowrap')
})

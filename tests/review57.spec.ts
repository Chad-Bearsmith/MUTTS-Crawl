// Review 57 deployment ruling and SRD 41 Recovery selections.
// Use the production import flow with local deterministic purchases.
import { test, expect, type Page } from '@playwright/test'
import { exampleBuild } from './workshop.ts'
import { party } from '../src/rules/party.ts'
import { compile } from '../src/rules/construction.ts'
import { begin, play } from '../src/encounters/run.ts'
import { visit } from '../scripts/play-route.ts'
import { valleyJourney } from '../scripts/valley-fixture.ts'
import { journey, advance, type Journey } from '../src/journey/journey.ts'
import { encodeState } from '../src/journey/direct.ts'

const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function open(page: Page, j: Journey) {
  await page.goto('./')
  await btn(page, 'Manage Saves').tap()
  await page.locator('input[type=file]').setInputFiles({
    name: 'local.json',
    mimeType: 'application/json',
    buffer: Buffer.from(encodeState(j)),
  })
  await btn(page, 'Export').waitFor()
  await btn(page, 'Back').tap()
  await btn(page, 'Continue').tap()
  await page.locator('.saves button').first().tap()
}
test.use({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
test('57 · legal starts checked, row tap, keyboard cancel and confirmation on touch', async ({
  page,
}) => {
  const j = visit(journey(32, 0), 64)
  const b = exampleBuild(0)
  b.skills.push(
    compile(
      'Beacon',
      150,
      ['function.passive', 'boon.hidden', 'boon.boost', 'unique.activated'].map((id) => ({ id }))
    )
  )
  j.party = { ...party(b, 65), live: true }
  j.battle = begin(
    { seed: 805020898, choice: 0, kind: 'Boss', tier: 'Heroic Boss' },
    j.party,
    j.battle!.cast
  )
  if (j.battle.next.auto) j.battle = play(j.battle)
  await open(page, j)
  await btn(page, 'Deploy').tap()
  const panel = page.getByRole('dialog', { name: /Deployment/ })
  const checked = panel.locator('input:checked')
  await expect(checked).toHaveCount(2)
  const marks = panel.locator('input[type=checkbox] + span[aria-hidden=true]')
  await expect(marks).toHaveText(['✓', '✓'])
  await panel.locator('label').first().tap()
  await expect(checked).toHaveCount(1)
  await expect(marks).toHaveText(['–', '✓'])
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await btn(page, 'Deploy').tap()
  await expect(checked).toHaveCount(2)
  await btn(page, 'Clear All').tap()
  await expect(checked).toHaveCount(0)
  await btn(page, 'Select All').tap()
  await expect(checked).toHaveCount(2)
  await panel.getByRole('button', { name: 'Deploy' }).tap()
  await expect(panel).toHaveCount(0)
  await expect(btn(page, 'Deploy')).toHaveCount(0)
})
test('57 · Recovery shows wounded recipients once each, cancel preserves costs, confirmation pays once', async ({
  page,
}) => {
  const j = visit(valleyJourney(1, 0), 2)
  const b = exampleBuild(14)
  b.skills.push(
    compile(
      'Silver Spring',
      150,
      [
        'function.action',
        'effect.recover',
        'range.self',
        'range.same-zone',
        { id: 'unique.n-targets', n: 2 },
        { id: 'restriction.charges', n: 3 },
      ].map((t) => (typeof t === 'string' ? { id: t } : t))
    )
  )
  j.party = { ...party(b, 65), live: true }
  j.party.field.forEach((u, i) => (u.damage = 25 + 10 * i))
  await open(page, advance(j, { type: 'beginCamp' }))
  await btn(page, 'Choose Targets').tap()
  const panel = page.getByRole('dialog', { name: 'Silver Spring' })
  const targets = panel.getByRole('checkbox')
  await expect(targets).toHaveCount(2)
  await targets.first().tap()
  await expect(btn(page, 'Roll Once')).toBeDisabled()
  await panel.getByRole('button', { name: 'Close' }).tap()
  await btn(page, 'Choose Targets').tap()
  await expect(panel).toContainText('3 Charges left')
  await targets.last().tap()
  await expect(panel.locator('input:checked')).toHaveCount(2)
  await btn(page, 'Roll Once').tap()
  await expect(panel).toHaveCount(0)
  await expect(page.getByText('Critical Success · Silver Spring').first()).toBeVisible()
})

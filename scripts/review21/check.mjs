import { chromium } from '@playwright/test'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const folder = resolve(process.argv[2] ?? '../scratch/review21')
const html = readFileSync(resolve(folder, 'MUTTS-Review-21.html'), 'utf8')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const failures = []
  p.on('pageerror', (e) => {
    console.log(e.message.slice(0, 220))
    failures.push(e.message)
  })
  p.on('request', (r) => {
    if (!/^(data:|file:|blob:)/.test(r.url())) failures.push(r.url().slice(0, 50))
  })
  p.setDefaultTimeout(2800)
  await p.setContent(html, { timeout: 15000 })
  const btn = (name) => p.getByRole('button', { name, exact: true })
  const click = (name) => btn(name).click()
  const shot = async (name) => {
    await p.waitForTimeout(240)
    const metrics = await p.evaluate(() => [
      document.querySelector('main')?.dataset.screen,
      ...Array.from(
        document.querySelectorAll(
          '.page,.turn-page,.rbox,.review-unit,.hit,.battle-card,.rbox .pair button,.current-skill,.card-face,.balance,.report,dialog'
        )
      )
        .filter((e) => e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2)
        .map((e) => [e.className, e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]),
    ])
    console.log(name, JSON.stringify(metrics))
    if (metrics.length > 1) failures.push([name, metrics])
    const offset = await p
      .locator('aside .portrait')
      .evaluateAll(
        (nodes) =>
          nodes.filter((e) => e.getBoundingClientRect().x !== 698 || e.width !== 72 || e.height !== 72)
            .length
      )
    assert.equal(offset, 0, name)
    await p.screenshot({ path: resolve(folder, name + '.png') })
  }
  await p.waitForSelector('main')
  await shot('approach')
  await click('Fight')
  await shot('turn')
  await p.keyboard.press('ArrowDown')
  assert.equal(await p.locator('.reticle').getAttribute('data-unit'), 'enemy1')
  await p.keyboard.press('ArrowUp')
  assert.equal(await p.locator('.reticle').getAttribute('data-unit'), 'enemy0')
  await click('Choose Target')
  await shot('choose')
  await click('Back')
  await click('End Turn')
  await shot('react')
  await click('Defend · 1 AP')
  await shot('hit')
  assert.match(await p.locator('.rbox').innerText(), /Blind 7/)
  assert.match(await p.locator('.rbox').innerText(), /54 \/ 180/)
  await click('Battle Log')
  await shot('log')
  await click('Close')
  const current = () => p.locator('main').getAttribute('data-screen')

  const choose = async (t) => {
    await click('Menu')
    await p.locator('dialog').getByText('Other Encounters').click()
    await p.locator('dialog button').filter({ hasText: t }).click()
    assert.equal(await current(), 'Approach')
  }
  async function finish() {
    for (let i = 0; i < 20; i++) {
      const now = await current()
      if (now === 'Result') await click('Continue')
      else if (now === 'Reaction') await click('Pass')
      else if (now === 'Critical Success') await click('Double Degrees')
      else return now
    }
    throw Error('Did not return control')
  }
  assert.equal(await finish(), 'Turn Results')
  await shot('recap')
  await click('Retry Turn')
  await click('Menu')
  await click('Other Encounters')
  await shot('locations')
  await click('Close')
  await click('Combatants')
  await shot('lineup')
  await click('Close')
  await click('Next Skill')
  await p.locator('[data-unit="enemy2"]').focus()
  await p.keyboard.press('Enter')
  assert.equal(await p.locator('.fighter.reticle').count(), 2)
  await shot('split')
  await click('Use · 1 AP')
  await shot('double')
  await click('Continue')
  await click('Move')
  await click('Zone I · 1 AP')
  await shot('moved')
  await click('Menu')
  await click('Restart Turn')
  await click('Choose Target')
  await p.locator('.people button').nth(1).click()
  await click('Back')
  assert.equal(await p.locator('.reticle').getAttribute('data-unit'), 'enemy0')
  await click('Choose Target')
  await p.locator('.people button').nth(1).click()
  await click('Select')
  assert.equal(await p.locator('.reticle').getAttribute('data-unit'), 'enemy1')
  await click('Use · 1 AP')
  await shot('single')
  await click('Continue')
  await click('Inspect Undead Courier')
  await shot('condition')
  await click('Close')
  const names = [
    'Riverside Plaza',
    'Windmill Hills',
    'Flooded Belfry',
    'Sunken Kiln',
    'Ferry Crossing',
    'Autumn Weir',
    'Ember Foundry',
  ]
  for (const [i, t] of names.entries()) {
    await choose(t)
    await shot('map-' + i)
    await click('Fight')
    await shot('theme-' + i)
    await click('Choose Target')
    await shot('list-' + i)
    await click('Back')
    if (i === 1) {
      await p.locator('[data-unit=enemy1]').press('Enter')
      assert.equal(await current(), 'Targets')
      assert(await p.locator('.people button').nth(1).isDisabled())
      await p.keyboard.press('Escape')
    }
    if (i === 2) {
      await btn('Combat Zone III').locator('b').click()
      for (let j = 1; j < 4; j++) await p.locator('.people button').nth(j).click()
      await shot('crowd')
      await click('Select')
      assert.equal(await p.locator('.reticle').count(), 4)
      await click('Next Skill')
      await click('Use · 1 AP')
      await shot('blast')
      assert.equal(await p.locator('.hit').count(), 4)
      assert.equal(await p.locator('.hit strong').count(), 2)
      await click('Continue')
      await shot('survived')
    }
    if (i === 3) {
      await click('End Turn')
      await click('Defend · 1 AP')
      await click('Continue')
      await click('Defend · 1 AP')
      await shot('critical')
      await click('Double Degrees')
      await shot('defense')
    }
    if (i === 4) {
      await p.locator('[data-unit=player]').press('Enter')
      assert.equal(await p.locator('.reticle').count(), 3)
      await click('Use · 1 AP')
      await shot('own')
      await click('Back')
      await p.locator('[data-unit=player]').press('Enter')
      assert.equal(await p.locator('.reticle').count(), 2)
    }
    if (i === 6) {
      await p.locator('[data-unit=enemy1]').press('Enter')
      await click('Use · 1 AP')
      assert.equal(await finish(), 'Victory')
      await shot('won')
      assert.equal(await p.getByText('+10 Wealth', { exact: true }).count(), 1)
    }
  }
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}

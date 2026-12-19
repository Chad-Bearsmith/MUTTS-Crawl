const fs = require('fs'),
  path = require('path'),
  assert = require('node:assert/strict')
const { chromium } = require('@playwright/test')
const { PNG } = require('pngjs')
const output = path.join(__dirname, 'out'),
  frames = path.join(output, 'Frames')
fs.mkdirSync(frames, { recursive: true })
let b,
  p,
  n,
  errors = [],
  count = 0,
  small = [],
  bad = [],
  checked = 0,
  states = {},
  profile = 'phone',
  renders = []
async function shot(id) {
  const src = await p.evaluate(() => document.querySelector('canvas').toDataURL().split(',')[1])
  fs.writeFileSync(path.join(frames, id + '.png'), Buffer.from(src, 'base64'))
}
async function open(name, width = 844, height = 390, dpr = 2) {
  n = name
  p = await b.newPage({
    viewport: { width, height },
    deviceScaleFactor: dpr,
    isMobile: dpr > 1,
    hasTouch: dpr > 1,
    offline: true,
  })
  p.setDefaultTimeout(5500)
  p.on('pageerror', (err) => {
    errors.push([name, err.message.slice(0, 120), err.stack.split('\n')[1]?.slice(0, 93)])
  })
  await p.setContent(fs.readFileSync(path.join(output, n + '.html'), 'utf8'))
  await p.waitForFunction(
    (k) =>
      k === 'Journey'
        ? window.review?.s
        : k === 'Combat' || k === 'Windmill-Hills'
          ? document.querySelector('canvas')?.getAttribute('aria-label')
          : k === 'Crossings'
            ? document.querySelector('canvas').dataset.view
            : window.done || window.failed,
    n
  )
  await p.evaluate((k) => {
    window.hitsNow = () =>
      k === 'Crossings'
        ? []
        : k === 'Journey' || k === 'Town'
          ? ui.getHits()
          : k === 'Combat'
            ? view.buttons.map((a) => ({ ...a, key: a.cmd }))
            : k === 'Windmill-Hills' || /Belfry|Kiln/.test(k)
              ? liveButtons.map(({ label, x, y, width, height }) => ({
                  key: label,
                  x: 680 + 2 * x,
                  y: y * 2,
                  w: width * 2,
                  h: height * 2,
                }))
              : review.hits()
    window.checks = []
    window.check = (id) => {
      const boxes = hitsNow()
      const problems = [],
        small = []
      for (const [i, a] of boxes.entries()) {
        if (a.w < 48 || a.h < 48) small.push([a.key, a.w, a.h])
        if (
          ![a.x, a.y, a.w, a.h].every(Number.isFinite) ||
          a.x < 0 ||
          a.x + a.w > 960 ||
          a.y < 0 ||
          a.y + a.h > 540
        )
          problems.push([a.key, 'bounds', a.x, a.y])
        for (const o of boxes.slice(i + 1))
          if (
            Math.min(a.x + a.w, o.x + o.w) > Math.max(a.x, o.x) &&
            Math.min(a.y + a.h, o.y + o.h) > Math.max(a.y, o.y)
          )
            problems.push([a.key, o.key])
      }
      checks.push({ id, small, problems, num: boxes.length })
    }
    check('open')
  }, n)
}
async function close() {
  let a = await p.evaluate(() => checks)
  count += a.length
  states[n] = (states[n] || 0) + a.length
  for (const row of a) {
    checked += row.num
    if (row.small.length) small.push([n, row.id, row.small])
    if (row.problems.length) bad.push([n, row.id, row.problems])
  }
  await p.close()
}
async function test(name) {
  await open(name)
  if (n === 'Journey') {
    await p.evaluate(() => {
      const e = document.getElementById('example')
      for (let i = 0; i < e.options.length; i++) {
        e.selectedIndex = i
        e.onchange()
        check('save' + i)
      }
      e.value = '3'
      e.onchange()
      review.act('main1')
      for (let i = 0; i < 72; i++) {
        if (i && i % 8 === 0) review.act('next')
        review.act('pick' + i)
        check('model' + i)
        if (review.s.draft.i !== i) throw Error('model ' + i)
      }
    })
    await shot('Gallery')
    await p.evaluate(() => {
      review.s.draft.label = 'Willow Brightwood'
      review.act('roll')
      check('roll')
    })
    await shot('Builds')
    await p.evaluate(() => {
      const orig = structuredClone(review.s.draft)
      for (const b of hitsNow().filter((x) => x.key.startsWith('skill'))) {
        Object.assign(review.s.draft, orig)
        review.render()
        review.act(b.key)
        check(b.key)
        const sub = structuredClone(review.s.draft)
        for (const t of hitsNow().filter((x) => x.key.startsWith('tag'))) {
          Object.assign(review.s.draft, sub)
          review.render()
          review.act(t.key)
          check(t.key)
        }
      }
      Object.assign(review.s.draft, orig)
      review.render()
      review.act('choose0')
      check('finish')
    })
    await shot('Begin')
    await p.evaluate(() => {
      const q = review
      for (const name of ['Alexandra Stormwind', 'W'.repeat(20)]) {
        q.s.draft.label = name
        q.render()
        check('long name')
      }
      const s = q.s.draft
      q.act('skill00')
      const item = ui.builds[0][0]
      item.labels = Array.from({ length: 34 }, (_, i) => 'Review ' + i)
      q.render()
      const shown = new Set()
      for (let i = 0; i < 12; i++) {
        const hits = hitsNow()
        for (const h of hits) if (h.key.startsWith('tag')) shown.add(h.key)
        check('extra tags')
        const next = hits.find((h) => h.key.startsWith('moretags'))
        if (!next) break
        q.act(next.key)
      }
      if (shown.size !== 34) throw Error('Missed tags ' + shown.size)
    })
  } else if (n === 'Town') {
    await shot('Party')
    await p.evaluate(() => {
      review.s.i = 1
      review.render()
      check('Defeated member')
    })
    await shot('Defeated')
    await p.evaluate(() => {
      review.s.i = 0
      review.render()
    })
    await p.evaluate(() => {
      let q = review
      for (let j = 0; j < ui.cases.length; j++)
        for (let step of ['party', 'rest', 'rested', 'town', 'journey', 'market']) {
          Object.assign(q.s, { example: j, i: 0, holder: 0, step, page: 0, tab: 'Skills', selling: false })
          q.render()
          check(j + step)
          if (step === 'rest' && j >= 4) {
            q.act('restNext')
            check('next')
          }
          if (step === 'party') {
            for (let i = 0; i < ui.cases[j].states[0].members.length; i++) {
              q.s.i = i
              q.render()
              check('party' + i)
            }
          }
          if (step === 'market') {
            q.act('selling')
            check('sell')
          }
        }
    })
    await shot('Sell')
    await p.evaluate(() => {
      const q = review
      for (const name of ['Willow Brightwood', 'Alexandra Stormwind', 'W'.repeat(20)]) {
        const state = ui.cases[4].states[0]
        state.members[0].name = name
        for (const step of ['town', 'party', 'rest', 'rested', 'market']) {
          Object.assign(q.s, { example: 4, i: 0, holder: 0, step, selling: true, tab: 'Skills', page: 0 })
          q.render()
          check('long ' + step)
        }
      }
      const stock = ui.cases[5].states[0].market
      stock.push(...structuredClone(stock), ...structuredClone(stock))
      q.s.selling = false
      q.s.example = 5
      q.render()
      const names = new Set()
      for (let i = 0; i < 3; i++) {
        check('extra stock')
        for (const t of hitsNow()) if (t.key.startsWith('stock')) names.add(t.key)
        q.act('marketNext')
      }
      if (names.size !== stock.length) throw Error('stock pager')
      Object.assign(q.s, { example: 5, i: 0, step: 'party', tab: 'Skills', page: 0 })
      q.render()
      q.act('rosterNext')
      if (q.s.i !== 4) throw Error('page two')
      q.act('rosterPrev')
      if (q.s.i !== 0) throw Error('page one')
    })
    for (const [step, id] of [
      ['rest', 'Rest'],
      ['town', 'Town'],
      ['party', 'Seven'],
    ]) {
      await p.evaluate((step) => {
        Object.assign(review.s, { example: 5, i: 0, step, restPage: 0, holder: 0 })
        review.render()
      }, step)
      await shot(id)
    }
  } else if (['Fusion', 'Flaws', 'Progression'].includes(n)) {
    assert.equal(await p.evaluate(() => document.activeElement.tagName), 'CANVAS')
    if (n === 'Fusion') await shot('Fusion-Primary')
    await p.keyboard.press('ArrowDown')
    await p.keyboard.press('Enter')
    await p.evaluate((k) => {
      check('key')
      for (let i = 0; i < document.querySelector('#example').options.length; i++) {
        const reset = () => {
          if (k === 'Progression') review.select(i)
          else {
            review.s.example = i
            review.reset()
          }
        }
        reset()
        check(i)
        const bs = hitsNow()
          .map((x) => x.key)
          .filter((key) =>
            k === 'Progression'
              ? !['take', 'leave', 'decline', 'train', 'confirm'].includes(key)
              : key.startsWith('pick')
          )
        for (const key of bs) {
          reset()
          review.act(key)
          check(i + key)
        }
      }
    }, n)
    await shot(n)
  } else await more()
  await close()
}
;(async () => {
  b = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  })
  try {
    const list =
      process.argv.length > 2
        ? process.argv.slice(2)
        : fs
            .readdirSync(output)
            .filter((x) => x.endsWith('.html') && x !== 'index.html')
            .map((x) => x.slice(0, -5))
    for (const name of list) {
      try {
        await test(name)
      } catch (e) {
        errors.push([name, e.message.slice(0, 240)])
        await p?.close()
      }
    }
    const report = { states, count, checked, errors, bad, small, renders }
    fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify(report, null, 1))
    console.log(
      JSON.stringify({
        states,
        count,
        checked,
        errors: errors.slice(0, 5),
        bad: bad.slice(0, 6),
        small: small.slice(0, 5),
        total: [errors.length, bad.length, small.length],
      })
    )
    if (errors.length || bad.length || small.length) process.exitCode = 1
  } finally {
    await b.close()
  }
})()

async function more() {
  if (n === 'Combat') {
    await shot('Combat')
    for (let site = 0; site < (await p.evaluate(() => data.sites.length)); site++) {
      await p.evaluate((i) => {
        loc = i
        selectScenario('aim')
        check('palette ' + i)
      }, site)
      await shot('Combat-Palette-' + (site + 1))
    }
    await p.evaluate(() => {
      loc = 0
      selectScenario('aim')
    })
    await p.evaluate(() => {
      for (let site = 0; site < data.sites.length; site++) {
        loc = site
        for (const sample of ['list', 'aim', 'skillExample', 'logExample', 'react']) {
          selectScenario(sample)
          check(sample)
          for (const key of view.buttons
            .filter((a) => a.cmd.startsWith('tag:') || a.cmd.startsWith('skill:'))
            .map((a) => a.cmd)) {
            selectScenario(sample)
            act(key)
            check(key)
          }
        }
        for (const h of Object.keys(
          game.start('react', n, loc).h === undefined ? {} : data.sets?.[n]?.paths || {}
        )) {
          selectScenario('react')
          state.h = h
          paint()
          check('react' + h)
        }
      }
      loc = 0
      selectScenario('aim')
    })
    await p.evaluate(() => {
      for (const size of [1, 6, 8]) {
        n = size
        selectScenario('list')
        check('formation' + size)
        for (const z of [1, 2, 3, 4, 5]) {
          act('zone:' + z)
          check('list ' + size + ' ' + z)
        }
      }
      n = 8
      selectScenario('aim')
    })
    await p.keyboard.press('m')
    for (const [key, expect] of [
      ['ArrowUp', 0],
      ['ArrowDown', 0],
      ['ArrowLeft', 1],
      ['ArrowRight', 3],
    ]) {
      await p.keyboard.press(key)
      const val = await p.evaluate(() => {
        check('move')
        return state.dest ?? null
      })
      console.log(key, val)
      assert.equal(val, expect)
    }
    for (const sample of ['react', 'list', 'skillExample', 'logExample']) {
      await p.locator('#' + sample).click()
      await shot(sample)
    }
  } else if (n === 'Crossings') {
    await p.evaluate(() => {
      const group = document.querySelector('#group'),
        field = document.querySelector('#location')
      for (let j = 0; j < field.options.length; j++) {
        field.selectedIndex = j
        for (let i = 0; i < group.options.length; i++) {
          group.selectedIndex = i
          group.onchange()
          check([j, i])
        }
      }
      group.value = 'Eight'
      group.onchange()
    })
    await shot('Crossing')
    for (let site = 0; site < (await p.locator('#location option').count()); site++) {
      await p.evaluate((i) => {
        const f = document.getElementById('location')
        f.selectedIndex = i
        f.onchange()
        check('field ' + i)
      }, site)
      await shot('Field-Palette-' + (site + 1))
    }
  } else if (n === 'Windmill-Hills') await hills()
  else if (n !== 'Crossings') await dungeon()
}

async function dungeon() {
  console.log(n, await p.evaluate(() => window.failed || 'ready'))
  await p.evaluate(() => {
    for (const id of Object.keys(review.scenes)) {
      try {
        review.scene(id)
        check(id)
        if (id === 'Seven Members' || id === 'Seven Activities' || id === 'Six Targets') {
          for (let i = 0; i < 3; i++) {
            liveButtons.find((b) => b.label === 'Next')?.fn()
            check(id + ' page ' + i)
          }
        }
        if (id === 'Party View') {
          for (let i = 0; i < liveButtons.length; i++) {
            const key = liveButtons[i].key
            if (!/^(tab|pick|item)/.test(key)) continue
            liveButtons[i].fn()
            check(key)
            if (key.startsWith('item')) {
              const keys = liveButtons.filter((b) => b.key.startsWith('tag')).map((b) => b.key)
              for (const k of keys) {
                rosterPanel.act(k)
                check(k)
                rosterPanel.act('back')
              }
            }
            rosterPanel.reset()
            redraw()
          }
        }
      } catch (e) {
        throw Error(id + ' ' + e.message + ' ' + e.stack.slice(0, 240))
      }
    }
  })
  for (const id of [
    'Party Recovery',
    'Party View',
    'Seven Members',
    'Seven Activities',
    'Six Targets',
    'Large Party Summary',
    'Five Digit Wealth',
    'Wounded and At Risk',
    'Scene Results',
    'Journal',
    'Members',
  ]) {
    await p.evaluate((id) => review.scene(id), id)
    await shot(n + '-' + id.replaceAll(' ', '-'))
  }
  await p.evaluate(() => {
    review.scene('Members')
    openPanel('walk')
    w.damage = 0
    w.wealth = 100
    w.atRisk = 0
    redraw()
  })
  await shot(n + '-Explore')
  await p.evaluate(() => {
    w.wealth = 999
    redraw()
    check('Maximum label')
  })
  await shot(n + '-Wide-Balance')
}
async function hills() {
  await p.evaluate(() => {
    for (const id of ['town', 'visit', 'clear', 'mill', 'weir', 'arch']) {
      scene(id)
      check(id)
      for (const v of ['party', 'site', 'list', 'menu', 'walk']) {
        openPanel(v, v === 'site' ? 0 : nearby())
        check(v)
      }
    }
    scene('town')
  })
  await shot('Travel')
  await p.evaluate(() => openPanel('party'))
  await shot('Travel-Party')
}

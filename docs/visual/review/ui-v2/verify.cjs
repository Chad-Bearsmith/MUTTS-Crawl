// Serve the exported files directly from memory. No web server or network required.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict')
const {chromium} = require('@playwright/test')
const root = path.resolve(process.argv[2] || path.join(__dirname, 'out'))
const manifest = new Set(fs.readFileSync(path.join(root, 'SHA256SUMS'), 'utf8').trim().split('\n').map(s=>s.slice(66)))
const origin = 'https://ui-review.invalid'
async function verify() {
 const browser = await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
 try {
  const p = await browser.newPage({offline:true,viewport:{width:1366,height:768}})
  const errors = []
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(10000)
  await p.route('**/*', async route=>{
   const url = new URL(route.request().url())
   const file = url.pathname.slice(1)
   if (url.origin!==origin || !manifest.has(file)) {
    errors.push(url.href.slice(0,150))
    return route.abort()
   }
   return route.fulfill({path:path.join(root,file)})
  })
  await p.goto(origin+'/index.html')
  for (const [width,height] of [[320,620],[667,375],[1366,768]]) {
   await p.setViewportSize({width,height})
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  const entries = await p.locator('.study').evaluateAll(links=>links.map(n=>n.getAttribute('href')))
  assert.equal(entries.length,10)
  for (const [i,filename] of entries.entries()) {
   await p.locator('.study').nth(i).click()
   await p.waitForURL(origin+'/'+filename)
   await p.waitForFunction(k=>k==='Journey'?window.review?.s:k==='Combat'||k==='Windmill-Hills'?document.querySelector('canvas')?.getAttribute('aria-label'):k==='Crossings'?document.querySelector('canvas').dataset.view:window.done||window.failed,filename.slice(0,-5))
   assert.equal(await p.evaluate(()=>Boolean(window.failed)),false)
   const box = await p.locator('canvas').first().boundingBox()
   assert.equal(box.width,960)
   assert.equal(box.height,540)
   await p.goBack()
   await p.waitForURL(origin+'/index.html')
  }
  assert.deepEqual(errors,[])
  console.log('Verified ten offline study links and returns, desktop canvases and three index widths.')
 } finally {await browser.close()}
}
verify().catch(e=>{console.error(e);process.exitCode=1})

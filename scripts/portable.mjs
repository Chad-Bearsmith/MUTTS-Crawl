// Optional single-file preview. The installable PWA remains in dist/.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const read = (path) => readFileSync('dist/' + path, 'utf8')
const data = (path, mime) =>
  'data:' + mime + ';base64,' + readFileSync('dist/' + path).toString('base64')
const inlineArt = (path) =>
  read(path).replace(/\/MUTTS-Crawl\/(assets\/[\w.-]+\.webp)/g, (_, asset) => data(asset, 'image/webp'))
const page = read('index.html')
  .replace(/<link rel="(apple-touch-icon|manifest)"[^>]+>/g, '')
  .replace('/MUTTS-Crawl/icon-192.png', () => data('icon-192.png', 'image/png'))
  .replace(/<link rel="stylesheet"[^>]*href="\/MUTTS-Crawl\/([^"]+)"[^>]*>/, (_, path) => {
    const css = inlineArt(path).replace(/\/MUTTS-Crawl\/(assets\/[\w.-]+\.(woff2?))/g, (_, font, ext) =>
      data(font, 'font/' + ext)
    )
    return '<style>' + css + '</style>'
  })
  .replace(
    /<script [^>]*src="\/MUTTS-Crawl\/([^"]+)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="module" src="' +
      'data:text/javascript;base64,' +
      Buffer.from(inlineArt(path)).toString('base64') +
      '"></script>'
  )
  .replace(
    '</body>',
    () =>
      '<template id="notices">' +
      read('notices.txt').replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>'
  )
mkdirSync('.artifacts', { recursive: true })
writeFileSync('.artifacts/MUTTS-Crawl.html', page)

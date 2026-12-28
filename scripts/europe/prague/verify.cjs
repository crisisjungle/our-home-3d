// Isolated WebGL regression check. The offline module ships textures and mesh
// bytes via esbuild so this deliberately runs from file: without an HTTP server.
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { buildSync } = require('esbuild')
const { chromium } = require('playwright-core')

async function verify() {
  const dir = '/tmp/ai-runs/home/europe/prague/validation'
  fs.mkdirSync(dir, { recursive: true })
  const html = path.join(dir, 'index.html')
  const script = path.join(dir, 'verify.js')
  const host = fs.readFileSync(path.resolve(__dirname,'../../../web/europe/city.js'),'utf8')
  const literal = host.match(/export\s+const\s+parcels\s*=\s*(\[.*?\n\s*\])/s)?.[1]
  if (!literal) throw Error('Host parcels not found')
  const parcels = JSON.parse(literal.replace(/\/\/[^\n]*/g,'').replace(/,\s*\]/g,']'))
  let browser
  try {
    buildSync({
      entryPoints: [path.resolve(__dirname,'inspection.js')],
      outfile: script,
      bundle: true,
      target: 'es2022',
      define: { PRAGUE_PARCELS: JSON.stringify(parcels) },
      loader: { '.webp':'dataurl', '.bin':'binary' },
    })
    fs.writeFileSync(html, '<meta charset="utf-8"><style>*{margin:0}</style><script src="verify.js" defer></script>')
    browser = await chromium.launch({ channel: 'chrome', headless: true })
    const page = await browser.newPage({viewport: { width: 1280, height: 768 }})
    const errors = []
    page.on('pageerror', error => errors.push(error.stack || error.message))
    page.on('console', message => {
      if (message.type() === 'error' || /WebGL: CONTEXT_LOST/.test(message.text())) errors.push(message.text())
    })
    page.on('request', request => {
      if (/^https?:/.test(request.url())) errors.push('Expected fully offline assets')
    })
    await page.goto(pathToFileURL(html).href, { timeout: 100000 })
    await page.waitForFunction(() => window.check || window.failure, null, {timeout: 100000})
    const outcome = await page.evaluate(() => window.failure ?? window.check)
    if (typeof outcome === 'string') throw Error(outcome)
    console.log(JSON.stringify(outcome,null,2))
    let originalBlock
    for (const name of outcome.views) {
      const frame = await page.evaluate(id => window.view(id), name)
      const bytes = Buffer.from(frame.url.split(',')[1], 'base64')
      if (name === 'partyBefore') originalBlock = bytes
      if (name === 'composedWall' && bytes.equals(originalBlock)) throw Error('No site replacement in the street view')
      if (name === 'partyAfter' && !bytes.equals(originalBlock)) throw Error('The original street failed to restore')
      if (bytes.length < 14000) throw Error('Empty or incomplete rendering of ' + name)
      fs.writeFileSync(path.join(dir,name+'.jpg'),bytes)
      console.log(name, frame.triangles, 'triangles,', frame.calls, 'draw calls')
    }
    await page.evaluate(() => window.finish())
    if (errors.length) throw Error(errors.join('\n'))
    console.log('Passed. Screenshots:',dir)
  } finally {
    await browser?.close()
    fs.rmSync(script,{force:true})
    fs.rmSync(html,{force:true})
  }
}
verify().catch(error => {console.error(error);process.exitCode=1})

// Isolated WebGL regression check. The offline module ships textures and mesh
// bytes via esbuild so this deliberately runs from file: without an HTTP server.
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { buildSync } = require('esbuild')
const { chromium } = require('playwright-core')

async function verify() {
  const dir=process.env.MOST_DIR||'/tmp/ai-runs/home/europe/'+new Date().toISOString().slice(0,10)+'/prague/most'
  fs.mkdirSync(dir, { recursive: true })
  const dest=path.join(dir,process.env.MOST_QA==='base'?'before':'after')
  fs.mkdirSync(dest,{recursive:true})
  const html = path.join(dir, 'index.html')
  const script = path.join(dir, 'verify.js')
  let browser
  try {
    buildSync({
      entryPoints: [path.resolve(__dirname,'inspection-mostecka.js')],
      outfile: script,
      bundle: true,
      target: 'es2022',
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
    if(process.env.MOST_EXTRA)await page.evaluate(views=>window.more(views),JSON.parse(process.env.MOST_EXTRA))
    const frames={}
    for(const name of (process.argv.length>2?process.argv.slice(2):outcome.views)){
      const {eye,target,fov,url}=await page.evaluate(id=>window.view(id),name)
      const data=Buffer.from(url.split(',')[1],'base64')
      if(data.length<14000)throw Error('Unexpected empty frame '+name)
      fs.writeFileSync(path.join(dest,name+'.jpg'),data)
      frames[name]={eye,target,fov}
      if(process.env.MOST_RAYS&&name==='8'){
        const hits=await page.evaluate(()=>[[120,652],[133,648],[144,650],[174,642],[119,642],[116,660],[315,492]]
          .map(([x,y])=>[x,y,window.trace(x,y)]))
        console.log(JSON.stringify(hits))
      }
    }
    fs.writeFileSync(path.join(dest,'cameras.json'),JSON.stringify(frames))
    await page.evaluate(() => window.finish())
    if (errors.length) throw Error(errors.join('\n'))
    console.log('Passed',Object.keys(frames).length,'frames in',dest)
  } finally {
    await browser?.close()
    fs.rmSync(script,{force:true})
    fs.rmSync(html,{force:true})
  }
}
verify().catch(error => {console.error(error);process.exitCode=1})

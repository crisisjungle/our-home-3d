// Run the cathedral from file: to exercise the same bundled, offline
// texture loader as the host. All test output stays outside the project.
const fs = require('node:fs')
const path = require('node:path')
const {pathToFileURL} = require('node:url')
const {buildSync} = require('esbuild')
const {chromium} = require('playwright-core')

async function verify(){
  const dir='/tmp/ai-runs/home/europe/prague/nicholas'
  fs.mkdirSync(dir,{recursive:true})
  const html=path.join(dir,'index.html'),script=path.join(dir,'check.js')
  let browser
  try{
    buildSync({entryPoints:[path.resolve(__dirname,'inspection-nicholas.js')],outfile:script,
      bundle:true,target:'es2022',loader:{'.webp':'dataurl','.bin':'binary'}})
    fs.writeFileSync(html,'<meta charset="utf-8"><script src="check.js" defer></script>')
    browser=await chromium.launch({channel:'chrome',headless:true})
    const page=await browser.newPage({viewport:{width:1200,height:780}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',entry=>{if(entry.type()==='error'||entry.text().includes('CONTEXT_LOST'))errors.push(entry.text())})
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected request '+r.url())})
    await page.goto(pathToFileURL(html).href)
    await page.waitForFunction(()=>window.check||window.failure,null,{timeout:90000})
    const report=await page.evaluate(()=>window.failure||window.check)
    if(typeof report==='string')throw Error(report)
    console.log(report)
    if(!report.indirect)throw Error('Rebuild Malá Strana lighting using scripts/europe/prague/lighting-vitus.cjs --nicholas')
    const ids=process.argv.length>2?process.argv.slice(2):[...report.views.keys(),'n0','n3','n4','n5','n7','n8','n10']
    for(const id of ids){
      const text=String(id)
      const out=await page.evaluate(id=>window.draw(+id.replace(/^n/,''),+id.startsWith('n')),text)
      const file=Buffer.from(out.url.split(',')[1],'base64')
      if(file.length<14000)throw Error('Incomplete render of '+text)
      fs.writeFileSync(path.join(dir,'v'+text+'.jpg'),file)
      console.log(text,out.calls,'draw calls')
      if(errors.length)throw Error(errors.join('\n'))
    }
    if(process.argv.length===2||process.env.CHECK_HOLES){
      const survey=await page.evaluate(()=>window.survey())
      fs.writeFileSync(path.join(dir,'survey.json'),JSON.stringify(survey))
      console.log(survey.total,'rays,',survey.holes,'misses')
      if(survey.holes>0)throw Error('Unsealed room, see '+dir+'/survey.json')
    }
    if(!report.checks.every(Boolean))throw Error('Invalid camera spot')
    console.log('Passed',ids.length,'camera checks')
  }finally{
    await browser?.close()
    for(const f of [html,script])fs.rmSync(f,{force:true})
  }
}
verify().catch(e=>{console.error(e);process.exitCode=1})

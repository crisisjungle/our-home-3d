// The Prague offline build is tested via file:// in an isolated browser.
// No web server and no external images are required for the comparison.
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {buildSync}=require('esbuild')
const {chromium}=require('playwright-core')

async function main(){
  const root='/tmp/ai-runs/home/europe/prague/fri'
  const work=path.join(root,process.env.FRANCIS_QA==='base'?'base':'test')
  fs.mkdirSync(work,{recursive:true})
  const views=JSON.parse(fs.readFileSync(path.join(root,'views.json'),'utf8'))
  const js=path.join(work,'scene.js'),html=path.join(work,'inspection.html')
  let browser
  try{
    buildSync({entryPoints:[path.resolve(__dirname,'francis_inspection.js')],bundle:true,
      outfile:js,loader:{'.webp':'dataurl','.bin':'binary'},target:'es2022'})
    fs.writeFileSync(html,'<!doctype html><meta charset="utf-8"><script src="scene.js" defer></script>')
    browser=await chromium.launch({channel:'chrome',headless:true})
    const page=await browser.newPage({viewport:{width:1400,height:1420}})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('console',m=>{
      if(m.type()==='error'||/CONTEXT_LOST|INVALID_OPERATION|Shader Error/i.test(m.text()))errors.push(m.text())
    })
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    await page.goto(pathToFileURL(html).href,{timeout:95000})
    await page.waitForFunction(()=>window.stats||window.failure,null,{timeout:105000})
    const stats=await page.evaluate(()=>window.failure??window.stats)
    if(typeof stats==='string')throw Error(stats)
    console.log(JSON.stringify(stats))
    const poles=await page.evaluate(()=>window.bridgeLampHeads)
    fs.writeFileSync(path.join(root,'lampHeads.json'),JSON.stringify(poles)+'\n')
    const cameras=await page.evaluate(v=>window.register(v),views)
    const frames=process.argv.length>2?process.argv.slice(2):cameras
    for(const key of frames){
      const {url,at,near}=await page.evaluate(k=>window.capture(k),key)
      const data=Buffer.from(url.split(',')[1],'base64')
      if(data.length<9500)throw Error('Unexpected frame '+key)
      fs.writeFileSync(path.join(work,key+'.jpg'),data)
      console.log(key,at,near)
    }
    await page.evaluate(()=>window.release())
    if(errors.length)throw Error(errors.join('\n').slice(0,2600))
    console.log('Checked',frames.length,'views')
  }finally{
    await browser?.close()
    for(const p of [js,html])fs.rmSync(p,{force:true})
  }
}
main().catch(e=>{console.error(e.stack);process.exitCode=1})

// Run through a disposable file page, without a web server.
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {buildSync}=require('esbuild')
const {chromium}=require('playwright-core')

async function run(){
  const dir='/tmp/ai-runs/home/europe/prague/fri/hall'
  fs.mkdirSync(dir,{recursive:true})
  let browser
  const html=path.join(dir,'hall.html'),js=path.join(dir,'hall.js')
  try{
    buildSync({entryPoints:[path.resolve(__dirname,'francis_inside_scene.js')],bundle:true,
      outfile:js,loader:{'.webp':'dataurl','.bin':'binary'},target:'es2022'})
    fs.writeFileSync(html,'<!doctype html><meta charset="UTF-8"><script src="hall.js" defer></script>')
    browser=await chromium.launch({channel:'chrome',headless:true})
    const page=await browser.newPage({viewport:{width:1432,height:1432}})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('console',m=>{if(m.type()==='error'||/context lost|Shader Error|INVALID_OPERATION/i.test(m.text()))errors.push(m.text())})
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    await page.goto(pathToFileURL(html).href,{timeout:47000})
    await page.waitForFunction(()=>window.stats||window.failure,null,{timeout:39000})
    const stats=await page.evaluate(()=>window.failure??window.stats)
    if(typeof stats==='string')throw Error(stats)
    console.log(stats)
    if(!stats.indirect)throw Error('Stale indirect lighting, run francis_inside_light.cjs')
    const requested=process.argv.slice(2)
    for(const k of requested.length?requested:stats.views){
      const {url,hits}=await page.evaluate(key=>window.capture(key),k)
      const data=Buffer.from(url.split(',')[1],'base64')
      fs.writeFileSync(path.join(dir,k+'.jpg'),data)
      console.log(k,hits,data.length)
      if(hits!==25)throw Error('Open room at '+k)
      if(data.length<7800)throw Error('Small frame '+k)
      if(errors.length)throw Error(errors.join('\n').slice(0,2600))
    }
    await page.evaluate(()=>window.release())
    if(errors.length)throw Error(errors.join('\n').slice(0,2600))
  }finally{
    await browser?.close()
    for(const p of [html,js])fs.rmSync(p,{force:true})
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})

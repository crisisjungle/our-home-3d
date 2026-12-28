/* Save the actual in-game view through the balcony pane in each light.
 * npm run build before and after this step. No external artwork or source frames.
 */
const {chromium}=require('playwright-core')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const {writeFileSync}=require('node:fs')
async function capture(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage({viewport:{width:864,height:486}})
    const bugs=[]
    page.on('pageerror',e=>bugs.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))bugs.push(m.text())})
    await page.context().setOffline(true)
    const file=pathToFileURL(process.env.CAPTURE_FILE||resolve(__dirname,'../../我们的家.html')).href
    await page.goto(file+'#qa')
    await page.waitForFunction(()=>document.getElementById('boot').hidden)
    const cdp=await page.context().newCDPSession(page)
    await page.evaluate(()=>{
      home.atlas.choose('iceland','balcony')
      for(const el of document.querySelectorAll('body>*:not(#view)'))el.style.setProperty('display','none','important')
      home.api.scene.visible=false
      const ice=home.atlas.outside.landscape,tick=ice.tick
      ice.tick=(dt,t,f)=>{
        tick(dt,t,f)
        ice.scene.getObjectByName('教会山顶').material.uniforms.seconds.value=7
      }
    })
    await page.waitForTimeout(950)
    for(const [i,name] of ['cover','cover-dusk','cover-day','cover-autumn','cover-harvest','cover-summer','cover-spring'].entries()){
      await page.evaluate(id=>home.atlas.setSky(id),i)
      await page.waitForFunction(id=>{
        const land=home.atlas.outside.landscape
        if(id===6)return land.scene.getObjectByName('教会山顶').material.uniforms.spring.value===1&&land.july===0
        if(id===5)return land.july===1&&land.harvest===0
        return id===4?land.harvest===1:id===3?land.autumn===1:land.lightMix.toArray()[2-id]>.999
      },i)
      await page.waitForTimeout(160)
      if(bugs.length)throw Error(bugs.join('\n'))
      const {data}=await cdp.send('Page.captureScreenshot',{format:'webp',quality:91})
      const bytes=Buffer.from(data,'base64')
      if(bytes.length<10000)throw Error('invalid view')
      writeFileSync(resolve(__dirname,'../../web/iceland/'+name+'.webp'),bytes)
      console.log(name,bytes.length)
    }
  }finally{await browser.close()}
}
capture().catch(err=>{console.error(err);process.exitCode=1})


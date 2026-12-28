const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const out='/tmp/ai-runs/home/ocean/qa'
fs.mkdirSync(out,{recursive:true})
const file=name=>pathToFileURL(path.resolve(__dirname,'..',name)).href
async function verify(browser,mobile){
  const ctx=await browser.newContext(mobile?{isMobile:true,hasTouch:true,deviceScaleFactor:2,viewport:{width:390,height:844}}:{viewport:{width:1280,height:720}})
  try{
    await ctx.setOffline(true)
    const p=await ctx.newPage(),errors=[]
    p.setDefaultTimeout(15000)
    ctx.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    ctx.on('page',observe)
    function observe(tab){
      tab.on('pageerror',e=>errors.push(e.message))
      tab.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text().slice(0,800))})
    }
    observe(p)
    const button=s=>p.locator('#dive '+s)
    const click=s=>mobile?button(s).tap():button(s).click()
    const snap=name=>p.screenshot({path:out+'/'+(mobile?'touch':'desktop')+name+'.jpg',quality:93})
    await p.goto(file('我们的家.html')+'?route=classic#ocean')
    await button('#go').waitFor()
    await button('#loading').waitFor({state:'detached'})
    assert.ok(p.url().endsWith('#ocean'))
    const depth=async()=>Number(await button('#depth').textContent())
    await snap('1')
    for(const [i,d] of [15,69,98,141].entries()){
      await click('nav button:nth-child('+(i+1)+')')
      await p.waitForFunction(d=>Number(document.querySelector('#dive').shadowRoot.querySelector('#depth').textContent)===d,d)
      assert.equal(await depth(),d)
      assert.equal(await button('#station').textContent(),await button('nav button[aria-pressed=true]').textContent())
      assert.match(await button('#compass').textContent(),/^[0-3]\d\d°$/)
      assert.ok(await button('nav').evaluate(n=>n.getBoundingClientRect().right<=innerWidth))
      await snap(String(i+1))
    }
    await click('#lamp')
    assert.equal(await button('#lamp').getAttribute('aria-pressed'),'false')
    await click('#lamp');await click('nav button:first-child');await click('#sound')
    await button('#sound[aria-pressed=true]').waitFor()
    await click('#go')
    await p.waitForFunction(()=>document.querySelector('#dive').shadowRoot.querySelector('#depth').textContent!=='15.0')
    await click('#go')
    await click('nav button:first-child')
    if(mobile){
      const touch=await ctx.newCDPSession(p)
      const send=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]})
      const pad=await button('#pad').boundingBox()
      await send('touchStart',pad.x+43,pad.y+43);await send('touchMove',pad.x+43,pad.y+10)
      await p.waitForFunction(()=>Number(document.querySelector('#dive').shadowRoot.querySelector('#depth').textContent)<14.9)
      await send('touchEnd')
      const down=await button('#down').boundingBox()
      await send('touchStart',down.x+19,down.y+20)
      await p.waitForFunction(()=>Number(document.querySelector('#dive').shadowRoot.querySelector('#depth').textContent)>15.3)
      await send('touchEnd')
      await send('touchStart',180,300);await send('touchMove',90,370);await send('touchEnd')
      await p.setViewportSize({width:844,height:390})
      await p.waitForFunction(()=>{const c=document.querySelector('#dive').shadowRoot.querySelector('canvas');return c.width>c.height&&c.clientWidth===844})
      await click('nav button:nth-child(2)')
      await snap('landscape')
    }else{
      await p.keyboard.down('q')
      await p.waitForFunction(()=>Number(document.querySelector('#dive').shadowRoot.querySelector('#depth').textContent)>16)
      await p.keyboard.up('q')
      await p.keyboard.press('2');await p.keyboard.press('h')
      await button('nav').waitFor({state:'hidden'});await snap('clean')
      await p.mouse.click(640,320)
      await button('nav').waitFor()
      await click('#home')
      await p.waitForFunction(()=>!location.hash&&!document.querySelector('#dive')&&document.querySelector('#boot').hidden)
      await p.keyboard.press('g')
      const opened=ctx.waitForEvent('page')
      await p.locator('#modal a[href="#ocean"]').click()
      const other=await opened
      await other.locator('#dive #glass').waitFor()
      await other.close()
    }
    assert.deepEqual(errors,[])
    console.log(mobile?'Touch':'Desktop','offline launch, four stops, audio switch, light, pilot and manual controls passed')
  }finally{await ctx.close()}
}
;(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{await verify(b,true);await verify(b,false)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

// Exercise the actual public shortcut with all networking disabled. Never
// inject the QA API, teleport the camera, or override application timing.
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const fs=require('node:fs')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const root=process.env.ICELAND_BUILD_DIR||resolve(__dirname,'..')
const out=process.env.ICELAND_TEST_DIR
if(out)fs.mkdirSync(out,{recursive:true})
const file=pathToFileURL(resolve(root,'冰岛·落地漫步.html')).href

async function check(browser,mobile){
  const viewport=mobile?{width:390,height:844}:{width:1280,height:720}
  const ctx=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,offline:true})
  const p=await ctx.newPage(),errors=[],requests=[]
  const checkPage=()=>{assert.deepEqual(errors,[]);assert.deepEqual(requests,[])}
  const shot=async name=>{
    if(out)await p.screenshot({path:resolve(out,'land-'+(mobile?'touch-':'')+name+'.jpg'),quality:91})
  }
  const tap=id=>mobile?p.locator(id).tap():p.locator(id).click()
  const key=k=>p.keyboard.press(k),wait=ms=>p.waitForTimeout(ms)
  const body=state=>p.waitForSelector('body'+state)
  const caption=selector=>p.locator(selector).innerText()
  const free=async phase=>{
    const result=await p.evaluate(()=>{
      const modal=document.getElementById('modal').open
      const all=modal?'#modal button':'#iceland-tools button,#journey button,#stick'
      return [...document.querySelectorAll(all)].filter(el=>{
        if(!el.offsetWidth||!el.offsetHeight||el.closest('[hidden]'))return false
        const r=el.getBoundingClientRect()
        // A short touch screen may require scrolling the dialog.
        if(modal&&(r.top<0||r.bottom>innerHeight)&&!el.closest('.ice-chart'))return false
        return r.left<-.5||r.right>innerWidth+.5||!el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
      }).map(el=>el.id||el.textContent)
    })
    assert.deepEqual(result,[],'Blocked controls '+phase+': '+result)
  }
  // A locator click scrolls a hidden action into view. Inspect the
  // unscrolled dialog first, including the return variant with a fourth
  // map control. A 720p recording otherwise loses the entire action row.
  const checkMap=async phase=>{
    const fit=await p.locator('#modal').evaluate(el=>{
      const box=el.getBoundingClientRect()
      const ready=['#chart-go','#chart-done'].every(selector=>{
        const node=el.querySelector(selector),r=node.getBoundingClientRect()
        return r.height>=34&&r.top>=box.top&&r.bottom<=box.bottom&&
          node.contains(document.elementFromPoint(r.left+r.width/2,r.bottom-5))
      })
      return [el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,el.scrollTop,ready]
    })
    assert.deepEqual(fit,[0,0,0,true],'Clipped walking map at '+phase+': '+fit)
  }
  p.setDefaultTimeout(40000)
  p.on('pageerror',err=>errors.push(err.message.slice(0,360)))
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: CONTEXT_LOST|shader error/i.test(m.text()))errors.push(m.text().slice(0,360))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url().slice(0,156))})
  try{
    await p.goto(file)
    await p.waitForURL(/#iceland-walk$/)
    await p.waitForSelector('#boot[hidden]',{state:'attached'})
    assert(await p.evaluate(()=>typeof window.home==='undefined'&&!document.getElementById('modal').open))
    await body('.iceland.ashore.hiking')
    await p.waitForFunction(()=>parseFloat(document.getElementById('mileage').textContent)>=2)
    await wait(650)
    await shot('porch');await free('porch');checkPage()
    const [photo]=await Promise.all([p.waitForEvent('download'),mobile?tap('#ice-photo'):key('o')])
    assert.match(photo.suggestedFilename(),/^飞屋旅行-.*\.png$/)
    const png=fs.readFileSync(await photo.path())
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],
      await p.locator('#view').evaluate(c=>[c.width,c.height]))
    if(out)fs.writeFileSync(resolve(out,mobile?'touch-photo.png':'walk-photo.png'),png)
    await photo.delete()
    if(!mobile){
      await key('m');await p.waitForSelector('#hiking-chart')
      await key('m');await p.waitForSelector('#modal:not([open])',{state:'attached'})
    }
    await tap('#ice-map');await p.waitForSelector('#hiking-chart')
    await tap('[data-berth="7"]');await wait(230)
    // Revised inland verge: 2813.25 m from the outer stair to town plus
    // the remaining 4.8–5.7 m on the porch when this map is opened.
    assert.match(await caption('#chart-text'),/峡湾小镇.*沿绿线.*2\.82 km/)
    await checkMap('coast');await shot('coast');await free('coast')
    if(mobile){
      for(const [width,height] of [[320,568],[480,320],[568,320],[844,390]]){
        await p.setViewportSize({width,height})
        await wait(225);await shot('coast-'+width)
        assert.equal(await p.locator('#hiking-chart').evaluate(c=>c.parentElement.scrollWidth<=c.parentElement.clientWidth),true)
        await checkMap(width+'x'+height)
        await free('map '+width)
      }
      await p.setViewportSize(viewport)
    }else{
      for(const [width,height] of [[800,600],[1152,648],[1366,768],[1440,810]]){
        await p.setViewportSize({width,height})
        await wait(150);await checkMap(width+'x'+height);await free('map '+width)
      }
      await p.setViewportSize(viewport)
    }
    await tap('[data-berth="6"]')
    assert.match(await caption('#chart-text'),/河口观瀑.*沿绿线/)
    await tap('[data-berth="3"]');await wait(240)
    assert.match(await caption('#chart-text'),/红屋牧场.*沿绿线.*7\d\d m/)
    await shot('long-route');await free('route')
    await tap('[data-berth="4"]');await wait(180)
    assert.match(await caption('#chart-text'),/沿绿线.*山瀑同框.*按 C/)
    await shot('composition');await free('composition')
    await tap('[data-berth="8"]');await wait(180)
    assert.match(await caption('#chart-text'),/沿绿线.*上瀑石滩.*按 C/)
    await shot('gravel');await free('gravel')
    await tap('[data-berth="2"]');await wait(240)
    await shot('path')
    assert.match(await caption('#chart-text'),/下瀑步道.*沿绿线.*双瀑近景.*按 C/)
    await tap('#chart-go');await p.waitForSelector('#ice-target')
    await tap('#ice-run');assert.equal(await p.getAttribute('#ice-run','aria-pressed'),'true')
    await free('walking')
    if(mobile){
      await p.setViewportSize({width:320,height:568})
      await wait(270);await shot('small');await free('320 px')
      const panel=await p.locator('#stick').boundingBox()
      const cd=await ctx.newCDPSession(p)
      const send=(type,touchPoints=[])=>cd.send('Input.dispatchTouchEvent',{type,touchPoints})
      try{
        await send('touchStart',[{x:panel.x+panel.width/2,y:panel.y+panel.height*.13,id:1}])
        await p.waitForFunction(()=>parseFloat(document.getElementById('mileage').textContent)>13)
      }finally{await send('touchEnd')}
      await p.setViewportSize({width:844,height:390})
      await wait(270);await shot('landscape');await free('landscape')
      await p.setViewportSize(viewport)
    }else{
      await p.keyboard.down('w')
      try{await p.waitForFunction(()=>parseFloat(document.getElementById('mileage').textContent)>=21)}
      finally{await p.keyboard.up('w')}
      await key('f');await wait(1590)
      await shot('front')
      await key('z');await body('.scenic');await key('z');await body(':not(.scenic)')
    }
    await tap('#ice-target')
    assert(!await p.isVisible('#ice-target'))
    await tap('#ice-map')
    assert.equal(await caption('#chart-home'),'原路回家')
    await tap('#chart-trace')
    assert.match(await caption('#chart-text'),/本次已走.*足迹/)
    await free('footprints')
    await tap('#chart-home')
    assert.match(await caption('#chart-text'),/脚印.*楼梯口/)
    await wait(210);await checkMap('return');await shot('return');await free('return')
    await tap('#chart-go')
    assert.match(await caption('#target-dist'),/回家/)
    assert.equal(await caption('#ice-dist'),'看向家')
    assert(!await p.isVisible('#ice-arrow'))
    await tap('#ice-target')
    await p.waitForSelector('#ice-arrow')
    await tap('#ice-map')
    await tap('#chart-out');await tap('#chart-in');await tap('#chart-center')
    const surface=p.locator('#hiking-chart'),box=await surface.boundingBox()
    const position={x:box.width*.625,y:box.height*.32}
    if(mobile)await surface.tap({position});else await surface.click({position})
    assert.match(await caption('#chart-text'),/直线距离/)
    await tap('#chart-go');await wait(270);await shot('marker')
    await free('custom pin')
    await tap('#ice-board');await wait(430)
    assert(!await p.isVisible('#ice-target'))
    if(mobile)await tap('#ice-board')
    else{
      await p.keyboard.down('w')
      try{await body('.ashore.cabin:not(.hiking)')}finally{await p.keyboard.up('w')}
    }
    await body('.ashore.cabin:not(.hiking)');await free('hall');await shot('hall')
    assert(!await p.isVisible('#ice-photo'))
    if(!mobile){
      await key('e');await body('.hiking');await wait(790)
      await key('b');await body('.cabin:not(.hiking)')
      await key('k');await wait(420)
      await key('y');await wait(420)
      await key('v');await body('.ashore:not(.cabin)')
    }
    await tap('#ice-land');await body('.airborne:not(.mooring)')
    await free('takeoff');await shot('aloft')
    // The bay north of town is over 80 m from dry, level ground. Pan
    // and zoom to a 76 m span, then tap water. The selected landing
    // used to be entirely outside the chart at this magnification.
    await tap('#ice-map');await p.waitForSelector('#hiking-chart')
    await tap('[data-berth="3"]');await tap('#chart-out')
    const [mx,my,px]=await surface.evaluate(c=>{
      const r=c.getBoundingClientRect()
      return [r.x+r.width/2,r.y+r.height/2,c.clientWidth/1040]
    })
    await p.mouse.move(mx,my);await p.mouse.down()
    await p.mouse.move(mx-141*px,my+164*px,{steps:5});await p.mouse.up()
    for(let i=0;i<4;i++)await tap('#chart-in')
    if(mobile)await surface.tap();else await surface.click()
    await checkMap('manual landing')
    assert.match(await caption('#chart-text'),/橙色落点距所选处 (?:[89]\d|1[0-4]\d) m/)
    const marks=await surface.evaluate(c=>{
      const {width:w,height:h}=c,d=c.getContext('2d').getImageData(0,0,w,h).data
      let orange=0,white=0
      for(let y=Math.floor(h*.12);y<h*.88;y++)for(let x=Math.floor(w*.20);x<w*.80;x++){
        const j=(y*w+x)*4
        if(d[j]===219&&d[j+1]===112&&d[j+2]===45)orange++
        if(d[j]===255&&d[j+1]===253&&d[j+2]===244)white++
      }
      return {orange,white}
    })
    assert(marks.orange>250&&marks.white>120,JSON.stringify(marks))
    await wait(240);await shot('shore');await tap('[data-berth="1"]')
    assert.match(await caption('#chart-text'),/^落点 · 红屋牧场/)
    if(!mobile){
      await tap('#chart-go')
      await body('.mooring');await wait(390)
      await key('h');await body('.airborne:not(.mooring)')
      await key('m');await tap('[data-berth="2"]')
      assert.match(await caption('#chart-text'),/下瀑河口/)
      await tap('#chart-go');await body('.ashore')
      await key('e');await body('.hiking')
      await key('m');await tap('[data-berth="2"]')
      assert.match(await caption('#chart-text'),/下瀑步道.*沿绿线走约 1[34]\d m.*双瀑近景.*按 C/)
      await shot('hairpin');await tap('#chart-go')
      await key('t')
    }else{
      await tap('#chart-done');await tap('#homeport')
    }
    await body('.iceland:not(.airborne):not(.mooring):not(.hiking)')
    checkPage()
    console.log('public landing, walk, home and takeoff',mobile?'touch':'desktop','offline')
  }catch(e){
    await shot('failure')
    console.error('State',p.url(),await p.locator('body').getAttribute('class'),errors,requests)
    throw e
  }finally{await ctx.close()}
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
  try{
    await check(browser,true)
    await check(browser,false)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

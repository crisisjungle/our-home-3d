const {chromium}=require('playwright-core')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const root=process.env.ICELAND_BUILD_DIR||path.resolve(__dirname,'..')
const file=name=>pathToFileURL(path.resolve(root,name)).href
const out=process.env.ICELAND_TEST_DIR||'/tmp/ai-runs/home/iceland/qa'
fs.mkdirSync(out,{recursive:true})
// Check every file texture, including maps on the separate banks. A
// single total on the summit can miss a late map or a duplicate binding.
const requiredMaps=[
  'cover','crags','lichen','basalt','reliefShade','nightSky','daySky','duskSky',
  'harvestSky','marineSky','fissures','farm','slopePhoto','westPhoto','flankPhoto',
  'northPhoto','crownPhoto','eastPhoto','bankPhoto','turf','cliffAtlas','joints','exposure','sill','brink',
  'elbowPhoto','nosePhoto','covePhoto','peatPhoto','scarpPhoto','landingPhoto','gravelPhoto',
  'spillPhoto','sodPhoto','sodGroundPhoto','bankMeadowPhoto','pierPhoto','alcovePhoto','rimMap'
]
async function checkTextures(read){
  const ready=await read(()=>window.readyAtFirstFrame)
  assert.deepEqual(ready.late,[],'Image missing on first frame')
  for(const key of requiredMaps)assert.ok(ready.names.includes(key),'Missing texture '+key)
  assert.deepEqual(ready.volumes.cloudNoise,[48,48,48,4])
  assert.deepEqual(ready.volumes.cloudVolume,[...require('../web/iceland/cumulus.json').size,2])
  const {nx,ny}=require('../web/iceland/stratus.json')
  assert.deepEqual(ready.volumes.duskBank,[nx,ny,22,2])
}
// Walk through the actual apartment during coastal flight. Compare both cameras
// after each draw, including the three view axes and frames around the handover.
async function walkThroughHome(page){
  await page.evaluate(()=>{
    const result=window.walkAudit={rooms:[],poses:0,positionError:0,axisError:0,path:0,maxStep:0,switches:0}
    const place=document.getElementById('place')
    let last
    function sample(){
      const {api,atlas,voyage:{f}}=home
      const room=place.textContent.trim()
      if(result.rooms.at(-1)!==room)result.rooms.push(room)
      if(last){
        const shift=Math.hypot(f.x-last.x,f.z-last.z,f.alt-last.alt)
        result.path+=shift
        result.maxStep=Math.max(result.maxStep,shift)
        if(f.external!==last.external)result.switches++
      }
      last={x:f.x,z:f.z,alt:f.alt,external:f.external}
      if(!f.external){
        const a=api.camera.matrixWorld.elements
        const b=atlas.outside.landscape.eye.matrixWorld.elements
        const c=Math.cos(f.yaw),s=Math.sin(f.yaw),dx=a[12]-2.7,dz=a[14]+.5
        const error=Math.hypot(f.x-18+c*dx+s*dz-b[12],25+f.alt+a[13]-b[13],f.z-44-s*dx+c*dz-b[14])
        result.positionError=Math.max(result.positionError,error)
        for(const i of [0,4,8]){
          const diff=Math.hypot(c*a[i]+s*a[i+2]-b[i],a[i+1]-b[i+1],c*a[i+2]-s*a[i]-b[i+2])
          result.axisError=Math.max(result.axisError,diff)
        }
        result.poses++
      }
      window.walkFrame=requestAnimationFrame(sample)
    }
    window.walkFrame=requestAnimationFrame(sample)
  })
  // 沿床边穿过已经打开的卧室门，从圆茶几和墙之间走向飘窗。
  for(const [key,axis,until] of [['s','z',3.04],['d','x',2.93],['s','z',.51],['d','x',2.58],
                                ['s','z',-.555],['a','x',4.15],['s','z',-.68]]){
    await page.keyboard.down(key)
    try{
      await page.waitForFunction(([k,a,v])=>k==='a'?home.root[a]>=v:home.root[a]<=v,[key,axis,until])
    }finally{await page.keyboard.up(key)}
  }
  // 锁定转头使用默认 55% 灵敏度，在屋内转约 90 度。
  await page.mouse.click(1175,352)
  await page.waitForFunction(()=>document.body.classList.contains('locked'))
  await page.mouse.move(80,313,{steps:32})
  await page.mouse.click(80,313,{button:'right'})
  await page.waitForFunction(()=>home.api.forward.x>.95&&!document.body.classList.contains('locked'))
  for(const switches of [1,2]){
    await page.keyboard.press('v')
    await page.waitForFunction(n=>window.walkAudit.switches===n,switches)
  }
  const audit=await page.evaluate(()=>{
    cancelAnimationFrame(window.walkFrame)
    return window.walkAudit
  })
  console.log('Walking camera and flight continuity',audit)
  assert.deepEqual(audit.rooms,['休闲阳台','卧室','客厅'])
  assert.ok(audit.path>15&&audit.poses>65&&audit.maxStep<5)
  assert.ok(audit.positionError<1e-5&&audit.axisError<1e-5)
}
async function check(browser,opts={}){
 const context=await browser.newContext({viewport:{width:1280,height:720},...opts})
 try{
   const p=await context.newPage()
   const errors=[],requests=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',req=>{if(/^https?:/i.test(req.url()))requests.push(req.url())})
   p.on('console',msg=>{if(msg.type()==='error'||msg.text().includes('GL_INVALID'))errors.push(msg.text().slice(0,1200))})
   await context.setOffline(true)
   p.setDefaultTimeout(13500)
   const wait=fn=>p.waitForFunction(fn)
   const read=(fn,...args)=>p.evaluate(fn,...args),press=key=>p.keyboard.press(key)
   const click=selector=>opts.hasTouch?p.tap(selector):p.click(selector)
   const screenshot=name=>p.screenshot({path:path.join(out,name+'.jpg'),quality:91,type:'jpeg'})
   // 完整住宅与冰岛地形一起解压、编译着色器，冷启动与落地漫步入口使用相同上限。
   const waitScene=fn=>p.waitForFunction(fn,null,{timeout:40000})
   const loaded=async()=>{
     const start=Date.now()
     try{
       await waitScene(()=>document.getElementById('boot').hidden)
       console.log('Offline startup (ms)',Date.now()-start)
     }catch(e){
       console.error(await p.locator('#boot').textContent(),errors)
       throw e
     }
   }
   const step=()=>read(async()=>{await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame)})
   const memory=()=>read(()=>({...home.api.studio.renderer.info.memory}))
   const f=()=>read(()=>({...home.voyage.f}))
   const mode=()=>read(()=>document.body.dataset.iceSeat)
   const fits=async selectors=>{
     const bad=await read(ids=>ids.filter(id=>{
       const el=document.querySelector(id)
       if(!el)return true
       const r=el.getBoundingClientRect()
       const front=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
       return !r.width||r.x<0||r.right>innerWidth+.2||r.y<0||r.bottom>innerHeight+.2||!el.contains(front)
     }),selectors)
     assert.deepEqual(bad,[])
   }
   if(opts.hasTouch){
     await p.goto(file('冰岛·从家出发.html'))
     await p.waitForURL(/#iceland$/)
     await loaded()
     assert.equal(await mode(),'balcony')
     await fits(['#worlds','#change-sky','#window-seat','#voyage','#hide-hud'])
     await fits(['#ice-audio'])
     await click('#ice-audio');assert.equal(await p.getAttribute('#ice-audio','aria-pressed'),'true')
     await click('#window-seat');assert.equal(await mode(),'bay')
     await click('#window-seat');assert.equal(await mode(),'lamp')
     await click('#change-sky');assert.match(await p.innerText('#change-sky'),/落日/)
     await click('#hide-hud')
     await wait(()=>document.body.classList.contains('scenic'))
     await click('#hide-hud')
     await click('#voyage')
     assert.match(await p.innerText('#start-hint'),/双指缩放/)
     await click('[data-sky="6"]')
     await wait(()=>document.querySelector('.iceland-cover')?.alt.includes('春雾'))
     await click('[data-sky="5"]')
     await wait(()=>{
       const cover=document.querySelector('.flight-art img')
       return cover?.complete&&cover.naturalWidth===864&&cover.alt.includes('晴昼')
     })
     const phoneSkies=await read(()=>Array.from(document.querySelectorAll('[data-sky]'),b=>b.offsetTop))
     assert.equal(phoneSkies.length,7)
     assert.equal(new Set(phoneSkies).size,2)
     assert.equal(await p.getAttribute('[data-sky="5"]','aria-pressed'),'true')
     await screenshot('phone-choices')
     await click('#launch-summit')
     await wait(()=>document.querySelector('#tour')?.textContent==='接管')
     await fits(['#change-sky','#tour','#homeport','#flight-view','#park','[data-key="KeyW"]','[data-key="Space"]'])
     await fits(['#ice-map','#ice-land','#rise','#descend'])
     assert.equal(await p.locator('#journey :is(#more,#less,#roof-view,#submerge)').count(),0)
     assert.ok(await p.isVisible('#compass'))
     await screenshot('phone-flight')
     await click('#flight-view')
     await fits(['#next-window','#park','#flight-view','#homeport'])
     await click('#next-window');assert.equal(await mode(),'bay')
     await p.setViewportSize({width:320,height:568})
     await step()
     await fits(['#next-window','#change-sky','#park','#flight-view','#homeport','[data-key="KeyA"]'])
     await read(()=>{
       const box=s=>document.querySelector(s).getBoundingClientRect()
       if(box('#stick').right>=box('.ice-hands').left)throw Error('Steering overlaps the thumbstick')
     })
     await p.setViewportSize({width:844,height:390})
     await step()
     await screenshot('phone-landscape')
     await fits(['#next-window','#change-sky','#tour','#homeport','#flight-view','#park'])
     await click('#homeport')
     await wait(()=>!document.body.classList.contains('airborne'))
     await click('#ice-audio');assert.equal(await p.getAttribute('#ice-audio','aria-pressed'),'false')
     assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
     console.log('Mobile controls, both orientations, offline OK')
     return
   }
   await p.goto(file('我们的家.html')+'#qa')
   await loaded()
   assert.equal(await read(()=>home.atlas.id),'real')
   const settings=await read(()=>({...home.atlas.settings}))
   const listing=await read(()=>home.api.objects.length)
   const before=await memory()
   await press('g')
   const late=await read(async()=>{
     const b=document.querySelector('[data-view=iceland]')
     const pending=home.atlas.visitIceland(b)
     const loading=b.disabled&&b.getAttribute('aria-busy')==='true'&&b.textContent.includes('正在准备')
     document.querySelector('#modal').close()
     return [loading,await pending,home.atlas.id,!b.disabled&&!b.hasAttribute('aria-busy')]
   })
   assert.deepEqual(late,[true,false,'real',true])
   // Leave while image uploads and geometry are already under way. The
   // current view and its GPU objects must survive an abandoned visit.
   for(const when of ['瀑布','窗外光影','峡湾倒影']){
     await press('g')
     const partial=await read(async when=>{
       const b=document.querySelector('[data-view=iceland]')
       const seen=[]
       const result=await home.atlas.visitIceland(b,label=>{
         seen.push(label)
         if(label.includes(when))document.getElementById('modal').close()
       })
       return [result,home.atlas.id,b.disabled,b.hasAttribute('aria-busy'),new Set(seen).size,seen.at(-1)]
     },when)
     assert.deepEqual(partial.slice(0,4),[false,'real',false,false])
     assert(partial[4]>=3&&partial[5].includes(when))
     await step()
     assert.deepEqual(await memory(),before)
   }
   await read(()=>{
     const studio=home.api.studio,draw=studio.draw
     window.readyAtFirstFrame=null
     studio.draw=function(...args){
       if(home.atlas.id==='iceland'&&window.readyAtFirstFrame===null){
         const names=new Set(),late=new Set(),checked=new Set(),volumes={}
         home.atlas.outside.landscape.scene.traverse(node=>{
           const map=node.material?.uniforms
           if(!map||checked.has(map))return
           checked.add(map)
           for(const [name,{value:t}] of Object.entries(map)){
             // 3D fields are ready when the typed voxel buffer is populated.
             // They have no HTML image and no asynchronous decode event.
             if(t?.isData3DTexture){
               if(!volumes[name]){
                 const {width,height,depth,data}=t.image
                 const cells=width*height*depth
                 if(!(cells>0&&data instanceof Uint8Array&&data.some(v=>v!==0)))late.add(name)
                 else volumes[name]=[width,height,depth,data.length/cells]
               }
               continue
             }
             if(!t?.isTexture||t.isDataTexture||t.isRenderTargetTexture)continue
             if(t.isCanvasTexture||t.isDepthTexture){
               if(!(t.image?.width>0&&t.image.height>0))late.add(name)
             }else if(t.image?.complete&&t.image.naturalWidth>0&&t.image.naturalHeight>0)names.add(name)
             else late.add(name)
           }
         })
         window.readyAtFirstFrame={names:[...names],late:[...late],volumes}
       }
       return draw.apply(studio,args)
     }
   })
   // 新场景卧室门默认关闭。起飞前用门板本身的动作开门，保留实际碰撞。
   await p.evaluate(()=>{
     const door=home.api.objects.find(o=>o.name==='卧室房门')
     home.select(door)
     home.run(home.actions.find(a=>a.label==='打开卧室房门'))
     home.select(null)
     if(door.position.distanceTo(door.initial)<.4)throw Error('卧室门未打开')
   })
   await press('t')
   await click('#to-iceland')
   await waitScene(()=>home.atlas.id==='iceland'&&!!document.querySelector('#start-inside'))
   await step();await checkTextures(read)
   const covers=new Set()
   assert.equal(await read(()=>getComputedStyle(document.querySelector('[data-sky]')).transitionProperty),'transform')
   for(const sky of [6,5,4,3,2,1,0]){
     await click('[data-sky="'+sky+'"]')
     await wait(()=>document.querySelector('.flight-art .iceland-cover')?.complete)
     const preview=await read(()=>{const img=document.querySelector('.flight-art .iceland-cover');return [img.naturalWidth,img.src.length,img.alt]})
     assert.equal(preview[0],864)
     assert.ok(preview[2].includes(['极光','落日','白昼','秋暮','秋晴','晴昼','春雾'][sky]))
     covers.add(preview[1])
   }
   assert.equal(covers.size,7)
   await click('#start-inside');await click('#launch-tour')
   await wait(()=>home.voyage.f.active&&!home.voyage.f.external&&home.voyage.f.speed>1)
   assert.equal(await mode(),'balcony')
   await walkThroughHome(p)
   await press('k')
   await press('v');await press('v')
   assert.equal(await mode(),'bay')
   await press('n');assert.equal(await p.getAttribute('#ice-audio','aria-pressed'),'true')
   await press('t')
   await click('#sound');await step()
   assert.equal(await p.getAttribute('#ice-audio','aria-pressed'),'false')
   await click('#sound')
   await read(()=>home.atlas.choose('real'));await step()
   await press('g')
   await screenshot('destinations')
   await read(()=>{window.readyAtFirstFrame=null})
   await click('[data-view=iceland]')
   await waitScene(()=>home.atlas.id==='iceland'&&home.api.forward.z>.9)
   await step();await checkTextures(read)
   await p.waitForTimeout(750)
   assert.equal(await mode(),'balcony')
   await screenshot('balcony')
   const night=await memory()
   await press('k');assert.equal(await mode(),'bay')
   await press('k');assert.equal(await mode(),'lamp')
   await press('z');await screenshot('lamp')
   assert.ok(!(await p.isVisible('#bar')))
   await press('z');await press('k')
   await press('y')
   await wait(()=>home.atlas.outside.landscape.lightMix.y>.94)
   await click('#change-sky')
   await wait(()=>home.atlas.outside.landscape.lightMix.x>.94)
   await press('y')
   await wait(()=>home.atlas.outside.landscape.autumn===1)
   assert.match(await p.innerText('#change-sky'),/秋暮/)
   await screenshot('autumn')
   await press('y')
   await wait(()=>home.atlas.outside.landscape.harvest===1&&home.atlas.outside.landscape.autumn===0)
   assert.match(await p.innerText('#change-sky'),/秋晴/)
   await screenshot('harvest')
   await press('y')
   await wait(()=>home.atlas.outside.landscape.harvest===0&&home.atlas.outside.landscape.july===1)
   assert.match(await p.innerText('#change-sky'),/晴昼/)
   await screenshot('summer')
   await press('y')
   await wait(()=>home.atlas.outside.landscape.july===0&&home.atlas.outside.landscape.spring===1)
   assert.match(await p.innerText('#change-sky'),/春雾/)
   await screenshot('spring')
   await press('y')
   await wait(()=>home.atlas.outside.landscape.spring===0&&home.atlas.outside.landscape.lightMix.z>.99)
   await press('g')
   assert.ok((await p.getAttribute('#at-data','href')).startsWith('data:application/json'))
   await click('[data-sky="0"]')
   await click('#at-balcony')
   await wait(()=>home.atlas.outside.landscape.lightMix.z>.94)
   await press('t')
   await click('#launch')
   await wait(()=>home.voyage.f.active&&home.voyage.f.alt>2)
   await fits(['#tour','#park','#flight-view','#other-sky','#homeport','#change-sky'])
   await p.keyboard.down('Shift');await p.keyboard.down('w')
   await wait(()=>home.voyage.f.z>315)
   await p.keyboard.up('w');await p.keyboard.up('Shift')
   await p.keyboard.down('a');await wait(()=>home.voyage.f.yaw>.20);await p.keyboard.up('a')
   await p.keyboard.down('e');await wait(()=>home.voyage.f.alt>48);await p.keyboard.up('e')
   await p.keyboard.down('q');await wait(()=>home.voyage.f.alt<40);await p.keyboard.up('q')
   const zoom=(await f()).zoom
   await p.mouse.move(548,382);await p.mouse.wheel(0,-160)
   await wait(()=>home.voyage.f.zoom<1)
   assert.ok((await f()).zoom<zoom)
   await press('p')
   // The pilot handles the key synchronously. The hull, flag and canopy
   // observe the freeze together on the next animation frame.
   await wait(()=>home.voyage.paused&&home.voyage.f.motion.frozen)
   const parked=await f()
   await p.waitForTimeout(350);assert.deepEqual(await f(),parked)
   await press('v');await wait(()=>!home.voyage.f.external)
   // Compare the world camera with the actual walking camera rotated about the hull centre.
   const error=()=>read(()=>{
     const {api,voyage,atlas}=home,eye=atlas.outside.landscape.eye,f=voyage.f,y=f.yaw
     const {x,z}=api.camera.position
     const e=-18+f.x+Math.cos(y)*(x-2.7)+Math.sin(y)*(z+.5)
     const n=-44+f.z-Math.sin(y)*(x-2.7)+Math.cos(y)*(z+.5)
     const h=25+f.alt+api.camera.position.y
     return Math.hypot(eye.position.x-e,eye.position.y-h,eye.position.z-n)
   })
   await step()
   assert.ok(await error()<1e-5)
   const current=await read(()=>{
     const start=home.api.camera.position.z
     window.firstStep=0
     function watch(){
       const delta=start-home.api.camera.position.z
       if(delta>.00001)window.firstStep=delta
       else requestAnimationFrame(watch)
     }
     requestAnimationFrame(watch)
     return home.root.z
   })
   await p.keyboard.down('s')
   await p.waitForFunction(z=>home.root.z<z-.78,current)
   await p.keyboard.up('s')
   const firstStep=await read(()=>window.firstStep)
   assert.ok(firstStep>0&&firstStep<.034,'First step from glass in metres '+firstStep)
   assert.ok(await read(()=>Math.abs(home.root.z-home.api.camera.position.z)<.001))
   assert.ok(await error()<1e-5)
   await press('k');await step()
   assert.equal(await mode(),'bay')
   assert.ok(await error()<1e-5)
   await press('p')
   await p.keyboard.down('ArrowRight')
   await p.waitForFunction(start=>home.voyage.f.yaw<start-.23,parked.yaw)
   await p.keyboard.up('ArrowRight')
   assert.ok(await error()<1e-5)
   await press('v')
   await click('#tour');await wait(()=>document.querySelector('#tour').textContent==='接管')
   await wait(()=>home.voyage.f.motion.sightseeing&&home.voyage.f.motion.rush===0)
   await press('z')
   await wait(()=>document.body.classList.contains('scenic'))
   await press('z')
   await wait(()=>!document.body.classList.contains('scenic'))
   assert.equal(await p.textContent('#tour'),'接管','Z must keep the route active')
   await p.keyboard.down('w');await wait(()=>document.querySelector('#tour').textContent==='环游');await p.keyboard.up('w')
   await wait(()=>!home.voyage.f.motion.sightseeing)
   await press('g');await click('[data-view=coast]')
   await wait(()=>home.atlas.id==='coast'&&!!document.querySelector('#gas'))
   assert.ok((await f()).active)
   await press('g');await click('[data-view=iceland]')
   await waitScene(()=>home.atlas.id==='iceland'&&!!document.querySelector('#boost'))
   await press('t');await step();assert.equal((await f()).active,false)
   await click('#voyage');await click('#launch-summit')
   await wait(()=>home.voyage.f.x<-.25)
   await click('#park')
   await wait(()=>home.voyage.paused&&home.voyage.f.motion.frozen)
   const inTour=await f();await p.waitForTimeout(180);assert.deepEqual(await f(),inTour)
   await click('#homeport');await step()
   assert.equal((await f()).alt,0)
   const stats=[]
   for(let j=0;j<3;j++){
     await read(()=>home.atlas.choose('real'));await step()
     stats.push(await memory())
     await read(()=>home.atlas.choose('iceland'));await step()
   }
   await read(()=>home.atlas.choose('real'));await step()
   const after=await memory()
   // The airship prepares the canopy and depth atlas once per attachment.
   // Compare the same unmounted scene after the first flight and subsequent visits.
   console.log('Scene memory', {before,night,stats,after})
   assert.ok(after.textures<night.textures&&after.geometries<night.geometries)
   assert.ok(stats.every(s=>s.textures===after.textures&&s.geometries===after.geometries))
   assert.deepEqual(await read(()=>({...home.atlas.settings})),settings)
   assert.equal(await read(()=>home.api.objects.length),listing)
   assert.ok(await read(()=>home.api.scene.background!==null&&!home.atlas.outside.landscape))
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
   console.log('Offline, three seats, light, controls, steering, camera agreement, scene changes OK', {before,night,after})
 }finally{await context.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 try{
  await check(browser,{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2})
  await check(browser)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})


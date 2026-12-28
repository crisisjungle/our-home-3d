// The public, offline application. Exercise the real inputs and renderer,
// with accelerated frames only for long flights and wave dissipation.
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const {buildSync}=require('esbuild')
const url=pathToFileURL(path.resolve(__dirname,'..','我们的家.html')).href+'#qa'
const faults=[],unwanted=[]
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
  try{
    const enter=async(mobile=false)=>{
      const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1320,height:760},
        hasTouch:mobile,deviceScaleFactor:1,reducedMotion:mobile?'reduce':'no-preference'})
      page.setDefaultTimeout(30000)
      page.on('console',m=>{if(m.type()==='error'||/WebGL.*(INVALID|ERROR)/i.test(m.text()))faults.push(m.text().slice(0,540))})
      page.on('pageerror',e=>faults.push(e.message))
      page.on('request',r=>{if(/^https?:/.test(r.url()))unwanted.push(r.url().split('?')[0])})
      await page.goto(url)
      await page.waitForFunction(()=>document.getElementById('boot')?.hidden&&window.home)
      await page.evaluate(()=>home.voyage.depart('cliffs',true))
      await page.waitForFunction(()=>home.voyage.f.cockpit&&home.voyage.f.motion.time>.1)
      return page
    }
    const photo=async(page,name)=>{
      if(!process.env.FLIGHT_CAPTURES)return
      fs.mkdirSync(process.env.FLIGHT_CAPTURES,{recursive:true})
      await page.screenshot({path:path.join(process.env.FLIGHT_CAPTURES,'deck-'+name+'.jpg'),quality:94})
    }
    const p=await enter()
    const {perBundle}=await import('../web/airship/lift.js')
    assert.equal(await p.textContent('#gas'),'18 束 · '+18*perBundle+' 只')
    const switchTo=async(id)=>{
      await p.keyboard.press('g')
      await p.locator('[data-view='+id+']').click()
      await p.waitForFunction(id=>home.atlas.id===id&&!document.getElementById('modal').open&&home.voyage.f.motion?.time>.045&&
        (id==='iceland'?document.querySelector('.ice-log'):document.querySelector('#route-name')?.textContent===home.atlas.label()),id)
      assert.ok(await p.evaluate(()=>home.voyage.f.cockpit&&home.api.camera.layers.mask===16))
    }
    const down=key=>p.keyboard.down(key),up=key=>p.keyboard.up(key)
    const instruments=async(page)=>{
      const report=await page.evaluate(()=>{
        const {voyage:v,atlas}=home,{f}=v
        const value=id=>document.getElementById(id).textContent
        const missing=[...document.querySelectorAll('#journey button')].filter(el=>
          !el.title||!el.getAttribute('aria-label')||!el.querySelector('svg')).map(el=>el.id||el.dataset.key)
        const bearing=(atlas.bearing-Math.round(f.yaw*180/Math.PI)%360+360)%360
        const level=f.alt+atlas.base+(atlas.id==='cliffs'?245:405)
        const track=document.getElementById('direction-tape')
        return {missing,speed:value('airspeed'),expect:(v.paused?0:Math.abs(f.speed)).toFixed(1),
          level:Math.round(level),altitude:Number(value('height')),bearing,compass:Number(value('compass').replace('°','')),
          aligned:Math.abs(new DOMMatrix(getComputedStyle(track).transform).m41+bearing/150*track.getBoundingClientRect().width)<.2}
      })
      assert.deepEqual(report.missing,[])
      assert.equal(report.speed,report.expect)
      assert.equal(report.altitude,report.level)
      assert.equal(report.compass,report.bearing)
      assert.ok(report.aligned,'Compass marks do not match heading')
    }
    const begin=await p.evaluate(()=>[home.voyage.f.yaw,home.root.x,home.root.z,home.api.camera.fov])
    assert.ok(begin[0]<-.2)
    assert.equal(await p.textContent('#cockpit-view'),'屋外')
    await instruments(p)
    await photo(p,'takeoff')
    // The yoke is a mesh. A click on the windscreen must leave throttle alone.
    await p.mouse.move(1030,665)
    await p.mouse.down()
    await p.mouse.move(955,592,{steps:4})
    await p.waitForFunction(()=>home.voyage.f.speed>5&&home.voyage.f.turn>.3)
    assert.ok(await p.evaluate(()=>home.voyage.stick.turn>.5&&home.voyage.stick.gas>.5))
    await photo(p,'yoke')
    await p.mouse.up()
    assert.deepEqual(await p.evaluate(()=>[home.voyage.stick.turn,home.voyage.stick.gas]),[0,0])
    await p.mouse.move(636,332)
    await p.mouse.down()
    await p.mouse.move(327,260,{steps:4})
    await p.mouse.up()
    await p.waitForFunction(()=>Math.abs(home.api.camera.getWorldDirection(home.api.camera.position.clone()).x)>.62)
    await p.mouse.wheel(0,-680)
    await p.waitForFunction(()=>home.api.camera.fov<54)
    await p.keyboard.press('k')
    await p.waitForFunction(()=>home.api.camera.fov>60&&Math.abs(home.api.camera.getWorldDirection(home.api.camera.position.clone()).x)<.09)
    assert.deepEqual(await p.evaluate(()=>[home.root.x,home.root.z]),begin.slice(1,3))
    await down('w')
    await p.waitForFunction(()=>home.voyage.f.speed>14)
    await p.keyboard.press('f')
    assert.ok(await p.evaluate(()=>!home.voyage.f.cockpit&&home.voyage.f.external))
    await p.waitForFunction(()=>home.voyage.f.speed>24)
    await down('Shift')
    await p.waitForFunction(()=>home.voyage.f.motion.rush>.56&&home.api.camera.fov>46&&
      home.atlas.outside.rig.group.getObjectByName('舷侧气流')?.visible)
    assert.ok(await p.evaluate(()=>!home.atlas.outside.rig.group.getObjectByName('双檐尾流')))
    const motionBlur=await p.evaluate(()=>{
      // Compare the very same frame before and after the optical pass.
      // Changing clouds and moving objects cannot trigger a false positive.
      const {studio}=home.api,canvas=studio.renderer.domElement
      const w=320,h=180,ctx=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true})
      const capture=()=>{
        ctx.drawImage(canvas,0,0,w,h)
        return ctx.getImageData(0,0,w,h).data
      }
      studio.draw()
      const before=capture()
      home.voyage.afterDraw()
      const after=capture()
      let center=0,edges=0
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const j=(y*w+x)*4
        const delta=Math.abs(before[j]-after[j])+Math.abs(before[j+1]-after[j+1])+Math.abs(before[j+2]-after[j+2])
        if(Math.abs(x-w/2)<21&&Math.abs(y-h/2)<20)center+=delta
        if(x<60||x>=w-60)edges+=delta
      }
      return {center,edges}
    })
    assert.ok(motionBlur.center===0&&motionBlur.edges>1000,JSON.stringify(motionBlur))
    await instruments(p)
    await photo(p,'boost')
    await up('Shift')
    await up('w')
    await p.keyboard.press('f')
    await p.keyboard.press('q')
    await p.waitForFunction(n=>home.atlas.outside.rig.physics.drifting.length===n,2*perBundle)
    assert.equal(await p.getAttribute('#roof-view','aria-pressed'),'true')
    await photo(p,'cut')
    await p.waitForFunction(()=>document.querySelector('#roof-view').getAttribute('aria-pressed')==='false')
    await p.keyboard.press('b')
    await p.keyboard.press('b')
    await p.keyboard.press('q')
    assert.equal(await p.getAttribute('#roof-view','aria-pressed'),'false')
    await p.keyboard.press('v')
    await p.waitForFunction(()=>!home.voyage.f.external&&home.api.camera.layers.mask===1)
    assert.ok(!await p.evaluate(()=>home.voyage.f.cockpit))
    await p.keyboard.press('f')
    await p.waitForFunction(()=>home.voyage.f.cockpit)
    console.log('双柄舵、拖动窗景、缩放回正、航速保持、屋顶镜与进出室内通过')

    await switchTo('sea')
    // Prepare the standard 18-bundle cruise and traverse the low cloud.
    const cloud=await p.evaluate(()=>{
      const {voyage:v}=home
      while(v.f.balloons<18)v.command('KeyE')
      v.command('KeyR')
      let density=0,gust=0
      for(let i=1;i<=228;i++){
        v.update(1/30,i/30)
        density=Math.max(density,v.f.motion.cloud)
        gust=Math.max(gust,v.f.motion.gust)
      }
      return {density,gust,guide:v.route.active,spray:v.f.motion.spray}
    })
    assert.ok(cloud.guide&&cloud.density>.42&&cloud.gust>.49&&cloud.spray>.01,JSON.stringify(cloud))
    await photo(p,'cloud')
    await p.keyboard.press('r')
    await p.click('#skim')
    assert.equal(await p.textContent('#skim'),'拉升')
    await p.keyboard.press('p')
    const still=await p.evaluate(()=>{
      const v=home.voyage
      // Commit the cut queued by the click even if pause arrives in the
      // same animation frame. The resulting free particles must not age.
      v.update(0,0)
      const read=()=>[v.f.x,v.f.alt,v.f.balloons,v.f.motion.time,v.f.motion.heave,home.atlas.outside.rig.physics.drifting[0]?.age]
      const a=read()
      for(let i=0;i<50;i++)v.update(1/30,i/30)
      return [a,read()]
    })
    assert.deepEqual(still[0],still[1])
    await instruments(p)
    assert.equal(await p.textContent('#airspeed'),'0.0')
    assert.equal(await p.getAttribute('#park','aria-pressed'),'true')
    await p.keyboard.press('p')
    const hit=await p.evaluate(()=>{
      const {voyage:v,atlas:a,api}=home
      for(let i=0;i<660;i++){
        v.update(1/30,i/30)
        const m=v.f.motion
        if(!m.splash)continue
        api.studio.draw();v.afterDraw()
        return [v.f.balloons,m.waterGap,m.splash,m.spray,a.outside.wake?.count]
      }
    })
    assert.ok(hit&&hit[0]===6&&hit[1]<1.8&&hit[2]>.62&&hit[3]>.62&&hit[4]>300,JSON.stringify(hit))
    await down('w');await down('Shift')
    await p.waitForFunction(()=>home.voyage.f.speed>30&&home.voyage.f.motion.wet>.04)
    await photo(p,'spray')
    await p.keyboard.press('f')
    await p.waitForFunction(()=>home.atlas.outside.wake.count>40)
    await photo(p,'wake')
    await up('Shift');await up('w')
    await p.keyboard.press('h')
    const lift=await p.evaluate(()=>{
      const {voyage:v,atlas:a}=home
      for(let i=0;i<258;i++)v.update(1/30,i/30)
      return [v.f.balloons,v.f.motion.waterGap,v.f.motion.spray,a.outside.wake===null,v.f.motion.wet]
    })
    // The keel is dry on the return climb, but the cloud layer can still
    // deposit condensation on the windshield (up to .23).
    assert.ok(lift[0]===18&&lift[1]>100&&lift[2]<.24&&lift[3]&&lift[4]<.001,JSON.stringify(lift))
    await p.keyboard.press('h')
    await p.keyboard.press('e')
    assert.equal(await p.evaluate(()=>{
      for(let i=0;i<100;i++)home.voyage.update(.03,i*.03)
      return home.voyage.f.balloons
    }),18)
    console.log('云雾阻力与湿度、掠水、暂停、浪花、自动和手动复飞通过',cloud)
    await p.keyboard.press('f')
    for(const id of ['real','city','coast','alpine','iceland','cliffs']){
      await switchTo(id)
      assert.ok(await p.evaluate(()=>Number.isFinite(home.api.camera.position.y+home.api.camera.fov)))
      if(['coast','alpine'].includes(id)){
        await p.keyboard.press('h')
        const trip=await p.evaluate(()=>{
          const {voyage:v,atlas,api}=home
          for(let i=0;i<395;i++)v.update(1/30,i/30)
          api.studio.draw();v.afterDraw()
          const wet=[v.f.motion.wet,atlas.outside.wake?.count,v.f.balloons,v.f.alt]
          v.command('KeyH')
          for(let i=0;i<300;i++)v.update(1/30,i/30)
          return {wet,clear:!atlas.outside.wake,restored:v.f.balloons}
        })
        assert.ok(trip.wet[0]>.05&&trip.wet[1]>=0&&trip.wet[2]===6&&trip.clear&&trip.restored===18,id+' '+JSON.stringify(trip))
      }
      if(id==='iceland'){
        const ice=await p.evaluate(()=>{
          const {voyage:v,atlas,api}=home
          const press=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
          press('KeyD',true)
          let i=0
          for(;i<115;i++)v.update(1/60,i/60)
          press('KeyD',false)
          const keys=['KeyQ','KeyW','ShiftLeft']
          for(const k of keys)press(k,true)
          for(;i<655;i++){v.update(1/60,i/60);if(v.f.motion.splash)break}
          for(const k of keys)press(k,false)
          api.studio.draw();v.afterDraw()
          const world=atlas.outside.landscape,field=atlas.outside.wake?.field
          const mesh=world.scene.getObjectByName('船波 · 推浪与回流')
          if(!field||!mesh)return null
          return [v.f.motion.splash,mesh.position.x-field.x,mesh.position.z-field.z,mesh.position.y]
        })
        assert.ok(ice&&ice[0]>.17&&Math.abs(ice[1]+18)<1e-5&&Math.abs(ice[2]+44)<1e-5&&Math.abs(ice[3])<1e-5,JSON.stringify(ice))
        await photo(p,'fjord')
      }
    }
    await p.keyboard.press('t')
    await p.waitForFunction(()=>!home.voyage.f.active&&home.api.camera.layers.mask===1)
    const balance=await p.evaluate(()=>{
      const {api,voyage:v}=home
      const rows=[]
      for(let j=0;j<4;j++){
        v.depart('cliffs',true)
        for(let i=0;i<3;i++)v.update(1/30,i*.03)
        api.studio.draw();v.afterDraw();v.end();v.update(.02,.2);api.studio.draw()
        rows.push({...api.studio.renderer.info.memory})
      }
      return rows
    })
    assert.deepEqual(balance.at(-1),balance.at(-2))
    assert.ok(await p.evaluate(()=>!home.voyage.f.motion&&!home.atlas.outside.wake&&!document.body.classList.contains('at-helm')))
    console.log('七处窗景切换、冰岛真实海面坐标和连续返航显存计数通过',balance.at(-1))

    // Render the optional synthesizer offline. No OS audio output or microphone.
    const bundle=buildSync({entryPoints:[path.resolve(__dirname,'../web/airship/sound.js')],bundle:true,write:false,format:'iife',globalName:'SoundQA'})
    await p.addScriptTag({content:bundle.outputFiles[0].text})
    const levels=await p.evaluate(async()=>{
      const context=new OfflineAudioContext(1,4*24000,24000),sound=SoundQA.windscape(context)
      const f={external:true,cockpit:true,turn:0,x:0,z:0,alt:20,v:0,speed:0}
      for(let j=0;j<60;j++){
        const t=j/20
        f.motion={airSpeed:t<1?0:68,gust:t<1?.1:.61,cloud:.14,impact:0,wet:t<2?0:.76,splash:j===40?.93:0}
        sound.update('sea',f,false,t)
      }
      sound.stop(3)
      const b=(await context.startRendering()).getChannelData(0)
      const rms=(start,end)=>Math.sqrt(b.slice(start*24000,end*24000).reduce((v,n)=>v+n*n,0)/((end-start)*24000))
      return [rms(.3,.8),rms(1.4,1.8),rms(2,2.31),rms(3.7,4),b.reduce((max,n)=>Math.max(max,Math.abs(n)),0)]
    })
    assert.ok(levels[0]>0&&levels[1]>levels[0]&&levels[2]>levels[1]&&levels[3]<1e-5&&levels[4]<1,JSON.stringify(levels))
    console.log('离线音频的风速、触水峰值和停止静音通过',levels.map(x=>x.toFixed(4)))
    await p.close()

    const mobile=await enter(true)
    for(const [width,height] of [[390,844],[844,390],[360,740],[320,640],[568,320],[640,360],[768,1024],[712,400]]){
      await mobile.setViewportSize({width,height})
      await mobile.waitForFunction(()=>Math.abs(home.api.camera.aspect-innerWidth/innerHeight)<.002)
      const scope=height<=360
      if(scope)await mobile.tap('#roof-view')
      const boxes=await mobile.evaluate(()=>{
        const items=[...document.querySelectorAll('#journey > div, #roof-view')].filter(b=>b.offsetWidth&&b.offsetHeight)
        const faults=[]
        for(const a of items){
          const r=a.getBoundingClientRect()
          if(r.left<-.1||r.right>innerWidth+.1||r.bottom>innerHeight+.1)faults.push('overflow '+(a.className||a.id))
          for(const b of items){
            if(a===b)continue
            const q=b.getBoundingClientRect()
            if(Math.min(q.right,r.right)-Math.max(q.left,r.left)>1&&Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top)>1)faults.push([a.className,b.className])
          }
        }
        for(const el of document.querySelectorAll('#journey button')){
          if(!el.offsetWidth||el.disabled)continue
          const r=el.getBoundingClientRect()
          if(!el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))faults.push('covered '+(el.id||el.dataset.key))
        }
        return faults
      })
      await photo(mobile,'touch-'+width)
      assert.deepEqual(boxes,[],width+'px '+JSON.stringify(boxes))
      await instruments(mobile)
      if(scope)await mobile.tap('#roof-view')
      if(width===320){
        await mobile.tap('#boost')
        assert.equal(await mobile.getAttribute('#boost','aria-pressed'),'true')
        const touch=await mobile.context().newCDPSession(mobile)
        const drag=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints})
        await drag('touchStart',[{id:1,x:295,y:513}])
        await drag('touchMove',[{id:1,x:224,y:440}])
        await mobile.waitForFunction(()=>home.voyage.stick.turn>.6&&home.voyage.stick.gas>.6)
        await mobile.waitForFunction(()=>home.voyage.f.speed>14&&home.voyage.f.turn>.46)
        assert.equal(await mobile.evaluate(()=>home.voyage.f.motion.rush),0)
        await drag('touchCancel',[])
        await mobile.waitForFunction(()=>!home.voyage.stick.gas&&!home.voyage.stick.turn)
        await touch.detach()
        await mobile.tap('#boost')
      }
    }
    await mobile.tap('#cockpit-view')
    assert.equal(await mobile.evaluate(()=>home.voyage.f.cockpit),false)
    await mobile.tap('#cockpit-view')
    await mobile.tap('#less')
    assert.equal(await mobile.getAttribute('#roof-view','aria-pressed'),'true')
    await mobile.tap('#homeport')
    await mobile.waitForFunction(()=>!home.voyage.f.active)
    await mobile.tap('#voyage')
    await mobile.tap('#start-cockpit')
    if(await mobile.locator('#modal [data-europe]').count()){
      assert.match(await mobile.getAttribute('#modal [data-europe]','href'),/\?cockpit$/)
      await mobile.tap('#start-outside')
      assert.match(await mobile.getAttribute('#modal [data-europe]','href'),/\?tour$/)
      await mobile.tap('#start-cockpit')
    }
    await mobile.tap('[data-destination=sea]')
    await mobile.tap('#fly-now')
    await mobile.waitForFunction(()=>home.voyage.f.cockpit&&home.atlas.id==='sea')
    await mobile.tap('#homeport')
    await mobile.tap('#voyage')
    await mobile.tap('#start-cockpit')
    await mobile.tap('#to-iceland')
    await mobile.locator('#launch-tour').waitFor()
    assert.equal(await mobile.getAttribute('#start-cockpit','aria-pressed'),'true')
    await mobile.tap('#launch')
    await mobile.waitForFunction(()=>home.voyage.f.cockpit&&home.atlas.id==='iceland')
    await photo(mobile,'ice-helm')
    await mobile.tap('#homeport')
    assert.deepEqual(unwanted,[]);assert.deepEqual(faults,[])
    console.log('触屏横竖屏尺寸、减少动态效果、离线请求与渲染错误检查通过')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e,faults,unwanted);process.exitCode=1})

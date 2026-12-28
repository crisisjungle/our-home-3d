// Test the actual public WebGL pages. Capture before the browser clears
// the back buffer and before any UI is composited over the render.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const file=name=>pathToFileURL(path.resolve(__dirname,'..',name)).href
const base=file('我们的家.html')
const okGray=v=>{
  assert.equal(v.colored,0,'Expected strictly neutral output')
  assert.ok(v.average>2&&v.average<158&&v.lit>.002,'Empty or blown-out frame '+JSON.stringify(v))
}
const errors=[],network=[]
async function open(browser,url,ready,viewport={width:896,height:504}){
  const p=await browser.newPage({viewport})
  p.setDefaultTimeout(90000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|CONTEXT_LOST/.test(m.text()))errors.push(m.text().slice(0,800))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url().split('?')[0])})
  await p.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window)
    window.requestAnimationFrame=fn=>raf(t=>{if(!window.manuallyStepping)fn(t)})
    window.measure=renderer=>{
      const gl=renderer.getContext(),{drawingBufferWidth:w,drawingBufferHeight:h}=gl
      const data=new Uint8Array(w*h*4)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
      if(gl.getError()!==gl.NO_ERROR)throw Error('Invalid frame')
      let colored=0,sum=0,lit=0
      for(let i=0;i<data.length;i+=4){
        if(data[i]!==data[i+1]||data[i]!==data[i+2])colored++
        sum+=data[i]
        if(data[i]>110)lit++
      }
      return {colored,average:sum/(w*h),lit:lit/(w*h)}
    }
  })
  await p.goto(url)
  await p.waitForFunction(ready)
  return p
}
async function mainPage(browser){
  const p=await open(browser,base+'#qa',()=>window.home&&document.getElementById('boot').hidden)
  await p.evaluate(async()=>{
    const {atlas,api,root,player,voyage,sim}=home,{studio,camera}=api,{f}=voyage
    await atlas.visitIceland()
    window.manuallyStepping=true
    atlas.setSky(1,true)
    if(!sim.canStand(4.24,2.93))throw Error('Blocked start')
    root.set(4.24,0,2.93)
    home.look(root.clone().set(3.38,1.34,6.4))
    let time=0
    window.stepCode=(frames=1)=>{
      for(let i=0;i<frames;i++){
        const dt=1/30;time+=dt
        player(dt,time);voyage.update(dt,time);studio.code.update(dt,f,atlas,root)
      }
      studio.draw(voyage.instrumentsPass);voyage.afterDraw()
      const {x,z,alt,external,cockpit}=f
      return {...measure(studio.renderer),root:root.toArray(),lens:camera.position.toArray(),
        guided:voyage.route.crossing,active:studio.code.active,progress:studio.code.progress,
        contact:studio.code.contact,x,z,alt,external,cockpit,
        textures:studio.renderer.info.memory.textures}
    }
  })
  const step=n=>p.evaluate(n=>stepCode(n),n)
  const key=k=>p.keyboard.press(k)
  const real=await step(1)
  assert.ok(real.colored>200000)
  await p.click('#home-menu')
  await p.click('#codes')
  await p.click('#code-switch')
  const middle=await step(148)
  assert.ok(middle.progress>.5&&middle.progress<.55)
  assert.ok(middle.colored>1000&&middle.colored<real.colored*.93)
  const dark=await step(148)
  okGray(dark)
  await p.keyboard.down('d')
  const moved=await step(16)
  await p.keyboard.up('d')
  okGray(moved)
  assert.ok(Math.hypot(moved.root[0]-dark.root[0],moved.root[2]-dark.root[2])>.46)
  await key('0')
  const back=await step(105)
  assert.ok(!back.active&&back.colored>150000)
  assert.ok(back.textures<dark.textures)
  await key('0');const mid=await step(61)
  await key('0');const reverse=await step(8)
  assert.ok(reverse.progress<mid.progress&&reverse.progress>0)
  await key('0');okGray(await step(280))
  await key('0')
  assert.equal((await step(107)).textures,back.textures,'Mode left render targets behind')
  console.log('Home, reversible intermediate front, collision-resolved movement and disposal OK')
  await key('9')
  const cloud=await step(245)
  okGray(cloud)
  assert.ok(cloud.guided&&cloud.external&&cloud.contact.cloud>.2&&cloud.contact.count>100)
  await key('p')
  const held=await step(15)
  assert.deepEqual([held.x,held.z,held.alt,held.contact.count],[cloud.x,cloud.z,cloud.alt,cloud.contact.count])
  await key('p')
  await key('v')
  const cabin=await step(22)
  assert.ok(!cabin.external&&cabin.guided);okGray(cabin)
  await key('v')
  await key('f')
  await key('b')
  const helm=await step(305)
  assert.ok(helm.cockpit&&helm.guided)
  assert.equal(await p.getAttribute('#roof-view','aria-pressed'),'true')
  okGray(helm)
  await key('f')
  const fall=await step(45)
  okGray(fall)
  assert.ok(fall.contact.impact>.25&&fall.contact.count>300)
  const sea=await step(568)
  okGray(sea)
  assert.ok(sea.contact.wet>.2&&sea.contact.count>30)
  const clear=await step(405)
  okGray(clear)
  console.log('Recovered',clear.alt,'guided',clear.guided,clear.contact)
  assert.ok(clear.alt>sea.alt+80&&!clear.guided)
  assert.ok(clear.contact.wet<1e-6&&clear.contact.count===0)
  await key('t')
  await key('9')
  assert.ok((await step(53)).guided)
  await p.keyboard.down('w')
  const manual=await step(6)
  await p.keyboard.up('w')
  assert.ok(!manual.guided&&manual.active)
  okGray(manual)
  await key('t');await key('0')
  const dry=await step(110)
  assert.ok(!dry.active&&dry.colored>50000)
  console.log('Cloud, cabin, scope, water jet, wake, recovery and manual control OK',
    [cloud.contact.count,fall.contact.count,sea.contact.count])
  await p.close()
}
async function launchers(browser){
  for(const [name,hash] of [['从家出发','code'],['穿云越瀑','code-flight'],['冰岛徒步','code-hike']]){
    const p=await open(browser,file('代码世界·'+name+'.html'),()=>document.getElementById('boot')?.hidden)
    assert.equal(new URL(p.url()).hash,'#'+hash)
    const has=cls=>p.evaluate(cls=>document.body.classList.contains(cls),cls)
    assert.ok(await has('code-world'))
    if(hash==='code'){
      await p.waitForFunction(()=>!document.body.classList.contains('code-intro'))
      await p.keyboard.press('0')
      await p.waitForFunction(()=>!document.body.classList.contains('code-world'))
    }else if(hash==='code-flight'){
      assert.ok(await has('airborne')&&await has('scenic'))
      await p.keyboard.press('z')
      assert.equal(await has('scenic'),false)
    }else{
      await p.waitForFunction(()=>document.body.classList.contains('hiking'))
      await p.keyboard.down('w');await p.waitForTimeout(500);await p.keyboard.up('w')
      assert.ok(await has('code-world')&&await has('hiking'))
    }
    console.log('Launcher OK',name)
    await p.close()
  }
}
async function secondary(browser,european){
  const url=european?file(process.argv[2])+'?qa&clean':base+'#ocean-qa'
  const p=await open(browser,url,european?()=>!!window.europe:()=>!!window.ocean)
  const check=dt=>p.evaluate(({eu,dt})=>{
    if(eu){
      europe.world.output.ink.update(dt)
      europe.step(.03,true)
      return measure(europe.world.renderer)
    }
    ocean.step(dt)
    return measure(ocean.renderer)
  },{eu:european,dt})
  await p.keyboard.press('0');okGray(await check(10))
  if(european)for(const k of ['v','l','l']){await p.keyboard.press(k);okGray(await check(.033))}
  await p.keyboard.press('0');assert.ok((await check(4)).colored>10000)
  await p.close()
  console.log(european?'City, craft and helm OK':'Ocean OK')
}
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-gpu-watchdog','--mute-audio']})
  try{
    await mainPage(browser)
    await launchers(browser)
    await secondary(browser,false)
    if(process.argv[2])await secondary(browser,true)
    assert.deepEqual(errors,[])
    assert.deepEqual(network,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e,errors.slice(0,4));process.exitCode=1})

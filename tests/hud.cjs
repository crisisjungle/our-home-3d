// Exercise the controls on the actual offline build, including compact tablet
// widths between the phone and desktop breakpoints.
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const url=pathToFileURL(path.resolve(__dirname,'..','我们的家.html')).href+'#qa'

async function check(browser,touch){
  const sizes=touch?[[320,568],[390,844],[568,320],[844,390]]:[[1440,900],[1080,710],[800,600],[672,590]]
  const page=await browser.newPage({hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const faults=[]
  page.on('pageerror',e=>faults.push(e.message))
  page.on('console',m=>{if(m.type()==='error')faults.push(m.text().slice(0,240))})
  const click=s=>touch?page.tap(s):page.click(s)
  async function checkState(name,shown,hidden){
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      const issues=await page.evaluate(({shown,hidden})=>{
        const problems=[],visible=el=>el&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'
        for(const id of shown)if(!visible(document.getElementById(id)))problems.push(id+' missing')
        for(const id of hidden)if(visible(document.getElementById(id)))problems.push(id+' unexpected')
        const controls=[...document.querySelectorAll('.scene-ui button, #stick, #mapCredit')].filter(visible)
        const key=b=>b.id||b.dataset.key||b.textContent
        const inspect=[...controls,...document.querySelectorAll('.scene-ui .scene-title,.scene-ui .heading,.scene-ui .reading')].filter(visible)
        for(const [i,b] of inspect.entries()){
          const r=b.getBoundingClientRect()
          if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)problems.push(key(b)+' clipped')
          if(i<controls.length&&!b.disabled){
            if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))problems.push(key(b)+' blocked')
            if(!b.title&&!b.getAttribute('aria-label')&&!b.textContent.trim()&&b.id!=='stick')problems.push(key(b)+' unnamed')
          }
          for(const a of inspect.slice(0,i)){
            const s=a.getBoundingClientRect()
            if(Math.min(s.right,r.right)-Math.max(s.left,r.left)>2&&Math.min(s.bottom,r.bottom)-Math.max(s.top,r.top)>2)
              problems.push(key(a)+' overlaps '+key(b))
          }
        }
        return problems
      },{shown,hidden})
      if(issues.length)faults.push({name,width,height,issues})
    }
  }
  try{
    await page.context().setOffline(true)
    await page.goto(url)
    await page.waitForFunction(()=>window.home&&document.getElementById('boot').hidden)
    await checkState('home',['place','voyage','things','home-menu','market'],['recycle','dress','drill','lights','settings','reset','help','journey'])
    await click('#home-menu')
    for(const id of ['dress','invite','lights','settings','drill','reset','help'])assert.ok(await page.isVisible('#dock #'+id),id)
    await click('#lights')
    assert.ok(!await page.isVisible('#dock'))
    const light=page.locator('#switches [role="switch"]').first()
    const state=await light.getAttribute('aria-checked')
    await light.click()
    await page.waitForFunction(old=>document.querySelector('#switches [role="switch"]').getAttribute('aria-checked')!==old,state)
    await light.click()
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      assert.ok(await page.locator('#modal').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'lighting dialog overflows at '+width)
    }
    await click('#close')
    await click('#home-menu')
    await click('#settings')
    assert.ok(await page.isVisible('#sensitivity'))
    await click('#deleteMode')
    await checkState('organize',['finishDelete'],['tip','journey','actions'])
    await click('#finishDelete')
    assert.ok(!await page.isVisible('#deleteBar'))
    await click('#home-menu')
    await click('#help')
    assert.ok(await page.isVisible('#quality'))
    assert.ok(!await page.isVisible('#dock'))
    await click('#close')
    await page.evaluate(()=>home.pointAt(home.api.objects.find(o=>o.name.includes('小黄鸭'))))
    await page.locator('#act button').first().waitFor()
    await checkState('interact',['actions'],['tip','journey'])
    await click('#act button:has-text("细看")')
    assert.ok(await page.isVisible('#showcase'))
    assert.ok(!await page.isVisible('#dock'))
    await click('#close')
    await page.evaluate(()=>home.voyage.depart('cliffs',true))
    await page.waitForFunction(()=>home.voyage.f.motion?.time>0)
    await checkState('cockpit',['compass','height','airspeed','roof-view','next-window','submerge','less','more'],['residence','rise','ice-land'])
    await click('#cockpit-view')
    await checkState('chase',['flight-view','skim','weather'],['roof-view','next-window','residence'])
    await click('#flight-view')
    await checkState('cabin',['next-window','roof-view','homeport'],['residence'])
    await click('#homeport')
    assert.ok(await page.isVisible('#residence'))
    assert.deepEqual(faults,[])
    console.log(touch?'Touch':'Mouse',sizes,'HUD switching and hit targets OK')
  }finally{await page.context().close()}
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{await check(browser,false);await check(browser,true)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

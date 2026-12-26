// A timed cycle for the default meal is covered by daily.cjs. This test
// exercises swapping the plate for the bowl with a second real heating cycle.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1100,height:770}})
  const issues=[]
  page.on('pageerror',e=>issues.push(e.message))
  try{
    await page.goto(pathToFileURL(path.resolve('我们的家.html')).href+'#qa')
    await page.waitForFunction(()=>window.home&&document.querySelector('#boot').hidden)
    const press=async key=>{
      await page.keyboard.press(key)
      await page.waitForTimeout(250)
    }
    await page.evaluate(()=>{
      window.by=name=>home.api.objects.find(k=>k.name===name)
      window.oven=home.stations.microwave
      window.s=home.api.state
      window.act=(n,t)=>{
        home.select(by(n))
        const a=home.actions.find(a=>a.label.includes(t))
        if(!a)throw Error(t+' '+home.actions.map(k=>k.label))
        home.run(a)
        home.select(null)
      }
      window.check=(c,m)=>{if(!c)throw Error(m)}
      check(oven.load()?.name==='微波炉 · 早餐小碟','无早餐')
      home.api.take(oven.load())
      check(!home.sim.held(),'关闭时可以穿门拿餐具')
      home.pointAt(oven.door)
      home.select(null)
      home.look(home.root.clone().set(.579,1.8,-.254))
    })
    await page.waitForFunction(()=>home.center()===oven.door)
    await press('e')
    await page.waitForFunction(()=>s.microwaveOpen&&home.center()===oven.oven)
    await press('Space')
    await page.evaluate(()=>{
      check(home.sim.held()?.name==='微波炉 · 早餐小碟'&&!oven.load(),'无法从微波炉取餐')
      act('微波炉 · 早餐小碟','吃小笼包')
      check(s.breakfastEaten,'早餐未吃完')
      home.go(0)
      home.release(false,home.root.clone().set(2.49,0,-1.263))
      check(!home.sim.held(),'小碟没有放下')
      act('微波炉门','关上')
      home.select(oven.oven)
      check(!home.actions.find(a=>a.label==='开始加热'),'空炉能加热')
      act('微波炉门','打开')
      act('青边饭碗','拿起')
      home.pointAt(oven.door)
      home.look(home.root.clone().set(.43,1.793,-.255))
      home.select(null)
    })
    await page.waitForFunction(()=>home.center()===oven.oven)
    await press('Space')
    await page.evaluate(()=>{
      check(home.sim.held()===by('青边饭碗'),'接受空碗')
      home.api.set({rice:Date.now()-12000})
      act('白色电饭煲','盛饭到饭碗')
      check(s.bowl.foods[0]==='白米','未盛饭')
      home.look(home.root.clone().set(.43,1.793,-.255))
    })
    await press('Space')
    await page.evaluate(()=>check(!home.sim.held()&&oven.load()===by('青边饭碗'),'饭碗没有放入'))
    await press('e')
    await page.waitForFunction(()=>!s.microwaveOpen&&home.center()===oven.door)
    await press('e')
    await page.evaluate(()=>{
      check(oven.busy()&&s.heatedDish===by('青边饭碗').userData.id,'没有开始加热饭碗')
      home.select(oven.door)
      check(!home.actions.some(a=>a.label.startsWith('打开')),'加热时仍能开门')
      home.api.take(by('青边饭碗'))
      check(!home.sim.held(),'加热中取出了饭碗')
      home.select(null)
    })
    await page.waitForFunction(()=>!oven.busy(),null,{timeout:15000})
    await press('e')
    await page.waitForFunction(()=>s.microwaveOpen&&home.center()===oven.oven)
    await press('Space')
    await page.evaluate(()=>{
      check(home.sim.held()===by('青边饭碗')&&!oven.load(),'加热后不能取出')
      act('青边饭碗','吃米饭')
      check(!s.bowl.foods,'食物没有吃完')
      home.resetHome()
      check(oven.load()?.name==='微波炉 · 早餐小碟'&&!s.microwaveOpen&&!s.breakfastEaten,'早餐未归位')
    })
    assert.deepEqual(issues,[])
    console.log('微波炉开合、取早餐、空炉和空碗保护、放入米饭、计时十秒、加热时限制开门、取出进食与复位通过')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

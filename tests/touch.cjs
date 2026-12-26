// Touch emulation in desktop Chrome. No external URLs or device required.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const errors=[]
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
    await page.goto(pathToFileURL(path.resolve('我们的家.html')).href+'#qa')
    await page.waitForFunction(()=>window.home&&document.querySelector('#boot').hidden)
    assert.ok(await page.locator('#stick').isVisible())
    await page.evaluate(()=>{
      home.pointAt(home.api.objects.find(o=>o.name==='玻璃水杯'))
      home.select(null)
    })
    await page.waitForFunction(()=>home.center()?.name==='玻璃水杯')
    await page.touchscreen.tap(195,422)
    await page.locator('#act button').filter({hasText:'拿起'}).tap({timeout:3000})
    assert.equal(await page.evaluate(()=>home.sim.held()?.name),'玻璃水杯')
    const before=await page.evaluate(()=>home.yaw)
    const session=await page.context().newCDPSession(page)
    for(const [type,x] of [['touchStart',165],['touchMove',210],['touchEnd',0]]){
      await session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:350}]:[]})
    }
    assert.ok(Math.abs(await page.evaluate(()=>home.yaw)-before)>.14)
    await page.locator('#act button').filter({hasText:'放下'}).tap({timeout:3000})
    assert.ok(await page.evaluate(()=>!home.sim.held()))
    await page.locator('#place').tap()
    await page.locator('dialog .grid button').filter({hasText:'阳台衣柜'}).tap()
    await page.waitForFunction(()=>home.center()?.name.includes('阳台衣柜'))
    await page.touchscreen.tap(195,422)
    const open=page.locator('#act button').filter({hasText:'打开阳台衣柜门'}).first()
    await open.tap({timeout:3000})
    assert.ok(await page.evaluate(()=>home.api.objects.some(o=>o.name.includes('阳台衣柜门')&&o.position.distanceTo(o.initial)>.45)))
    await page.locator('#things').tap()
    await page.locator('#search').fill('双耳编织篮')
    await page.locator('#found').getByRole('button',{name:'飘窗 · 双耳编织篮',exact:true}).tap()
    await page.locator('#act button').filter({hasText:'翻找'}).first().tap({timeout:3000})
    const row=page.getByRole('button',{name:'拿起飘窗 · 毛线球 5'})
    const view=await page.locator('dialog').evaluate(d=>{
      const icons=[...d.querySelectorAll('canvas')]
      return {overflow:d.scrollWidth>d.clientWidth,count:icons.length,
        rendered:icons.every(icon=>{
          const ctx=icon.getContext('2d')
          const data=ctx.getImageData(0,0,icon.width,icon.height).data
          return data.some((v,i)=>i%4===0&&Math.abs(v-data[0])>16)
        })}
    })
    assert.ok(view.rendered&&view.count===9&&!view.overflow,JSON.stringify(view))
    await row.tap({timeout:3000})
    assert.equal(await page.evaluate(()=>home.sim.held()?.name),'飘窗 · 毛线球 5')
    await page.locator('#things').tap()
    await page.locator('#search').fill('双耳编织篮')
    await page.locator('#found').getByRole('button',{name:'飘窗 · 双耳编织篮',exact:true}).tap()
    await page.locator('#act button').filter({hasText:'放回飘窗'}).first().tap({timeout:3000})
    assert.ok(await page.evaluate(()=>!home.sim.held()))
    assert.deepEqual(errors,[])
    console.log('Chrome 触屏模拟通过，点选水杯、拿取、滑动转头、放下、选地点、推开衣柜、看图翻找和放回线团')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

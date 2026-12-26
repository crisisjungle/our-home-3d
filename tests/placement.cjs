// Check the final visible support, not just the "in hand" flag.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-renderer-backgrounding']})
  try{
    const page=await browser.newPage({viewport:{width:1100,height:760}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL(path.resolve('我们的家.html')).href+'#qa')
    await page.waitForFunction(()=>window.home&&document.querySelector('#boot').hidden)
    const snap=async name=>{
      if(process.env.HOME_CAPTURE)await page.screenshot({path:path.join(process.env.HOME_CAPTURE,name+'.jpg'),quality:91})
    }
    await page.evaluate(()=>{
      window.by=n=>home.api.objects.find(o=>o.name===n)
      window.aim=(x,y,z)=>{home.select(null);home.look(home.root.clone().set(x,y,z))}
      window.grab=n=>{home.api.take(by(n));if(home.sim.held()!==by(n))throw Error('拿取失败 '+n)}
      window.verify=(v,why)=>{if(!v)throw Error(why)}
      window.preview=home.api.scene.getObjectByName('放置预览')
      window.foot=n=>by(n).position.y-by(n).extent.y*.5
      home.pointAt(by('玻璃水杯'))
      home.select(null)
    })
    const press=key=>page.keyboard.press(key)
    const target=text=>page.locator('#target').filter({hasText:text}).waitFor({timeout:3000})
    await target('玻璃水杯 ·')
    await press('Space')
    await page.evaluate(()=>aim(2.498,1.048,-3.334))
    await target('空格摆放')
    await page.waitForFunction(()=>preview.visible&&Math.abs(preview.position.z+3.334)<.004,null,{timeout:2600})
    const mark=await page.evaluate(()=>preview.position.toArray())
    assert.ok(Math.abs(mark[0]-2.498)<.004&&Math.abs(mark[2]+3.334)<.004,mark.join())
    await snap('place')
    await press('Space')
    await page.evaluate(()=>{
      verify(!home.sim.held()&&Math.abs(foot('玻璃水杯')-1.049)<.004,'没有落到台面')
      grab('玻璃水杯')
      aim(2.513,1.048,-3.257)
    })
    await page.waitForFunction(()=>preview.visible&&Math.abs(preview.position.z+3.257)<.065)
    await snap('edge')
    await press('Space')
    await page.evaluate(()=>{
      const cup=by('玻璃水杯')
      verify(!home.sim.held()&&cup.position.z< -3.278&&Math.abs(foot(cup.name)-1.049)<.004,'杯子悬在柜沿外')
      grab(cup.name)
      home.root.set(3.06,0,-.86)
      aim(4.039,.334,-1.067)
    })
    await target('花形杯垫')
    await snap('coaster')
    await press('Space')
    await page.evaluate(()=>{
      const cup=by('玻璃水杯')
      verify(!home.sim.held()&&Math.abs(foot(cup.name)-.335)<.004,'未放在杯垫上')
      verify(home.sim.supportedBy(by('花形杯垫')).includes(cup),'没有建立支撑关系')
      grab('花形杯垫')
      verify(home.sim.carrying(cup),'杯垫移动后水杯悬空')
      home.resetHome()
      grab('玻璃水杯')
      home.root.set(2.5,0,-.47)
      aim(2.46,1.048,-3.342)
    })
    await target('再走近一点')
    await snap('tooFar')
    await press('Space')
    await page.evaluate(()=>{
      verify(home.sim.held()?.name==='玻璃水杯','够不到台面时误放')
      aim(2.49,0,-1.365)
    })
    await target('空格摆放')
    await press('Space')
    await page.evaluate(()=>{
      verify(!home.sim.held()&&Math.abs(foot('玻璃水杯'))<.012,'未放到地面')
      home.resetHome()
      for(const [name,support] of [
        ['门背 · 棕色风衣','卧室房门'],['粉色兔子挂件','洗漱台高柜门'],['挂包 3','飘窗 · 高脚衣帽架']
      ]){
        grab(name)
        home.select(by(support))
        verify(home.actions.some(a=>a.k==='空格'&&a.label.startsWith('挂回')),name+' 缺少快捷操作')
        dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))
        dispatchEvent(new KeyboardEvent('keyup',{code:'Space'}))
        verify(!home.sim.held()&&by(name).position.distanceTo(by(name).initial)<.001,'未能挂回 '+name)
      }
      grab('收纳匣 1')
      home.go(10)
      aim(2.58,1.07,4.444)
    })
    await target('空格放进柜子')
    await snap('stow')
    await press('Space')
    await page.evaluate(()=>{
      verify(!home.sim.held()&&Math.abs(foot('收纳匣 1')-1.105)<.005,'没有收到衣柜中层')
      home.resetHome()
    })
    assert.deepEqual(errors,[])
    console.log('落点与支撑通过，柜面、柜沿、杯垫叠放、过远拒放、地面、挂回门背和衣帽架、柜门收纳')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

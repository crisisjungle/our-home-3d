// Use real keyboard events in the exported page. The long timer is covered by daily.cjs.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-renderer-backgrounding']})
  try{
    const page=await browser.newPage({viewport:{width:1030,height:800}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL(path.resolve('我们的家.html')).href+'#qa')
    await page.waitForFunction(()=>window.home&&document.querySelector('#boot').hidden)
    const snap=async name=>{
      if(process.env.HOME_CAPTURE)await page.screenshot({path:path.join(process.env.HOME_CAPTURE,name+'.jpg'),quality:91})
    }
    await page.evaluate(()=>{
      window.by=n=>home.api.objects.find(o=>o.name===n)
      window.act=(n,label)=>{
        home.select(by(n))
        const item=home.actions.find(a=>a.label.includes(label))
        if(!item)throw Error(n+' '+home.actions.map(a=>a.label))
        home.run(item);home.select(null)
      }
      window.aim=(x,y,z)=>{home.select(null);home.look(home.root.clone().set(x,y,z))}
      window.verify=(v,why)=>{if(!v)throw Error(why)}
      home.go(11)
      aim(.712,.435,4.466)
    })
    const press=async key=>{
      await page.keyboard.press(key)
      await page.waitForTimeout(190)
    }
    const waitForView=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))
    const target=()=>page.evaluate(()=>home.center()?.name)
    await waitForView()
    assert.equal(await target(),'洗衣机舱门')
    await press('e')
    await page.waitForTimeout(570)
    await snap('open')
    assert.equal(await target(),'滚筒洗衣机')
    for(const n of ['浅蓝棉衫','沙发 · 灰黑外套']){
      await page.evaluate(n=>{act(n,'拿起');aim(.63,.435,4.466)},n)
      await waitForView()
      assert.equal(await target(),'滚筒洗衣机')
      await press('Space')
      assert.ok(await page.evaluate(n=>!home.sim.held()&&!by(n).visible,n))
    }
    await snap('loaded')
    await press('e')
    assert.ok(await page.evaluate(()=>!home.api.state.washerOpen))
    await page.waitForTimeout(460)
    await press('e')
    assert.ok(await page.evaluate(()=>!!home.api.state.wash))
    await snap('washing')
    await page.evaluate(()=>{
      home.api.set({wash:Date.now()-26500})
      home.stations.tick(.05,28)
    })
    await press('e')
    await page.waitForTimeout(560)
    assert.equal(await target(),'滚筒洗衣机')
    await press('Space')
    const first=await page.evaluate(()=>home.sim.held()?.name)
    assert.ok(['沙发 · 灰黑外套','浅蓝棉衫'].includes(first))
    await page.evaluate(()=>{
      home.root.set(1.335,0,4.011)
      aim(1.707,2.294,4.591)
    })
    await waitForView()
    assert.equal(await target(),'奶油色外衫')
    await page.locator('#target').filter({hasText:'奶油色外衫 · 空格挂上晾衣架'}).waitFor({timeout:3000})
    await page.evaluate(()=>{
      // Standing to the right of the dry clothes gives a clear line of sight to the empty hanger.
      home.root.set(1.655,0,4.011)
      aim(1.707,2.298,4.591)
    })
    await waitForView()
    await snap('ready')
    assert.equal(await target(),'晾衣架 9')
    await press('Space')
    await page.evaluate(n=>{
      const hanger=by('晾衣架 9'),item=by(n)
      verify(!home.sim.held()&&item.visible&&item.position.distanceTo(hanger.position)<.5,'衣物未悬挂')
      verify(home.linen.family(hanger).includes(item),'未随衣架移动')
      verify(home.linen.family(by('晾衣架 8')).includes(by('奶油色外衫')),'影响了旁边的衣服')
      aim(1.707,1.886,4.591)
    },first)
    await waitForView()
    await snap('hung')
    assert.equal(await target(),first)
    await press('Space')
    assert.equal(await page.evaluate(()=>home.sim.held()?.name),first)
    await press('r')
    await page.evaluate(n=>{
      verify(by(n).position.distanceTo(by(n).initial)<.001,'衣物未归位')
      verify(!home.linen.family(by('晾衣架 9')).length,'未腾空衣架')
      home.go(11)
      aim(.66,.435,4.466)
    },first)
    await waitForView()
    await press('Space')
    await page.evaluate(n=>{
      const second=home.sim.held()
      verify(second&&second.name!==n,'第二件衣服没有取出')
      act('晾衣横杆','挂上晾衣架')
      verify(home.linen.family(by('晾衣架 9')).includes(second),'横杆没有选到空衣架')
      act('晾衣架 9','拿起')
      verify(home.sim.carrying(second),'拿走衣架时衣物悬空')
      act('晾衣架 9','归位')
      verify(home.linen.family(by('晾衣架 9')).includes(second),'衣架归位后衣物没有挂好')
      home.resetHome()
      verify(!home.sim.held()&&home.api.objects.every(o=>o.position.distanceTo(o.initial)<.001),'全屋复位失败')
    },first)
    assert.deepEqual(errors,[])
    console.log('准星与键盘通过，开门、放入两件、关门启动、完成后逐件取衣、上架、收回、随架移动、复位')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const issues=[]
  try{
    const page=await browser.newPage({viewport:{width:1000,height:750}})
    page.on('pageerror',e=>issues.push(e.message))
    await page.goto(pathToFileURL(path.resolve('我们的家.html')).href+'#qa')
    await page.waitForFunction(()=>window.home&&document.querySelector('#boot').hidden)
    const routes=[
      ['收纳匣 1','路由柜右门'],['玄关 · 备用抽纸 2','玄关顶柜门 2'],['玄关 · 收纳袋 5','玄关顶柜门 4'],['飘窗柜 · 藏书 1','飘窗柜门 3'],['窗边矮柜 · 藏书 2','窗边矮柜门 2'],
      ['衣柜 · 奶黄外套','阳台衣柜门 2'],['衣柜 · 藕粉外套','阳台衣柜门 1'],['衣柜 · 折叠上衣 2','衣柜顶门 1'],
      ['备用方巾 2','洗手台抽屉 2'],['备用卷纸 1','浴室柜门 1'],['镜柜 · 棉签罐','浴室镜门'],
      ['备用精华','洗漱台高柜门'],['番茄 2','冰箱冷藏门'],['门架 · 乌龙茶','冰箱冷藏门'],['冷冻食品袋 1','冰箱冷冻门']
    ]
    for(const [i,[name,support]] of routes.entries()){
      await page.evaluate(()=>home.resetHome())
      await page.keyboard.press('b')
      await page.locator('#search').fill(name)
      await page.locator('#found').getByRole('button',{name,exact:true}).click()
      await page.keyboard.press('Escape') // release selection and use only the centre sight
      await page.waitForFunction(n=>home.center()?.name===n,name,{timeout:3400})
      const info=await page.evaluate(n=>{
        const o=home.api.objects.find(k=>k.name===n)
        return {open:o.position.distanceTo(o.initial)>.1,hit:home.center()?.name}
      },support)
      if(process.env.HOME_CAPTURE)await page.screenshot({path:path.join(process.env.HOME_CAPTURE,'find'+i+'.jpg')})
      await page.keyboard.press('Space')
      const grabbed=await page.evaluate(()=>home.sim.held()?.name)
      if(!info.open||info.hit!==name||grabbed!==name)issues.push([name,support,info,grabbed])
      if(process.env.HOME_STATS)console.log(i,name,info.hit,grabbed===name,info.open)
    }
    const all=await page.evaluate(()=>{
      const {api,fixtures,stations}=home
      home.resetHome()
      const items=api.objects.filter(o=>o.visible&&o.userData.kg)
      const misses=[],hidden=[]
      let inBin=0
      for(const o of items){
        home.resetHome()
        fixtures.tick(.6)
        stations.tick(.6,1)
        home.pointAt(o)
        fixtures.tick(.6)
        stations.tick(.6,1)
        home.player(.016,2)
        api.scene.updateMatrixWorld(true)
        api.camera.updateMatrixWorld(true)
        const hit=home.center()
        if(hit!==o){
          if(hit&&api.baskets.inside(o)===hit)inBin++
          else hidden.push([o.name,hit?.name])
        }
        // Use the search selection for covered contents. Other routes above
        // deliberately clear it and require a direct centre ray.
        for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code:'Space'}))
        if(home.sim.held()!==o)misses.push([o.name,home.sim.held()?.name])
      }
      home.resetHome()
      return {total:items.length,direct:items.length-inBin-hidden.length,inBin,hidden,misses}
    })
    console.log('逐件检查找物、镜头遮挡与空格拿取',all)
    assert.deepEqual(all.misses,[])
    assert.ok(all.total>=583&&all.direct>=560)
    for(const [item] of all.hidden)assert.match(item,/^(晾衣架 |双门冰箱$|画架$)/)
    const results=await page.evaluate(()=>{
      const {api,fixtures}=home
      const match=/^(亚麻收纳箱|衣柜 · |路由柜 · 旅行图册|收纳匣 |窗边矮柜 · 藏书|飘窗柜 · 藏书|镜柜 · |冷冻食品袋|门架 · |备用|侧柜小|白色乳液瓶|绿盖洁面泡沫|旅行装爽肤水|润肤乳|保湿喷雾|小葱|番茄|鸡蛋|胡萝卜|橙子|纸盒牛奶|小白菜)/
      const items=api.objects.filter(o=>o.userData.kg&&match.test(o.name))
      const failures=[]
      for(const height of [130,165,192]){
        api.wear({height})
        for(const o of items){
          home.resetHome()
          fixtures.tick(.55)
          home.pointAt(o)
          home.select(null)
          fixtures.tick(.5)
          home.stations.tick(.5,1)
          home.player(.016,2)
          api.scene.updateMatrixWorld(true)
          api.camera.updateMatrixWorld(true)
          const hit=home.center()?.name
          if(hit!==o.name)failures.push([height,o.name,hit])
        }
      }
      home.resetHome()
      api.wear({height:165})
      const by=name=>api.objects.find(k=>k.name===name)
      const act=(o,n)=>{
        home.select(o)
        const a=home.actions.find(k=>k.label===n)
        if(!a)throw Error(o.name+' 缺少动作 '+n)
        home.run(a)
      }
      const lower=by('衣柜 · 折叠上衣 1'),upper=by('衣柜 · 折叠上衣 2')
      home.pointAt(lower)
      act(lower,'拿起')
      if(upper.position.distanceTo(lower.initial)>.002||home.sim.carrying(upper))throw Error('取走下件后衣服悬空')
      act(lower,'归位')
      if(upper.position.distanceTo(upper.initial)>.002)throw Error('衣物归位后叠穿')
      const quilt=by('团起的奶茶色棉被')
      act(quilt,'整理床铺')
      const y=quilt.position.y
      act(quilt,'拿起')
      const rest=['深咖绒毯','米白绒里被','淡粉色折毯'].map(by)
      if(rest.some((k,i)=>home.sim.carrying(k)||Math.abs(k.position.y-y-.133*i)>.003))throw Error('取毯后上层被子未落稳')
      return [items.length,failures]
    })
    assert.deepEqual(issues,[])
    assert.ok(results[0]>=104)
    assert.deepEqual(results[1],[])
    console.log('三个身高的 '+results[0]+' 件柜内物品定位与准星命中检查通过')
    console.log('搜索后打开对应柜门或抽屉，取消选中后准星和空格取出通过，覆盖 '+routes.length+' 个物品')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

// 使用公开单机包、临时浏览器配置和合成色块。既不访问网络，也不读取个人照片。
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage({viewport:{width:1040,height:760},offline:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const ready=()=>page.waitForFunction(()=>window.home&&document.querySelector('#boot').hidden)
    const db=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('home.goods.v1')))
    const tab=label=>page.locator('.gd-tab').filter({hasText:label}).click()
    const buy=async(key,color=0)=>{
      await page.locator('#market').click()
      await page.locator('[data-sku="'+key+'"]').click()
      await page.locator('.gd-tint').nth(color).click()
      await page.locator('.gd-finish').click()
      assert.equal(await page.locator('#modal').isVisible(),false,await page.locator('.gd-error').textContent())
    }
    await page.goto(pathToFileURL(resolve(__dirname,'../我们的家.html')).href+'#qa')
    await ready()
    await buy('lamp')
    await page.locator('#act button').filter({hasText:'开台灯'}).click()
    await buy('lamp',1)
    const lamps=await db()
    assert.equal(lamps.coins,804)
    assert.equal(lamps.items.length,2)
    assert.notEqual(lamps.items[0].uid,lamps.items[1].uid)
    assert.notEqual(lamps.items[0].color,lamps.items[1].color)
    assert.deepEqual(lamps.items.map(r=>r.on),[true,false])
    assert.notDeepEqual(lamps.items[0].at,lamps.items[1].at)
    for(const type of ['table','plant','cup','clock','bin'])await buy(type)
    assert.equal((await db()).coins,440)
    await page.keyboard.press('p')
    await tab('录入')
    const base64=await page.evaluate(()=>{
      const c=document.createElement('canvas');c.width=c.height=48
      const ctx=c.getContext('2d');ctx.fillStyle='#44aa88';ctx.fillRect(0,0,48,48)
      return c.toDataURL().split(',')[1]
    })
    await page.locator('.gd-upload input[type=file]').first().setInputFiles({
      name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(base64,'base64')
    })
    await page.locator('.gd-image').waitFor({state:'visible'})
    await page.locator('.gd-form select').selectOption('cup')
    await page.locator('.gd-form input:not([type])').fill('薄荷杯')
    await page.locator('.gd-form input[type=number]').fill('12')
    await page.locator('.gd-finish').click()
    const saved=await db(),last=saved.items.at(-1)
    assert.equal(saved.items.length,8)
    assert.equal(saved.coins,440)
    assert.deepEqual([last.name,last.color,last.cm,last.source],['薄荷杯','#44aa88',12,'entry'])
    assert(!JSON.stringify(saved).includes(base64))

    // 让杯子从客厅原有纸篓正上方释放，真实推进碰撞和桶口判定。
    const hit=await page.evaluate(()=>{
      const x=home.api.objects.find(o=>o.name==='薄荷杯')
      const bin=home.api.objects.find(o=>o.name==='奶白紫边小纸篓')
      home.select(x);home.run(home.actions.find(a=>a.label==='拿起'))
      x.position.copy(bin.position);x.position.y+=.9
      home.goods.tick(1/60)
      home.release()
      for(let i=0;i<90&&x.visible;i++){
        home.sim.tick(1/60,i/60)
        home.goods.tick(1/60)
      }
      return [x.visible,x.body.isEnabled()]
    })
    assert.deepEqual(hit,[false,false])
    assert.equal((await db()).bin[0].uid,last.uid)
    await page.keyboard.press('z')
    assert.equal((await db()).bin.length,0)
    assert.deepEqual(await page.evaluate(()=>{
      const x=home.api.objects.find(o=>o.name==='薄荷杯')
      return [x.visible,x.body.isEnabled(),x.position.toArray()]
    }),[true,true,last.at.slice(0,3)])

    // 原物品用桶的动作回收，新物品从背包回收。刷新并分别验证拿出和撤销。
    await page.evaluate(()=>{
      const obj=home.api.objects
      home.select(obj.find(o=>o.name.includes('小黄鸭')))
      home.run(home.actions.find(a=>a.label==='拿起'))
      home.select(obj.find(o=>o.name==='橡木口纸篓'))
      home.run(home.actions.find(a=>a.label==='扔进垃圾桶'))
    })
    await page.locator('.gd-undo button').click()
    assert.equal((await db()).bin.length,0)
    assert.equal(await page.isVisible('#recycle'),false)
    await page.evaluate(()=>home.goods.trash(home.api.objects.find(o=>o.name.includes('小黄鸭'))))
    await page.keyboard.press('p')
    await tab('我的物品')
    await page.locator('.gd-row').filter({hasText:'晨光座钟'}).getByText('收纳',{exact:true}).click()
    await page.locator('.gd-row').filter({hasText:'薄荷杯'}).getByText('回收',{exact:true}).click()
    await page.reload();await ready()
    assert.equal((await db()).bin.length,2)
    assert.equal(await page.getAttribute('#recycle','aria-label'),'回收站 · 2 件')
    assert.ok(await page.isVisible('#recycle'))
    assert.deepEqual(await page.evaluate(()=>home.api.objects
      .filter(o=>/小黄鸭|薄荷杯|晨光座钟/.test(o.name))
      .map(o=>[o.visible,o.body.isEnabled()])),Array(3).fill([false,false]))
    assert.deepEqual(await page.evaluate(()=>home.api.objects.filter(o=>o.userData.kind==='lamp')
      .map(o=>o.getObjectByName('shade').material.emissive.getHex()!==0)),[true,false])
    await page.setViewportSize({width:320,height:625})
    await page.keyboard.press('x')
    for(const name of ['商城','录入','我的物品','回收站']){
      await tab(name)
      assert.ok(await page.locator('#modal').evaluate(m=>m.scrollWidth<=m.clientWidth+1),name+' 超出窄屏宽度')
    }
    await page.locator('.gd-row').filter({hasText:'薄荷杯'}).getByText('拿出来',{exact:true}).click()
    assert.equal(await page.evaluate(()=>home.sim.held()?.name),'薄荷杯')
    await page.keyboard.press('f')
    await page.locator('#recycle').click()
    await page.getByText('放回原处',{exact:true}).click()
    assert.equal((await db()).bin.length,0)
    assert.equal(await page.isVisible('#recycle'),false)
    assert.ok(await page.evaluate(()=>home.api.objects.find(o=>o.name.includes('小黄鸭')).visible))
    await page.keyboard.press('p')
    await tab('我的物品')
    await page.locator('.gd-row').filter({hasText:'晨光座钟'}).getByText('取出摆放',{exact:true}).click()
    assert.ok(await page.evaluate(()=>home.api.objects.find(o=>o.name==='晨光座钟').visible))
    assert.deepEqual(errors,[])
    console.log('商城六款、同款独立状态、合成照片、投篮回收、撤销、取回、存档与 320px 布局通过')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

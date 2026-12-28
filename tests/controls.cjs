// Exercise pointer events against the rendered meshes, including moved doors.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1100,height:740}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(5800)
 const press=k=>page.keyboard.press(k)
 const click=async id=>{
   if(id==='settings'||id==='lights')await page.click('#home-menu')
   await page.locator('#'+id).click()
 }
 const ready=async()=>{
   await page.waitForFunction(()=>window.home&&document.querySelector('#boot').hidden,null,{timeout:30000})
   await page.evaluate(()=>{
     window.by=n=>home.api.objects.find(o=>o.name===n)
     window.selectName=n=>home.select(by(n))
     window.frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))
   })
 }
 const shoot=async n=>{
   if(process.env.HOME_CAPTURE)await page.screenshot({path:path.join(process.env.HOME_CAPTURE,n+'.jpg'),quality:91})
 }
 const point=async(n,at)=>{
   await page.evaluate(async([name,at])=>{
     if(at){home.root.set(...at);home.look(by(name).position);home.select(null)}
     else{home.pointAt(by(name));home.select(null)}
     await frame()
   },[n,at])
 }
 const target=async n=>page.evaluate(name=>{
   const o=by(name),m=o.children[0],camera=home.api.camera
   home.api.scene.updateMatrixWorld(true);camera.updateMatrixWorld(true)
   for(const offset of [0,.23,-.23,.4,-.4])for(const side of [0,.31,-.31,.455,-.455]){
     const pt=m.localToWorld(o.extent.clone().set(o.extent.x*side,o.extent.y*offset,o.extent.z*side)).project(camera)
     const x=Math.round(innerWidth*(1+pt.x)/2),y=Math.round(innerHeight*(1-pt.y)/2)
     if(x<10||x>innerWidth-10||y<89||y>innerHeight-155)continue
     if(document.elementFromPoint(x,y).id==='view'&&home.hitXY(x,y)===o)return [x,y]
   }
   throw Error('没有找到可点击的位置 '+name+' 中心为 '+home.center()?.name)
 },n)
 const tap=async(n,twice=true)=>{
   const [x,y]=await target(n)
   await page.keyboard.down('Alt')
   if(twice)await page.mouse.dblclick(x,y,{delay:27})
   else await page.mouse.click(x,y)
   await page.keyboard.up('Alt')
 }
 const status=async n=>page.evaluate(n=>{
   const o=by(n)
   return [o.visible,o.body.isEnabled(),home.center()===o]
 },n)
 try{
   await page.goto(pathToFileURL(path.resolve('我们的家.html')).href+'#qa')
   await ready()
   await click('settings')
   assert.equal(await page.locator('#sensitivity').inputValue(),'55')
   await shoot('settings')
   const dial=page.locator('#sensitivity')
   await dial.focus()
   await press('Home')
   await press('ArrowRight')
   assert.equal(await dial.inputValue(),'15')
   await click('close')
   const turn=async drag=>{
     await page.mouse.move(450,380)
     const yaw=await page.evaluate(()=>home.yaw)
     if(drag)await page.mouse.down()
     await page.mouse.move(550,380)
     if(drag)await page.mouse.up()
     return yaw-await page.evaluate(()=>home.yaw)
   }
   for(const drag of [false,true])assert.ok(Math.abs(await turn(drag)-.072)<.0001)
   await click('lights')
   await click('offAll')
   await click('time')
   const stats=()=>page.evaluate(()=>[...home.life.lights.switches.values()].filter(l=>l.on()).length)
   const brightness=()=>page.evaluate(()=>home.api.scene.children.find(o=>o.isHemisphereLight).intensity)
   const dark=await brightness()
   assert.equal(await stats(),0)
   await page.getByRole('switch',{name:'星星灯'}).click()
   assert.equal(await stats(),1)
   await shoot('lamps')
   await click('roomPower')
   assert.equal(await stats(),0)
   await click('roomPower')
   const living=await page.locator('#switches button').count()
   assert.equal(await stats(),living)
   await click('onAll')
   assert.equal(await stats(),28)
   assert.ok(await brightness()>dark*4)
   assert.equal(await page.evaluate(()=>[...document.querySelectorAll('#roomLight option')].length),8)
   for(const room of ['卫生间','工作区','休闲阳台']){
     await page.selectOption('#roomLight',room)
     await page.locator('#switches button').last().click()
   }
   assert.equal(await stats(),25)
   await click('offAll')
   await click('close')
   await point('电视遥控器')
   assert.equal(await page.evaluate(()=>home.center()?.name),'电视遥控器')
   await press('Space')
   await page.evaluate(()=>home.root.set(3.87,0,-1.69))
   await page.locator('#act button').filter({hasText:'看向星星灯'}).click()
   await page.evaluate(()=>frame())
   await page.locator('#act button').filter({hasText:'打开星星灯'}).click()
   await page.evaluate(()=>frame())
   assert.ok(await page.evaluate(()=>home.life.lights.star.light.intensity>0&&home.life.lights.star.glow.every(m=>m.emissiveIntensity>0)))
   await page.waitForTimeout(255)
   await shoot('star')
   await page.evaluate(()=>selectName('客厅电视'))
   await page.locator('#act button').filter({hasText:'关掉星星灯'}).click()
   assert.equal(await stats(),0)
   assert.equal(await page.evaluate(()=>home.sim.held()?.name),'电视遥控器')
   await press('r')
   await tap('飘窗 · 星星吊饰',false)
   assert.equal(await stats(),1)
   await page.evaluate(()=>home.resetHome())
   console.log('灵敏度、分房间灯控、全屋亮度、茶几拿遥控器、星星灯与单击灯具通过')
   const pairs=[
     ['冰箱冷藏门',[1.65,0,-.12]],['冰箱冷冻门',[1.54,0,-.086]],
     ['微波炉门',[1.4,0,-.177]],['洗衣机舱门',[1.64,0,4.298]],
     ['浴室镜门',[3.61,0,-5.24]],['吊柜门 1',[1.435,0,.641]],
     ['鞋柜门 1',[1.67,0,-4.38]],['阳台衣柜门 1',[3.836,0,4.09]],
     ['路由柜右门',[2.586,0,-2.083],'收纳匣 1']
   ]
   for(const [n,at,h] of pairs){
     await page.evaluate(h=>{home.resetHome();if(h)home.api.take(by(h))},h)
     for(const opening of [true,false]){
       await point(n,at)
       await tap(!opening&&n==='阳台衣柜门 1'?'阳台衣柜门 2':n)
       // Fridge meshes rotate over several frames, while other doors animate a child.
       await page.evaluate(()=>frame())
       await page.waitForTimeout(590)
       const result=await page.evaluate(n=>{
         const o=by(n)
         return [o.position.distanceTo(o.initial)>.035,home.sim.held()?.name]
       },n)
       assert.deepEqual(result,[opening,h],n+' '+(opening?'开':'关'))
     }
   }
   await page.evaluate(()=>{home.resetHome();home.api.set({wave:Date.now()})})
   await point('微波炉门',[1.4,0,-.177])
   await tap('微波炉门')
   assert.ok(await page.evaluate(()=>home.stations.microwave.busy()&&!home.api.state.microwaveOpen))
   await page.evaluate(()=>home.resetHome())
   console.log('双击开合 '+pairs.length+' 种门、手持物品无误放及加热锁门通过')
   const item='玻璃水杯'
   await point(item)
   await tap(item,false)
   await click('act .remove')
   assert.deepEqual(await status(item),[false,false,false])
   await click('undo button')
   assert.deepEqual((await status(item)).slice(0,2),[true,true])
   await point(item)
   await page.evaluate(n=>selectName(n),item)
   await click('settings')
   await click('deleteMode')
   await tap(item,false)
   assert.deepEqual(await status(item),[false,false,false])
   await click('finishDelete')
   await press('b')
   await page.locator('#search').fill(item)
   assert.equal(await page.locator('#found').getByRole('button',{name:item,exact:true}).count(),0)
   await click('close')
   await page.evaluate(()=>selectName('双门冰箱'))
   assert.equal(await page.locator('#act .remove').count(),0)
   await page.reload()
   await ready()
   assert.deepEqual(await status(item),[false,false,false])
   await click('settings')
   assert.equal(await dial.inputValue(),'15')
   await click('defaultSpeed')
   assert.equal(await dial.inputValue(),'55')
   await click('deleted .line button')
   await click('close')
   assert.deepEqual((await status(item)).slice(0,2),[true,true])
   await page.evaluate(()=>{
     for(const name of ['浅蓝棉衫','番茄 1','奶白色小圆坐垫']){
       const o=by(name)
       if(!o)throw Error('找不到 '+name)
       selectName(name)
       home.run(home.actions.find(a=>a.label==='删除'))
       home.life.lights.all(false)
       if(o.visible||o.body.isEnabled())throw Error('删除未生效 '+name)
     }
     home.resetHome()
     if(home.api.objects.some(o=>o.removed))throw Error('整屋复位未恢复删除')
   })
   const model=await page.evaluate(()=>{
     const {objects}=home.api
     const parts=objects.filter(o=>/^(衣柜 · |亚麻收纳箱 )/.test(o.name))
     const sliders=objects.filter(o=>o.name.startsWith('阳台衣柜门 '))
     const limit=Math.min(...sliders.map(o=>o.initial.x-o.extent.x/2))
     for(const o of parts){
       if(o.initial.x+o.extent.x/2>limit-.009||o.initial.x-o.extent.x/2<2.018||
          o.initial.z-o.extent.z/2<3.584||o.initial.z+o.extent.z/2>4.696)throw Error('衣物超出衣柜净深或宽度 '+o.name)
     }
     const toys=objects.filter(o=>o.name.startsWith('搁板玩偶 · '))
     for(const o of toys){
       selectName(o.name)
       if(!home.actions.some(a=>a.label==='捏一捏'))throw Error('缺少玩偶动作 '+o.name)
       home.run(home.actions.find(a=>a.label==='删除'))
       if(o.visible||o.body.isEnabled())throw Error('玩偶未删除 '+o.name)
     }
     home.resetHome()
     return [parts.length,toys.filter(o=>o.visible&&o.body.isEnabled()).length]
   })
   assert.deepEqual(model,[24,17])
   console.log('衣柜内 24 件衣物与收纳箱边界、17 个挂件单独删除和恢复通过')
   assert.deepEqual(errors,[])
   console.log('删除、撤销、点选删除、搜索过滤、刷新保留、逐件恢复与整屋还原通过')
 }catch(e){await shoot('controls-failure');console.error(errors);throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

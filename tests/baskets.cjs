// Exercise the actual contents dialog and keyboard, then check the local slots
// in the exported scene. A moved bin and an item already on a drying rail
// must not both claim the same piece of clothing.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
   const page=await browser.newPage({viewport:{width:1160,height:802}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(pathToFileURL(path.resolve('我们的家.html')).href+'#qa')
   await page.waitForFunction(()=>window.home&&document.querySelector('#boot').hidden)
   await page.evaluate(()=>{
     window.by=n=>home.api.objects.find(o=>o.name===n)
     window.act=(n,re)=>{
       home.select(by(n))
       const action=home.actions.find(a=>re.test(a.label))
       if(!action)throw Error(n+' '+re+' '+home.actions.map(a=>a.label))
       home.run(action)
     }
     window.check=(c,t)=>{if(!c)throw Error(t)}
     window.bin=home.api.baskets
   })
   const find=async name=>{
     await page.keyboard.press('b')
     await page.locator('#search').fill(name)
     await page.locator('#found').getByRole('button',{name,exact:true}).click()
   }
   const routes=[
     ['飘窗 · 双耳编织篮','飘窗 · 毛线球 5'],
     ['飘窗 · 帆布袋','飘窗 · 毛线球 1'],
     ['飘窗 · 浅网筐','飘窗 · 包裹 2'],
     ['飘窗 · 敞口方盒','飘窗 · 包裹 16'],
     ['白色折叠洗衣篮','白筐 · 长裤'],
     ['粉色提手脏衣筐','粉筐 · 家居衣'],
     ['角落晾衣笼','待洗彩色衣物 1'],
     ['面盆旁的不锈钢收纳篮','牙刷 粉'],
     ['小格条纹篮','篮中折叠织物'],
     ['搁架 · 透明小盒','搁架 · 蜜桃软包']
   ]
   for(const [i,[name,item]] of routes.entries()){
     await find(name)
     await page.locator('#act button').filter({hasText:/翻找|查看盒内/}).first().click()
     const get=page.getByRole('button',{name:'拿起'+item,exact:true})
     await get.waitFor({state:'visible',timeout:3000})
     if(process.env.HOME_CAPTURE&&[0,6,9].includes(i))await page.screenshot({path:path.join(process.env.HOME_CAPTURE,'basket'+i+'.jpg')})
     await get.click()
     const held=await page.evaluate(([name,item])=>{
       const current=home.sim.held()
       check(!bin.contents(by(name)).includes(current),'重复物品 '+item)
       check(!home.api.objects.some(k=>k!==current&&home.sim.carrying(k)),'意外取走上层 '+item)
       if(item==='待洗彩色衣物 1')check(by('待洗彩色衣物 2').position.distanceTo(current.initial)<.002,'底下的衣服取出后悬空')
       home.select(by(name))
       return current.name
     },[name,item])
     assert.equal(held,item)
     await page.keyboard.press('Space')
     await page.evaluate(([name,item])=>{
       check(!home.sim.held()&&bin.inside(by(item))===by(name),'没放回 '+item)
       for(const k of bin.contents(by(name)))check(k.position.distanceTo(k.initial)<.001,'没有复原 '+k.name)
     },[name,item])
   }
   await page.evaluate(()=>{
     const basket=by('角落晾衣笼')
     const item=by('待洗彩色衣物 3')
     home.go(0)
     act(item.name,/^拿起$/)
     act('滚筒洗衣机',/^开门$/)
     act('滚筒洗衣机',/^放入/)
     check(!item.visible&&bin.contents(basket).length===7,'送洗后仍在筐里')
     act(basket.name,/^拿起$/)
     check(!home.sim.carrying(item)&&home.sim.carrying(by('待洗彩色衣物 7')),'整筐移动时带错衣物')
     home.sim.rotate(Math.PI/2)
     home.player(.016,1)
     home.release(false,home.root.clone().set(2.58,0,-1.68))
     check(!home.sim.held()&&bin.contents(basket).length===7,'搬筐后丢失内容')
     act('滚筒洗衣机',/^取出并放回原位$/)
     check(item.visible&&bin.contents(basket).length===8,'洗衣机整批取出时未返回搬动后的筐')
     for(const k of bin.contents(basket)){
       const at=k.initial.clone().sub(basket.initial).applyQuaternion(basket.quaternion).add(basket.position)
       check(k.position.distanceTo(at)<.001,'移动后格位偏移 '+k.name)
     }
     act(basket.name,/^归位$/)
     check(bin.contents(basket).every(k=>k.position.distanceTo(k.initial)<.001),'归位丢失')
   })
   assert.deepEqual(errors,[])
   console.log('10 个容器翻找、单件取还、下层衣物抽出、整筐旋转搬动、取衣放回和归位通过')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

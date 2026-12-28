// 只使用本机回环地址。无需外网、真实照片或打开系统浏览器。
const {chromium}=require('playwright-core')
const {start}=require('../server.cjs')
const assert=require('node:assert/strict')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
async function run(){
 const server=await start({directory:root,localOnly:true,port:0})
 let browser
 const errors=[]
 try{
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
  async function enter(){
   const page=await browser.newPage({viewport:{width:750,height:490}})
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(server.url+'#qa')
   await page.waitForFunction(()=>window.home&&document.getElementById('boot').hidden)
   return page
  }
  const a=await enter(),b=await enter()
  await a.waitForFunction(()=>home.peers.size===1)
  await b.setViewportSize({width:320,height:568})
  assert.deepEqual(await b.evaluate(()=>['invite','dress','things','home-menu'].filter(id=>{
    const el=document.getElementById(id),r=el.getBoundingClientRect()
    return !r.width||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  })),[])
  assert.equal(await b.locator('#market:visible,#drill:visible,#recycle:visible').count(),0)
  await b.click('#invite')
  assert.equal(await b.textContent('#modal-title'),'本机房间')
  assert.match(await b.textContent('#room-status'),/2 人。当前仅限本机连接/)
  assert.equal(await b.locator('#link,#copy').count(),0)
  await b.fill('#nickname','窗边旅人')
  await a.waitForFunction(()=>[...home.peers.values()].some(peer=>peer.pkt.name==='窗边旅人'))
  await b.click('#close')
  await b.setViewportSize({width:750,height:490})
  const count=await a.evaluate(()=>home.api.objects.filter(o=>o.userData.kg>0).length)
  assert.ok(count>=425)
  await a.evaluate(()=>{
    const find=n=>home.api.objects.find(o=>o.name===n)
    const action=(name,label)=>{
      home.select(find(name))
      const act=home.actions.find(a=>a.label.includes(label))
      if(!act)throw Error('缺少动作 '+name+' '+label)
      home.run(act)
    }
    action('白色工作转椅','坐下')
    home.turnSeat(.51)
    home.stand()
    action('床头柜 · 上抽屉','拉开')
    action('吊柜门 3','打开')
    action('电视遥控器','开启')
    action('电视遥控器','打开星星灯')
    action('奶白色小圆坐垫','删除')
    action('客厅 · 六臂卷草铜吊灯','切换夜晚')
    action('电视边柜抽屉 1','拉开')
    action('团起的奶茶色棉被','叠好被子')
    action('冰箱冷藏门','开冰箱')
    action('番茄 1','拿起')
    home.go(4)
    action('木柄深炒锅','放入')
    action('木柄深炒锅','点火')
  })
  await b.waitForFunction(()=>home.life.lights.star.on()&&home.api.objects.find(o=>o.name==='奶白色小圆坐垫').removed)
  await b.waitForFunction(()=>home.api.state.fridgeOpen&&home.api.state.tv&&home.api.state.wok?.foods?.length===1&&home.api.state.night&&
    home.api.objects.find(o=>o.name==='团起的奶茶色棉被').extent.y<.15&&
    home.api.objects.find(o=>o.name==='电视柜 · 充电线收纳盘').position.z<-.5)
  await a.evaluate(()=>{
    home.go(2);home.select(home.api.objects.find(o=>o.name.includes('小黄鸭')))
    home.run(home.actions.find(a=>a.label==='拿起'));home.go(0)
  })
  await b.waitForFunction(()=>home.api.objects.find(o=>o.name.includes('小黄鸭')).position.z<0)
  await a.evaluate(()=>home.release(true))
  await b.waitForFunction(()=>home.api.objects.find(o=>o.name.includes('小黄鸭')).position.x>3.27)
  await a.evaluate(()=>home.resetHome())
  await b.waitForFunction(()=>!home.api.state.tv&&!home.api.state.fridgeOpen&&!home.life.lights.star.on()&&home.api.objects.find(o=>o.name==='奶白色小圆坐垫').visible)
  await b.evaluate(()=>home.go(7))
  await b.click('#dress')
  await b.locator('home-avatar-editor .save').click()
  await b.waitForFunction(()=>home.third===true)
  assert.deepEqual(errors,[])
  console.log('双客户端烟测通过，可移动物件 '+count+' 件')
 }finally{try{await browser?.close()}finally{server.close()}}
}
run().catch(err=>{console.error(err);process.exitCode=1})

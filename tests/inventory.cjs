// Every registered prop must survive pickup and reset. Test mechanisms separately
// so one door cannot mask another. Run against the freshly bundled local page.
const {chromium}=require('playwright-core')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
  const page=await browser.newPage({viewport:{width:900,height:600}})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(path.resolve('我们的家.html')).href+'#qa')
  await page.waitForFunction(()=>window.home&&document.querySelector('#boot').hidden)
  const result=await page.evaluate(()=>{
    const {objects,state,held}=home.api
    const verify=(v,o,why)=>{if(!v)throw Error(o.name+' '+why)}
    const choose=(o,re)=>{
      home.select(o)
      const item=home.actions.find(a=>re.test(a.label))
      verify(item,o,'无此动作 '+re+' '+home.actions.map(a=>a.label).join(' '))
      home.run(item)
    }
    const panels=objects.filter(o=>o.userData.joint||/^(鞋柜门 |玄关顶柜门 |水槽柜门 |灶柜门 |吊柜门 |转角窄柜门|床头柜 · .抽屉|.层抽屉)/.test(o.name))
    for(const o of panels){
      const alreadyOpen=['厨房玻璃门','唱机透明防尘盖','紫色纸箱盖'].includes(o.name)
      choose(o,alreadyOpen?/^关上/:/^(打开|开柜门|开门|拉开|移开桶|关邻门)/)
      verify(o.position.distanceTo(o.initial)>.04,o,'打开后未移动')
      choose(o,alreadyOpen?/^打开/:/^(关上|关柜门|关门|推回)/)
      if(o.name!=='水槽柜门 1')verify(o.position.distanceTo(o.initial)<.001,o,'关上后偏移')
    }
    home.resetHome()
    const fridge=objects.find(o=>o.name==='冰箱冷藏门')
    const lower=objects.find(o=>o.name==='冰箱冷冻门')
    const bag=objects.find(o=>o.name==='冷冻食品袋 1')
    choose(bag,/^拿起$/)
    verify(!held(),bag,'未开冷冻门就能拿出')
    choose(lower,/打开/)
    choose(fridge,/开冰箱/)
    home.stations.tick(.15,1)
    verify(Math.abs(fridge.quaternion.y-Math.SQRT1_2)<1e-5&&fridge.position.distanceTo(fridge.body.translation())<1e-5,fridge,'动画覆盖了门的刚体姿态')
    verify(fridge.children[0].position.length()>.01,fridge,'门板没有绕轴过渡')
    home.stations.tick(.6,1)
    verify(fridge.children[0].position.length()<1e-5,fridge,'门板动画未回到局部原点')
    const props=objects.filter(o=>o.userData.kg>0)
    for(const o of objects){
      verify(o.userData.label===o.name&&objects[o.userData.id]===o,o,'名称或编号错位')
      verify(o.extent.toArray().every(v=>Number.isFinite(v)&&v>=0),o,'尺寸异常')
      verify(o.userData.shapes.flat(2).every(Number.isFinite),o,'碰撞异常')
    }
    let checked=0
    for(const o of props){
      if(!o.visible)continue
      if(home.stations.frozen(o)&&!state[home.fixtures.panels.get(lower).key])choose(lower,/打开/)
      if(home.stations.insideFridge(o)&&!state.fridgeOpen){choose(fridge,/开冰箱/);home.stations.tick(.6,1)}
      if(home.stations.microwave.inside(o)&&!state.microwaveOpen)choose(home.stations.microwave.door,/打开/)
      // A door bin or magnet returns to the swung door while it is open.
      const expected=(/门架 · |磁贴/.test(o.name)&&state.fridgeOpen)
        ?o.initial.clone().sub(fridge.initial).applyQuaternion(fridge.quaternion).add(fridge.position):o.initial
      choose(o,/^拿起$/)
      verify(held()===o,o,'抓取失败')
      if(o.name==='筷筒'){
        const tools=objects.filter(k=>/^(竹筷 |木饭勺$)/.test(k.name))
        verify(tools.length===9&&tools.every(k=>home.sim.carrying(k)),o,'搬走筷筒时餐具悬空')
      }
      const local=o.position.clone().sub(home.root).applyAxisAngle({x:0,y:1,z:0},-home.yaw)
      verify(local.z<-.26,o,'物体过于贴近身体')
      verify(o.position.toArray().every(Number.isFinite),o,'非有限位置')
      verify(o.body&&!o.body.isEnabled(),o,'持有时碰撞体还在')
      choose(o,/^归位$/)
      verify(!held()&&o.body.isEnabled()&&o.position.distanceTo(expected)<.001,o,'无法归位')
      checked++
    }
    home.resetHome()
    // All food in the main compartment rests on a shelf, an egg cup or a door bin.
    const tray=objects.find(o=>o.name==='鸡蛋托')
    const eggs=objects.filter(o=>o.name.startsWith('鸡蛋 '))
    for(const o of objects){
      const levels=home.stations.frozen(o)?[.092,.3]:home.stations.insideFridge(o)&&!eggs.includes(o)?
        (o.name.startsWith('门架 · ')?[.5885,1.1255]:[.553,.78,1.048,1.323]):[]
      if(levels.length)verify(levels.some(z=>Math.abs(o.initial.y-o.extent.y*.5-z)<.0016),o,'食材没有贴住层板')
    }
    home.stations.openFridge()
    home.go(8)
    choose(tray,/^拿起$/)
    home.sim.rotate(Math.PI/2)
    home.player(.015,2)
    verify(eggs.every(o=>home.sim.carrying(o)),tray,'未带上鸡蛋')
    home.go(0)
    home.release(false,home.root.clone().set(2.58,0,-1.68))
    const match=o=>o.position.distanceTo(o.initial.clone().sub(tray.initial).applyQuaternion(tray.quaternion).add(tray.position))<.001
    verify(!held()&&eggs.every(match),tray,'放下整托时鸡蛋偏移')
    choose(eggs[1],/^拿起$/)
    verify(held()===eggs[1]&&!home.sim.carrying(tray),tray,'拿一颗却拿走了蛋托')
    choose(tray,/^放回蛋托$/)
    verify(!held()&&eggs.every(match),tray,'放回单颗时错位')
    choose(tray,/^拿起$/)
    choose(fridge,/^放回冷藏室$/)
    verify(!held()&&tray.position.distanceTo(tray.initial)<.001&&eggs.every(match),tray,'整托未放回')
    const tea=objects.find(o=>o.name==='门架 · 柠檬茶')
    choose(tea,/^拿起$/)
    choose(fridge,/^放回门架$/)
    choose(fridge,/^关冰箱$/)
    home.stations.tick(.6,2)
    verify(tea.position.distanceTo(tea.initial)<.001,tea,'放回后关门未随动')
    choose(lower,/打开/)
    choose(bag,/^拿起$/)
    choose(lower,/^放回冷冻室$/)
    verify(!held()&&bag.position.distanceTo(bag.initial)<.001,bag,'冻品未放回')
    home.resetHome()
    return {total:objects.length,panels:panels.length,checked,skipped:props.filter(o=>!o.visible).map(o=>o.name)}
  })
  await page.evaluate(()=>{
    home.go(8)
    home.stations.openFridge()
    home.look(home.api.objects.find(o=>o.name==='番茄 2').position)
    home.select(null)
  })
  await page.waitForFunction(()=>home.center()?.name==='番茄 2')
  await page.keyboard.press('Space')
  await page.locator('#target').filter({hasText:'空格放回冷藏室'}).waitFor({timeout:3200})
  await page.keyboard.press('Space')
  assert.ok(await page.evaluate(()=>{
    const o=home.api.objects.find(o=>o.name==='番茄 2')
    return !home.sim.held()&&o.position.distanceTo(o.initial)<.001
  }))
  console.log('冷藏和冷冻层支撑、整托取蛋、放回单颗、门架回位、关门随动和空格放回番茄通过')
  assert.deepEqual(errors,[])
  console.log(result)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

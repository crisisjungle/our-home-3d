// Verify the new hinges, attachments, fabric and access paths on the offline page.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const path=require('node:path')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL(path.resolve('我们的家.html')).href+'#qa')
    await page.waitForFunction(()=>window.home&&document.querySelector('#boot').hidden)
    const result=await page.evaluate(()=>{
      const {api,sim,root,fixtures,life}=home
      const by=n=>api.objects.find(o=>o.name===n)
      function check(value,why){if(!value)throw Error(why)}
      function act(n,label){
        const item=by(n)
        check(item,n+' 不存在')
        home.select(item)
        const a=home.actions.find(k=>k.label.includes(label))
        check(a,n+' 缺少'+label+' '+home.actions.map(k=>k.label))
        home.run(a)
        fixtures.tick(.6)
        sim.tick(.02,1)
      }
      const offset=n=>by(n).position.distanceTo(by(n).initial)
      for(const [door,name] of [['卧室房门','门背 · 棕色风衣'],['洗漱台高柜门','粉色兔子挂件']]){
        const item=by(name)
        act(door,'打开')
        const swung=item.position.clone()
        check(offset(name)>.05&&item.quaternion.angleTo(by(door).quaternion)<.001,name+' 没有随门转动')
        act(name,'拿起')
        const carried=item.position.clone()
        act(door,'关上')
        check(sim.held()===item&&carried.distanceTo(item.position)<.001,name+' 被门带走')
        act(name,'挂回原处')
        check(!sim.held()&&offset(name)<.001,name+' 不能挂回')
        act(door,'打开')
        if(name.includes('风衣')){
          act(name,'叠好衣物')
          act(name,'恢复原样')
        }
        check(swung.distanceTo(item.position)<.001,name+' 挂回到错误位置')
        act(door,'关上')
      }
      const panel=by('浴室镜门')
      act(panel.name,'照镜子')
      const mirror=panel.getObjectByProperty('isReflector',true)
      check(mirror,'镜面未随门安装')
      const closed=mirror.getWorldPosition(root.clone())
      // The mirror is mounted 2 mm in front of its backing. At wide angles,
      // including that backing in the reflected pass obscures the whole image.
      const initialFov=api.camera.fov
      for(const [x,z,fov] of [[3.61,5.33,90],[3.82,5.12,78],[3.4,5.06,67]]){
        root.set(x,0,-z)
        home.look(root.clone().set(3.65,1.09,-3.97))
        api.camera.fov=fov
        api.camera.updateProjectionMatrix()
        home.player(.016,1)
        home.bath.tick(.016,1)
        api.studio.draw()
        check(mirror.visible,'镜面提前消失')
        for(const dx of [-.36,.36])for(const dy of [-.31,.31]){
          const backing=mirror.localToWorld(root.clone().set(dx,dy,-.002))
          const front=mirror.localToWorld(root.clone().set(dx,dy,.01))
          check(backing.project(mirror.camera).z < -1,'镜背遮住了倒影 '+[x,z,fov])
          check(front.project(mirror.camera).z > -1,'镜子前面的物品未参与反射')
        }
      }
      api.camera.fov=initialFov
      api.camera.updateProjectionMatrix()
      home.go(0)
      act(panel.name,'打开')
      const swing=mirror.getWorldPosition(root.clone())
      check(swing.distanceTo(closed)>.4,'反射面没有跟着门转动')
      check(offset('镜柜 · 棉签罐')<.001,'开门带走了柜内物')
      act('镜柜 · 牙线盒','拿起')
      act(panel.name,'关上')
      check(sim.held()===by('镜柜 · 牙线盒'),'关门后物品被带走')
      check(mirror.getWorldPosition(root.clone()).distanceTo(closed)<.001,'合拢后镜面错位')
      act('镜柜 · 牙线盒','归位')
      act(panel.name,'关掉镜面反射')
      function cross(x,z,steps){
        const v=root.clone().set(x,0,z)
        for(let i=0;i<steps;i++)sim.walk(v,0,.026)
        return v.z
      }
      const screen=cross(1.29,3.12,44)
      act('纱门','打开')
      const glass=cross(1.29,3.12,44)
      act('阳台玻璃门','打开')
      const balcony=cross(1.29,3.12,44)
      check(screen<3.68&&glass>screen+.1&&glass<3.827&&balcony>4.1,'阳台门通行错误 '+[screen,glass,balcony])
      const blocked=cross(2.56,-.42,39)
      act('卧室房门','打开')
      const passed=cross(2.56,-.42,39)
      check(blocked<.091&&passed>.51,'卧室门通行错误 '+[blocked,passed])
      for(const n of ['入户门白纱帘','阳台 · 靠边柜侧帘']){
        const axis=n.startsWith('入户')?'x':'z'
        const w=by(n).extent[axis]
        act(n,'拉开')
        check(by(n).extent[axis]<w*.3&&offset(n)>.35,n+' 收褶失败')
        act(n,'拉回')
        check(offset(n)<.001&&Math.abs(by(n).extent[axis]-w)<.001,n+' 未回原位')
      }
      act('唱机透明防尘盖','关上')
      const lid=by('唱机透明防尘盖')
      check(lid.position.y>.66&&lid.position.y<.71&&Math.abs(lid.position.x-4.477)<.018,'防尘盖未合拢 '+lid.position.toArray())
      act('黑胶唱片','拿起')
      check(offset(lid.name)<.001,'拿唱片前没有打开盖子')
      act('黑胶唱片','归位')
      act('紫色开口纸箱','关上')
      check(Math.abs(by('紫色纸箱盖').position.y-1.319)<.01,'纸箱合盖错误')
      act('紫色纸箱盖','打开')
      const linen=by('矮柜 · 垂边小桌巾')
      act(linen.name,'掀起')
      check(linen.body.numColliders()===1,'桌巾没有掀起')
      act(linen.name,'垂下')
      act('窗边矮柜门 2','打开')
      check(linen.body.numColliders()===1,'桌巾挡住书')
      act('窗边矮柜门 2','关上')
      check(linen.body.numColliders()===2,'桌巾没有恢复')
      act('路由柜 · 黑色小风扇','开启')
      const fan=by('路由柜 · 黑色小风扇').children.at(-1)
      const angle=fan.rotation.z
      life.tick(.05,2)
      check(fan.rotation.z!==angle,'扇叶未转动')
      act('路由柜 · 黑色小风扇','关闭')
      act('沙发 · 羊羔绒毯','拿起')
      check(offset('沙发 · 灰黑外套')>.25&&!sim.carrying(by('沙发 · 灰黑外套')),'外套未移开')
      act('沙发 · 羊羔绒毯','归位')
      act('挂包 2','拿起')
      act('挂包 2','挂回衣帽架')
      check(offset('挂包 2')<.001&&!sim.held(),'挂包没有回架')
      act('飘窗 · 双耳编织篮','拿起')
      check(sim.carrying(by('飘窗 · 毛线球 5'))&&!sim.carrying(by('飘窗 · 毛线球 1')),'提篮带错东西')
      act('飘窗 · 双耳编织篮','归位')
      return {screen,glass,balcony,blocked,passed}
    })
    assert.deepEqual(errors,[])
    console.log('门、镜柜反射与收纳、挂件、帘子、翻盖、桌巾、风扇、沙发外套、挂包和提篮通过',result)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

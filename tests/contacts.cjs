// 直接使用本地 GLB、Rapier 和商城模板，无需打包或浏览器。
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {resolve}=require('node:path')
async function run(){
  const T=await import('three')
  const {default:R}=await import('@dimforge/rapier3d-compat')
  const {makeWorld}=await import('../web/physics.js')
  const {attachColliders,materialFor,isLoose,colliderBottom}=await import('../web/contacts.js')
  const {catalog,makeProp}=await import('../web/goods-models.js')
  const file=readFileSync(resolve(__dirname,'../我们的家.glb'))
  const {nodes}=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString())
  const objects=nodes.map(({extras,translation})=>{
    const o=new T.Group()
    o.userData=extras;o.name=extras.label;o.position.fromArray(translation)
    o.initial=o.position.clone();o.original=o.quaternion.clone()
    o.extent=new T.Vector3(...(extras.shapes[0]?.[1]||[0,0,0]))
    return o
  })
  const sim=await makeWorld(objects,()=>{},()=>{})
  const by=name=>objects.find(o=>o.name===name)
  const close=(a,b,n)=>assert.ok(Math.abs(a-b)<.0001,n+' '+a+' ≠ '+b)
  try{
    const movable=objects.filter(o=>o.userData.kg>0)
    for(const o of movable){
      if(!o.userData.shapes.length)continue
      close(o.body.mass(),o.userData.kg,o.name)
      assert.ok(Number.isFinite(colliderBottom(o.body)),o.name)
      for(let i=0;i<o.body.numColliders();i++){
        const c=o.body.collider(i)
        assert.ok(c.friction()>0&&c.friction()<=1&&c.restitution()>=0&&c.restitution()<1,o.name)
      }
    }
    for(const product of catalog){
      const o=makeProp(product,{name:'玻璃水杯',color:product.colors[0],cm:product.cm})
      sim.register(o)
      close(o.body.mass(),o.userData.kg,product.key)
      assert.notEqual(materialFor(o).label,'玻璃','用户改名不能覆盖模板物性')
      sim.suspend(o)
    }
    const cup=by('玻璃水杯'),bottle=by('深色玻璃瓶')
    assert.equal(cup.body.collider(0).shape.type,R.ShapeType.Cylinder)
    const heater=by('白色移动暖气片')
    assert.equal(heater.body.numColliders(),5)
    assert.equal(materialFor(heater,sim.world.getCollider(heater.body.collider(0).handle)).label,'金属')
    assert.equal(materialFor(heater,heater.body.collider(1)).label,'脚轮')
    assert.ok(by('不锈钢小碗').body.numColliders()>8)
    assert.ok(by('木柄深炒锅').body.localCom().x<-.04,'重心应靠近锅体')
    assert.equal(isLoose(by('床头柜 · 上抽屉')),false)
    const cart=by('橄榄绿折叠拖车')
    close(colliderBottom(cart.body),0,'拖车脚轮着地')
    const wheels=Array.from({length:cart.body.numColliders()},(_,i)=>cart.body.collider(i))
      .filter(c=>c.shape.type===R.ShapeType.Cylinder&&materialFor(cart,c).label==='脚轮')
    assert.equal(wheels.length,4)
    for(const [a,b] of [['橄榄绿折叠拖车','白色玄关鞋柜'],['橄榄绿折叠拖车','鞋柜门 1'],
      ['长柄漏勺','白色电饭煲'],['矮柜 · 垂边小桌巾','阅读区 · 低矮白脚踏'],
      ['圆镜','绿白纸巾包'],['筷筒','木饭勺'],['筷筒','竹筷 2']]){
      const u=by(a).body,w=by(b).body
      for(let i=0;i<u.numColliders();i++)for(let j=0;j<w.numColliders();j++){
        const c=u.collider(i).contactCollider(w.collider(j),0)
        assert.ok(!c||c.distance>=-.0025,a+' 与 '+b+' 初始穿插')
      }
    }
    // 日常的摆放、释放和快速碰撞。旋转后的杯子按实际圆柱外壁落地。
    const v=(x,y,z)=>new T.Vector3(x,y,z)
    const table=by('白色小圆茶几'),lamp=by('飘窗落地灯')
    for(const name of ['云朵脚凳','白色小圆茶几','黄色圆凳','阅读区 · 低矮白脚踏']){
      const {x,z}=by(name).position
      assert.equal(sim.canStand(x,z),false,name+' 不应被跨穿')
    }
    assert.equal(table.body.numColliders(),4)
    const under=v(table.position.x,.013,table.position.z)
    sim.move(cup,under.clone().add(v(0,.09,0)))
    sim.grasp(cup,[],0)
    assert.ok(sim.canPlace(under),'三脚之间要能容纳杯子')
    const leg=table.body.collider(0).translation(),onLeg=v(leg.x,.013,leg.z)
    assert.ok(!sim.canPlace(onLeg),'杯子不能与桌脚穿插')
    sim.move(table,v(2.2,.17,-1.45))
    assert.ok(sim.canPlace(onLeg),'搬走茶几后的空间应立即可用')
    sim.move(table,table.initial)
    assert.ok(!sim.canPlace(onLeg),'归位后不能继续使用旧位置')
    sim.release(null,true)
    sim.move(cup,cup.initial,cup.original)
    assert.equal(lamp.body.numColliders(),5)
    assert.equal(materialFor(lamp,lamp.body.collider(3)).label,'纺织物')
    sim.grasp(lamp,[],0)
    sim.rotate(.83)
    sim.follow(v(2.3,1.5,-1),.48,1,1)
    const base=v(2.45,0,-1.31)
    assert.ok(sim.canPlace(base),'落地灯旋转后能立在空地上')
    sim.place(base)
    sim.tick(0,0)
    close(colliderBottom(lamp.body),.001,'灯座贴地')
    const foot=lamp.body.collider(0).translation()
    close(foot.x,base.x,'旋转后灯座中心 X')
    close(foot.z,base.z,'旋转后灯座中心 Z')
    const shade=lamp.body.collider(3).translation()
    const belowShade=v(shade.x,0,shade.z)
    sim.move(cup,belowShade.clone().add(v(0,.09,0)))
    sim.grasp(cup,[],0)
    assert.ok(sim.canPlace(belowShade),'灯罩底下保留空隙')
    assert.ok(!sim.canPlace(v(shade.x,shade.y,shade.z)),'不能穿过偏心灯罩')
    sim.release(null,true)
    sim.move(lamp,lamp.initial,lamp.original)
    console.log('小腿避障、复合体之间的间隙、实时占用、偏心灯座与灯罩通过')
    sim.grasp(cup,[],0)
    cup.quaternion.setFromAxisAngle(v(0,0,1),Math.PI/2)
    sim.place(v(2.5,0,-1.2));sim.tick(1/60,0)
    close(colliderBottom(cup.body),.001,'放置间隙')
    sim.move(cup,v(2.2,.18,-1.2),cup.original)
    sim.move(bottle,v(2.5,.13,-1.2))
    sim.grasp(cup,[],0)
    sim.release(v(1,0,0),false,.38)
    const initial=cup.body.linvel().x
    for(let i=0;i<10;i++)sim.tick(1/90,i/90)
    assert.ok(bottle.body.isDynamic()&&bottle.position.x>2.51,'击中应唤醒静置瓶子')
    assert.ok(cup.body.linvel().x<initial,'投掷物应损失部分动量')
    assert.ok(cup.body.linvel().x+bottle.body.linvel().x<=initial*1.05,'等质量物体不能凭空复制动量')
    console.log('GLB 质量、碰撞体、模板材质、旋转摆放和碰撞传递通过')
  }finally{sim.world.free()}

  // 相同几何、相同质量的低矮试块，在 0.38 g 水平加速度下比较不同接触对。
  function slide(surface,name){
    const world=new R.World({x:0,y:-9.81,z:0})
    world.timestep=1/90
    function block(name,y,width,kg){
      const b=world.createRigidBody((kg?R.RigidBodyDesc.dynamic():R.RigidBodyDesc.fixed()).setTranslation(0,y,0))
      attachColliders(world,b,{name,userData:{kg,shapes:[[[0,0,0],[width,.05,width],[0,0,0,1]]]}})
      return b
    }
    try{
      block(surface,-.025,5,0)
      const b=block(name,.026,.15,.5)
      for(let i=0;i<20;i++)world.step()
      world.gravity={x:9.81*.38,y:-9.81,z:0}
      for(let i=0;i<45;i++)world.step()
      return b.translation().x
    }finally{world.free()}
  }
  const glass=slide('木地板','手机')
  assert.ok(glass>.06&&glass<.10,'玻璃与木材的等效摩擦约 0.315，0.5 s 位移约 8 cm')
  assert.ok(slide('木地板','橄榄绿折叠拖车')>glass*3)
  assert.ok(Math.abs(slide('木地板','云朵脚凳'))<.002)
  assert.ok(Math.abs(slide('黑色桌垫','手机'))<.002)
  console.log('同形试块的木地板滑移、脚轮和防滑软垫摩擦通过')
}
run().catch(e=>{console.error(e);process.exitCode=1})

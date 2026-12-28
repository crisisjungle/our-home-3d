// Node 22：复用项目实际碰撞体与物件数据，不依赖浏览器速度或重打包后的 HTML。
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {resolve}=require('node:path')

async function run(){
  const T=await import('three')
  const {makeWorld}=await import('../web/physics.js')
  const {createQuake}=await import('../web/quake.js')
  const file=readFileSync(resolve(__dirname,'../我们的家.glb'))
  const {nodes}=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString())
  const objects=nodes.map(({extras,translation})=>{
    const o=new T.Group()
    o.name=extras.label
    o.userData=extras
    o.position.fromArray(translation)
    o.initial=o.position.clone()
    o.original=o.quaternion.clone()
    o.extent=new T.Vector3(...(extras.shapes[0]?.[1]||[0,0,0]))
    return o
  })
  const sim=await makeWorld(objects,()=>assert.fail('演练不能对联机发送位置'),()=>{})
  const {hz}=await import('../web/ground-motion.js')
  const setup={sim,objects,studio:{shadow(){}}}
  const quake=createQuake(setup)
  const by=name=>objects.find(o=>o.name===name)
  const state=()=>objects.map(o=>[...o.position.toArray(),...o.quaternion.toArray()])
  const before=state()
  function perform(magnitude,distance,residual=0,dt=1/30){
    const duration=5
    assert.ok(quake.start({magnitude,distance,duration,residual}))
    let peak=0,swing=0
    const lamp=by('客厅 · 六臂卷草铜吊灯'),pivot=new T.Vector3(0,.349,0)
    const anchor=lamp.initial.clone().add(pivot)
    for(let i=0;i<=Math.ceil(duration/dt)&&quake.active;i++){
      quake.tick(dt)
      peak=Math.max(peak,quake.shake)
      const offset=pivot.clone().applyQuaternion(lamp.quaternion)
      swing=Math.max(swing,offset.angleTo(pivot))
      assert.ok(offset.add(lamp.position).distanceTo(anchor)<.003,'铜吊灯不应脱离天花板')
    }
    if(magnitude>=6.5&&distance<=5)assert.ok(swing>.02,'吊灯应绕锚点摆动')
    assert.equal(quake.active,false)
    assert.equal(quake.elapsed,duration)
    assert.equal(quake.progress,1)
    assert.equal(quake.shake,0)
    assert.ok(peak>0)
    const result=quake.result
    assert.ok(result.total>=210)
    assert.deepEqual(result.skipped,[])
    assert.ok(result.impacts.every(c=>Number.isFinite(c.speed)&&c.speed>=.5&&c.material&&c.otherMaterial))
    assert.ok(result.changes.every(c=>c.material&&c.kg>0))
    assert.equal(result.moved,result.names.length)
    assert.ok(result.changes.every(c=>Number.isFinite(c.distance)))
    assert.ok(!result.names.some(n=>/抽屉|柜门|挂画|挂钩|门框|吊灯/.test(n)))
    assert.equal(state().filter((arr,i)=>arr.some((v,k)=>v!==before[i][k])).length,result.moved)
    quake.restore()
    assert.equal(quake.result,null)
    assert.deepEqual(state(),before)
    sim.tick(1/60,0)
    return result
  }
  try{
    const control=createQuake({...setup,generate:({duration})=>{
      const zero=new Float64Array(hz*duration)
      return {x:zero,y:zero,z:zero}
    }})
    control.start({duration:15})
    control.tick(15)
    assert.deepEqual(control.result.names,[],'纯重力不应出现误位移')
    assert.deepEqual(control.result.impacts,[])
    control.restore()
    assert.deepEqual(state(),before)
    const cases=[perform(3,5),perform(5,5),perform(6.5,5),perform(7,5),perform(7,100),perform(8,0,1)]
    assert.equal(cases[0].moved,0)
    assert.equal(cases[1].fallen,0)
    assert.ok(cases[2].moved>cases[1].moved&&cases[2].names.includes('白色工作转椅'))
    assert.ok(cases[3].moved>cases[4].moved)
    const strong=cases.at(-1)
    assert.ok(strong.fallen>=20&&strong.tilted>=10)
    assert.ok(strong.impacts.some(c=>/地面|地板/.test(c.other)))
    assert.ok(strong.impacts.some(c=>c.material==='玻璃'&&c.otherMaterial==='木材'))
    assert.ok(new Set(strong.changes.map(c=>c.zone)).size>=5)
    assert.deepEqual(perform(7,5,0,1/60),cases[3],'渲染帧率不能改变结果')
    const cup=by('玻璃水杯'),shelf=by('三层展示搁架')
    sim.move(cup,by('床头柜 · 玻璃水杯').position,cup.original,true)
    assert.ok(quake.start({magnitude:3,duration:5}))
    assert.ok(quake.stop().skipped.includes(cup.name),'预先穿插的杯子不能被弹飞')
    quake.restore()
    sim.move(cup,new T.Vector3(2.75,1.2,-1.36),cup.original,true)
    assert.ok(quake.start({magnitude:5,duration:5}))
    quake.tick(5)
    assert.ok(quake.result.skipped.includes(cup.name),'悬空的杯子应保持原位')
    quake.restore()
    sim.move(cup,new T.Vector3(2.75,.078,-1.36),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.42),true)
    const modified=state()
    assert.ok(quake.start({magnitude:7.8,distance:0,residual:1,duration:10}))
    assert.equal(quake.start({magnitude:6}),false)
    quake.tick(2.2)
    assert.ok(cup.position.distanceTo(new T.Vector3(...modified[cup.userData.id]))>.01)
    assert.ok(shelf.position.equals(shelf.initial))
    const halted=quake.stop()
    assert.equal(quake.active,false)
    assert.ok(halted.elapsed<10&&halted.moved>0)
    assert.equal(quake.stop(),halted)
    assert.ok(quake.start({magnitude:7,duration:10}))
    quake.tick(.8)
    quake.restore()
    assert.deepEqual(state(),modified)
    assert.ok(cup.position.distanceTo(cup.body.translation())<1e-6)
    assert.ok(sim.grasp(cup,[],0))
    assert.equal(quake.start({magnitude:6,duration:5}),false)
    console.table(cases.map(({profile:s,total,moved,fallen,tilted,impacts})=>({
      Mw:s.magnitude,km:s.distance,residual:s.residual,PGA:s.pga.toFixed(3),MMI:s.mmi,total,moved,fallen,tilted,pairs:impacts.length
    })))
    console.log('静稳、震级距离、碰撞记录、跨帧率复现、提前终止、震前布置恢复和手持互斥通过')
  }finally{sim.world.free()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

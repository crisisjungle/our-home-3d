import * as T from 'three'
import {p} from './studio.js'

export const microwaveTime=10

// The plate stays a scene object. A physical tray position is shared by the
// selection, animation and door checks, even if the appliance has been moved.
export function setupMicrowave(api,{by,fx,shape,initAt,steam,mist,servings}){
  const {state,sim,toast,set,move}=api
  const oven=by('奶油白微波炉'),door=by('微波炉门'),plate=by('微波炉 · 早餐小碟')
  const dishes=[plate,...servings.map(d=>by(d.label))]
  const serve=o=>servings.find(d=>d.label===o?.name)
  const table=p(.371,.258,1.697).sub(oven.initial)
  const at=o=>{
    const v=table.clone()
    v.y+=o.extent.y/2+.0005
    return v.applyQuaternion(oven.quaternion).add(oven.position)
  }
  const open=()=>!!state.microwaveOpen
  const busy=()=>!!state.wave&&Date.now()-state.wave<microwaveTime*1000
  const inside=o=>dishes.includes(o)&&o.visible&&!sim.carrying(o)&&o.position.distanceToSquared(at(o))<.0036
  const load=()=>dishes.find(inside)
  const hasFood=o=>o===plate?!state.breakfastEaten:!!state[serve(o)?.key]?.foods?.length
  const target=o=>o===oven||o===door||inside(o)
  const top=by('红色包装盒'),roll=by('微波炉顶白色卷筒')
  const family=()=>[door,load(),top,roll].filter(k=>k&&!sim.carrying(k)&&(k===door||inside(k)||
    k.position.distanceTo(k.initial.clone().sub(oven.initial).applyQuaternion(oven.quaternion).add(oven.position))<.04))
  const bulb=fx(oven,new T.PointLight(0xffcb7a,0,.417,1.7),p(.4,.371,1.898).sub(oven.initial))
  const led=shape(oven,new T.BoxGeometry(.004,.03,.012),0x93f4bb,p(.581,.483,1.883).sub(oven.initial),true)
  let glass
  door.traverse(m=>{
    if(!m.isMesh||m.material.name!=='glass')return
    glass=m.material=new T.MeshBasicMaterial({
      name:'glass',color:0x0c1015,transparent:true,opacity:.935,side:T.DoubleSide,depthWrite:false
    })
  })
  const buns=fx(plate,new T.Group())
  for(const sign of [-1,1]){
    const dough=new T.SphereGeometry(.043,36,22)
    const pos=dough.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      const a=Math.atan2(x,z)
      const fold=Math.max(0,y/.043)*(.5+.5*Math.sin(12*a+38*y))
      const tuck=Math.max(0,1-Math.hypot(x,z)/.017)
      pos.setXYZ(i,x*(1-fold*.13),Math.max(-.024,y*.92-.008*tuck-.003*fold),z*(1-fold*.13))
    }
    dough.computeVertexNormals()
    shape(buns,dough,0xffedca,new T.Vector3(.043*sign,.02,0))
  }
  const heat=dishes.map(o=>steam(initAt(o.name,o.initial),mist))
  let turn=null
  function tick(time){
    const on=busy(),item=load()
    const warm=state.wave&&!on?Math.max(0,1-(Date.now()-state.wave-microwaveTime*1000)/16000):0
    bulb.intensity=on?.105:open()?.052:0
    if(glass)glass.opacity=on?.53:.959
    led.visible=on
    buns.visible=!state.breakfastEaten
    if(turn&&(!on||turn!==item)){
      turn.children[0].rotation.y=0
      buns.rotation.y=0
      turn=null
    }
    if(on&&item){
      turn=item
      const angle=(Date.now()-state.wave)*.001*2*Math.PI/5
      item.children[0].rotation.y=angle
      if(item===plate)buns.rotation.y=angle
    }
    dishes.forEach((o,i)=>heat[i](time,state.heatedDish===o.userData.id&&(!inside(o)||open())&&hasFood(o)?warm*.48:0))
  }
  function actions(o,h,add){
    if((o===plate||!o&&h===plate)&&!inside(plate)){
      add(state.breakfastEaten?'补一份早餐':'吃小笼包',()=>{
        set({breakfastEaten:!state.breakfastEaten,heatedDish:null})
        toast(state.breakfastEaten?'小碟空了':'已补好早餐')
      })
    }
    if(!target(o))return
    if(!open()){
      if(h&&dishes.includes(h))add('请先开门',()=>toast('加热停止后，按 E 打开微波炉门'),true)
      return
    }
    const current=load()
    if(current&&!h){
      add('取出'+current.name,()=>{
        if(!open()||busy()||api.held()||load()!==current)return
        api.take(current)
        if(state.waveQueued)set({waveQueued:false})
      },true)
    }else if(h&&h!==oven){
      if(current)add('转盘上已有餐具',()=>toast('先取出转盘上的餐具'),true)
      else if(!dishes.includes(h))add('换成陶瓷餐具',()=>toast('请用早餐小碟、青边饭碗或白瓷餐盘'),true)
      else if(!hasFood(h))add('先盛好食物',()=>toast('请先往碗或餐盘里盛些饭菜'),true)
      else add('放入'+h.name,()=>{
        if(!open()||api.held()!==h||load())return
        api.release()
        move(h,at(h),oven.quaternion)
        set({wave:0,heatedDish:null,waveQueued:true})
        toast('已放上转盘，关门后可以开始加热')
      },true)
    }
  }
  function reveal(o){
    if(!inside(o)||open()||busy())return
    const patch={}
    api.fixtures.panels.get(door).change(true,patch)
    set(patch)
  }
  return {oven,door,open,inside,load,target,busy,hasFood,actions,tick,family,reveal}
}

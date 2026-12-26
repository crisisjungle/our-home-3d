import * as T from 'three'
import {p,Y} from './studio.js'

export function setupFixtures(api){
  const {objects,state,set,move,sim,toast}=api
  const by=n=>objects.find(o=>o.name===n)
  const panels=new Map(),cases=new Map()
  const hooks=new Map()
  for(const [panel,names] of [
    ['卧室房门',['门背 · 黑色外套','门背 · 棕色风衣']],
    ['洗漱台高柜门',['粉色兔子挂件']]
  ])for(const name of names)hooks.set(by(name),by(panel))
  function follow(k,panel,at=panel.position,q=panel.quaternion){
    return k.initial.clone().sub(panel.initial).applyQuaternion(q).add(at)
  }
  function restoreHanging(k){
    const panel=hooks.get(k)
    if(panel)move(k,follow(k,panel),panel.quaternion)
  }
  function hanging(panel){
    return [...hooks].filter(([k,o])=>o===panel&&!sim.carrying(k)&&k.position.distanceTo(follow(k,o))<.012).map(([k])=>k)
  }
  function contents(drawer){
    if(!drawer.name.includes('抽屉'))return []
    const inv=drawer.quaternion.clone().invert(),s=drawer.extent
    return objects.filter(k=>{
      if(!k.visible||!k.userData.kg||sim.carrying(k))return false
      const v=k.position.clone().sub(drawer.position).applyQuaternion(inv)
      return Math.abs(v.x)<s.x*.46&&Math.abs(v.z)<s.z*.49&&Math.abs(v.y)<s.y*.5
    })
  }
  for(const o of objects){
    const j=o.userData.joint
    if(!j)continue
    const body=by(j.owner)
    if(!body)throw Error('柜体缺失 '+j.owner)
    const hinge=j.hinge?p(...j.hinge):o.initial
    const shift=j.slide?p(...j.slide):new T.Vector3()
    const key=o.name==='洗衣机舱门'?'washerOpen':o.name==='微波炉门'?'microwaveOpen':'panel'+o.userData.id
    const axis=j.axis?p(...j.axis).normalize():Y
    const panel={body,o,key,current:0,
      pose(progress){
        const q=new T.Quaternion().setFromAxisAngle(axis,j.angle*progress)
        const at=o.initial.clone().sub(hinge).applyQuaternion(q).add(hinge).addScaledVector(shift,progress)
        return [at.sub(body.initial).applyQuaternion(body.quaternion).add(body.position),body.quaternion.clone().multiply(q)]
      },
      change(open,patch){
        if(open&&j.interlock)panels.get(by(j.interlock)).change(false,patch)
        const [at,q]=panel.pose(+open)
        const delta=at.clone().sub(o.position)
        for(const k of hanging(o))move(k,follow(k,o,at,q),q)
        for(const k of contents(o))move(k,k.position.clone().add(delta),k.quaternion)
        move(o,at,q)
        patch[key]=open
      }
    }
    panels.set(o,panel)
    if(!cases.has(body))cases.set(body,[])
    cases.get(body).push(panel)
  }
  function tick(dt){
    for(const d of panels.values()){
      const target=state[d.key]?1:0
      if(d.current===target)continue
      d.current=T.MathUtils.clamp(d.current+Math.sign(target-d.current)*dt/.41,0,1)
      const mesh=d.o.children[0]
      d.riders??=[...contents(d.o),...hanging(d.o)]
      if(d.current===target){
        mesh.position.set(0,0,0);mesh.quaternion.identity()
      }else{
        const [at,q]=d.pose(d.current**2*(3-2*d.current)),inv=d.o.quaternion.clone().invert()
        mesh.position.copy(at).sub(d.o.position).applyQuaternion(inv)
        mesh.quaternion.copy(inv).multiply(q)
      }
      for(const k of d.riders){
        const model=k.children[0],offset=model.position
        if(hooks.has(k)){
          if(sim.carrying(k)||d.current===target||k.position.distanceTo(follow(k,d.o))>.01){
            offset.set(0,0,0);model.quaternion.identity()
          }else{
            const inv=k.quaternion.clone().invert(),q=d.o.quaternion.clone().multiply(mesh.quaternion)
            const at=mesh.position.clone().applyQuaternion(d.o.quaternion).add(d.o.position)
            offset.copy(follow(k,d.o,at,q)).sub(k.position).applyQuaternion(inv)
            model.quaternion.copy(inv).multiply(q)
          }
          continue
        }
        if(sim.carrying(k)||d.current===target)offset.set(0,0,0)
        else offset.copy(mesh.position).applyQuaternion(d.o.quaternion).applyQuaternion(k.quaternion.clone().invert())
      }
      if(d.current===target)d.riders=null
      api.studio.shadow()
    }
  }
  function family(o){
    return (cases.get(o)||[]).flatMap(d=>[d.o,...contents(d.o)])
  }
  function restore(o){
    const patch={}
    for(const d of cases.get(o)||[]){patch[d.key]=false;move(d.o,d.o.initial,d.o.original)}
    if(Object.keys(patch).length)set(patch)
  }
  const slots={
    '阳台衣柜':[-3.778,-4.138,-4.498].map(y=>[2.276,y,1.105,.35,.244]),
    '飘窗 · 分格柜与台面':Array.from({length:6},(_,i)=>[5.606,.788+i*.449,.056,.418,.488]),
    '窗边 · 象牙白收纳矮柜':[-3.845,-4.431].map(y=>[4.466,y,.074,.374,.394]),
    '白色路由柜':[2.311,2.714].flatMap(x=>[[.104,.23],[.368,.29],[.696,.316]].map(([z,h])=>[x,3.448,z,.34,h])),
    '电视旁四斗柜':Array.from({length:4},(_,i)=>[4.689,.258,.73-.211*i,.324,.164]),
    '奶油白浴室柜':[3.265,3.668].flatMap(x=>[.098,.38].map(z=>[x,4.021,z,.277,.25]))
  }
  function stow(body,held){
    if(objects.some(k=>k!==held&&sim.carrying(k))){toast('先把上面的物件分开放好');return}
    const slot=slots[body.name],w=held.restExtent||held.extent
    for(let i=0;i<slot.length;i++){
      const [x,y,z,width,height]=slot[i]
      if(w.x>width||w.z>width||w.y>height)continue
      const base=p(x,y,z).sub(body.initial).applyQuaternion(body.quaternion).add(body.position)
      const center=base.clone().addScaledVector(Y,w.y/2+.002)
      const drawer=body.name==='电视旁四斗柜'?cases.get(body)[i]:null
      const slide=drawer&&p(...drawer.o.userData.joint.slide).applyQuaternion(body.quaternion)
      if(drawer&&state[drawer.key])center.add(slide)
      if(objects.some(k=>k!==held&&k!==body&&k.visible&&k.userData.kg&&
        Math.abs(k.position.x-center.x)<(w.x+k.extent.x)*.49&&
        Math.abs(k.position.z-center.z)<(w.z+k.extent.z)*.49&&
        Math.abs(k.position.y-center.y)<(w.y+k.extent.y)*.49))continue
      const doors=cases.get(body).filter(d=>!/^衣柜顶门|^洗手台抽屉/.test(d.o.name))
      const panel=doors[Math.floor(i*doors.length/slot.length)]
      const patch={}
      if(drawer&&!state[drawer.key])center.add(slide)
      panel.change(true,patch)
      api.release()
      api.linen.putDown(held)
      move(held,center,body.quaternion)
      set(patch);toast('已放入'+body.name)
      return
    }
    toast('空间不够，先腾出一格或换个柜子')
  }
  // The search result follows the current contents, including items moved
  // to another cupboard. Only open the leaf in front of the selected item.
  function moveRocker(){
    const chair=by('阅读摇椅 · 弯木弧脚和钢架')
    if(sim.carrying(chair)||chair.position.distanceTo(chair.initial)>.025)return
    for(const k of [chair,by('阅读摇椅 · 奶油绗缝坐垫'),by('摇椅 · 浅花色小毯')]){
      if(!sim.carrying(k)&&k.position.distanceTo(k.initial)<.032){
        move(k,k.initial.clone().add(p(0,.971,0)),k.quaternion)
      }
    }
  }
  function reveal(o){
    if(!o?.userData.kg||!o.visible||sim.carrying(o))return
    for(const [body,doors] of cases){
      if(o===body||(!slots[body.name]&&!['洗漱台右侧高柜','浴室镜柜','双门冰箱'].includes(body.name)))continue
      if(doors.some(d=>state[d.key]&&contents(d.o).includes(o)))return body
      const local=o.position.clone().sub(body.position).applyQuaternion(body.quaternion.clone().invert())
      const size=body.extent
      if(Math.abs(local.x)>=size.x/2||Math.abs(local.z)>=size.z/2||Math.abs(local.y)>=size.y/2)continue
      const item=local.add(body.initial)
      const candidates=doors.filter(d=>{
        if(body.name==='洗漱台右侧高柜'&&item.y>1.199&&item.y<1.443)return false
        if(body.name==='双门冰箱'&&!/^冷冻食品袋 /.test(o.name))return false
        const v=d.o
        return Math.abs(item.y-v.initial.y)<v.extent.y*.5+.009
      })
      if(!candidates.length)continue
      const [door]=candidates.sort((a,b)=>a.o.initial.distanceToSquared(item)-b.o.initial.distanceToSquared(item))
      if(body.name==='窗边 · 象牙白收纳矮柜')moveRocker()
      if(!state[door.key]){
        const patch={}
        door.change(true,patch)
        if(door.o.name.startsWith('衣柜顶门 ')){
          const partner=doors.find(d=>d.o.name==='衣柜顶门 '+({1:2,2:1,3:4,4:3}[door.o.name.slice(-1)]))
          if(partner&&!state[partner.key])partner.change(true,patch)
        }
        set(patch)
        toast('已打开'+door.o.name+'，按空格取出')
      }
      return body
    }
  }
  function actions(o,held){
    const list=[]
    const hook=held&&hooks.get(held)
    const item=hook&&(o===hook||o===held||!o)?held:hooks.has(o)?o:null
    if(item&&item.position.distanceTo(follow(item,hooks.get(item)))>.012){
      list.push({label:'挂回原处',space:!!hook&&o===hook,run:()=>{
        if(held===item)api.release()
        api.linen.restore(item)
        restoreHanging(item)
      }})
    }
    const d=panels.get(o),body=d?.body||o
    if(!cases.has(body)||held===body||o.name==='黑胶唱机')return list
    if(held&&slots[body.name])list.push({label:'放进柜子',space:!!d,run:()=>stow(body,held)})
    // Stacked sliding doors occlude each other. Double-clicking the visible
    // leaf must close the hidden one first. Keep the other direction available.
    const pair=d&&o.userData.joint.interlock&&panels.get(by(o.userData.joint.interlock))
    const units=d?(pair&&state[pair.key]?[pair,d]:[d]):cases.get(body)
    for(const unit of units){
      const open=!state[unit.key]
      if(unit.key==='microwaveOpen'&&state.wave&&Date.now()-state.wave<10000)continue
      if(unit.key==='washerOpen'&&state.wash&&Date.now()-state.wash<26000)continue

      const drawer=unit.o.name.includes('抽屉')
      const label=unit.o.name==='紫色纸箱盖'?(open?'关上紫色纸箱盖':'打开紫色纸箱盖'):
        unit.o.name==='唱机透明防尘盖'?(open?'关上唱机防尘盖':'打开唱机防尘盖'):
        unit.o.name==='厨房玻璃门'?(open?'关上厨房玻璃门':'打开厨房玻璃门'):
        unit.key==='washerOpen'?(open?'开门':'关门'):
        (drawer?(open?'拉开':'推回'):(open?'打开':'关上'))+unit.o.name
      list.push({label,door:true,run:()=>{
        const patch={}
        unit.change(open,patch)

        set(patch)
      }})
    }
    if(body.name==='窗边 · 象牙白收纳矮柜'&&!held){
      const rocker=by('阅读摇椅 · 弯木弧脚和钢架')
      if(rocker.position.distanceTo(rocker.initial)<.025)list.push({label:'挪开摇椅取书',run:()=>{
        moveRocker()
        const patch={}
        panels.get(by('窗边矮柜门 2')).change(true,patch)
        set(patch)
        toast('已给书柜让出位置，可以按 C 蹲下取书')
      }})
    }
    if(hook===o&&list.length>1)list.push(list.shift())
    return list
  }
  return api.fixtures={actions,family,restore,restoreHanging,tick,panels,reveal}
}

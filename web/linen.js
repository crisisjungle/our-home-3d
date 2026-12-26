import * as T from 'three'
import {foldShape,makeSwing} from './softfold.js'
import {p,Y} from './studio.js'
import {setupBags} from './bags.js'
import {airShape,setupDrying,laundry} from './drying.js'
const V=T.Vector3
const covers=/羊羔绒毯|棉被|绒里被|深咖绒毯|折毯|小花绒毯|浅花色小毯/
const wearable=/待洗彩色衣物|上衣|薄衫|家居衣|衬衫|睡衣|棉衫|风衣|外套|羽绒服|长袖|长衫|毛衣|外衫/
const colors={'沙发 · 羊羔绒毯':0xfff4df,'沙发 · 灰黑外套':0x48474f,'团起的奶茶色棉被':0xd3b39a,'米白绒里被':0xf4eadd,'深咖绒毯':0x503637,'淡粉色折毯':0xefa997,'咖啡色外套':0x976951,'小花绒毯':0xb7bdc9}
function fabric(o){
  let color
  o.children[0].traverse(m=>{
    if(!m.isMesh||color||m.material.name!=='fabric')return
    const attr=m.geometry.getAttribute('color')
    const index=m.geometry.index
    const i=index.getX(Math.floor(index.count*.6))
    color=new T.Color().fromBufferAttribute(attr,i)
  })
  return new T.MeshStandardMaterial({color:colors[o.name]||color||0xf5e9d7,roughness:.96,side:T.DoubleSide})
}
function geometry(o,mode,mat){
  const group=new T.Group(),cover=covers.test(o.name)
  let grips
  const trim=mat.clone();trim.color.lerp(new T.Color(0xe7d3af),.39)
  const add=(g,m=mat)=>{const mesh=new T.Mesh(g,m);mesh.owner=o;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh}
  if(mode==='air'){
    airShape(o,add,mat,trim)
  }else if(mode==='drape'){
    // Suspended at two grips. The unsupported centre and hems hang below them.
    const garment=wearable.test(o.name)
    const w=cover?.68:garment?.468:.43,h=cover?.802:garment?.6:.513
    const sheet=new T.PlaneGeometry(w,h,40,36),pos=sheet.attributes.position
    for(let i=0;i<pos.count;i++){
      const u=2*pos.getX(i)/w,v=.5-pos.getY(i)/h
      const dy=Math.abs(Math.abs(u)-.71)
      const wave=Math.sin(u*10.2+v*.8+Math.sin(u*6-v))+Math.sin(u*16-2*v)*.33
      const depth=(.017-.01*v)*wave+.009*Math.cos(u*5-.56*v)-(cover?.044:.018)*v*v
      const shoulder=garment?.068*Math.max(0,1-v*9)*Math.abs(u)**2:0
      const width=garment?.404+.058*v:.455+.045*v
      pos.setXYZ(i,u*w*width,h*(.5-v)-(.109*dy**1.45)*(1-.62*v)-shoulder,depth)
    }
    if(garment){
      const trimSleeve=/浅色薄衫|花边长衫|奶油色外衫|云白上衣|米白上衣/.test(o.name)
      const cuff=trimSleeve?.052:-.231
      for(const side of [-1,1]){
        const points=[[.145,.261,0],[.198,.213,0],[.232,.133,.016],[.223,cuff,.032]]
        const line=new T.CatmullRomCurve3(points.map(([x,y,z])=>new V(x*side,y,z)))
        add(new T.TubeGeometry(line,18,.041,12))
        const rib=add(new T.CylinderGeometry(.041,.035,.036,16),trim)
        rib.position.set(.223*side,cuff,.032)
      }
      const neckline=Array.from({length:11},(_,k)=>{
        const a=new V().fromBufferAttribute(pos,k+15)
        a.z-=.004
        return a
      })
      add(new T.TubeGeometry(new T.CatmullRomCurve3(neckline),20,.006,8),trim)
      if(/风衣|外套|羽绒服/.test(o.name)){
        const line=Array.from({length:37},(_,k)=>new V().fromBufferAttribute(pos,k*41+20))
        add(new T.TubeGeometry(new T.CatmullRomCurve3(line),38,.003,6),trim)
      }
    }
    if(cover){
      for(const edge of [0,36]){
        const line=Array.from({length:41},(_,k)=>new V().fromBufferAttribute(pos,edge*41+k))
        add(new T.TubeGeometry(new T.CatmullRomCurve3(line),48,.009,6),trim)
      }
    }
    grips=[6,34].map(i=>new V().fromBufferAttribute(pos,i))
    sheet.computeVertexNormals()
    const sheetMesh=add(sheet)
    sheetMesh.material=[mat,trim]
    sheet.addGroup(0,35*40*6,0);sheet.addGroup(35*40*6,40*6,1)
  }else{
    foldShape(o,add,mat,trim,cover,mode==='spread')
  }
  const bounds=new T.Box3().setFromObject(group)
  const center=bounds.getCenter(new V())
  for(const m of group.children)m.position.sub(center)
  if(grips)for(const pt of grips)pt.sub(center)
  return {group,grips,extent:bounds.getSize(new V())}
}
export function setupLinen(api){
  const {objects,sim,state,set,move,rayTargets,held}=api
  const bags=setupBags(api)
  const items=new Map(),by=n=>objects.find(o=>o.name===n)
  for(const o of objects){
    if(!o.userData.kg||!covers.test(o.name)&&!laundry.test(o.name))continue
    items.set(o,{key:'linen'+o.userData.id,mode:'rest',variants:{rest:{group:o.children[0],extent:o.extent.clone()}},mat:fabric(o)})
  }
  function variant(o,mode){
    const d=items.get(o)
    if(!d.variants[mode]){
      const v=d.variants[mode]=geometry(o,mode,d.mat)
      o.add(v.group)
      v.group.visible=false
      rayTargets.push(...v.group.children)
    }
    return d.variants[mode]
  }
  const drying=setupDrying(api,items,variant)
  const cloth=by('矮柜 · 垂边小桌巾')
  const clothTop=.518-cloth.initial.y
  const clothDoorKeys=objects.filter(o=>o.name.startsWith('窗边矮柜门')).map(o=>'panel'+o.userData.id)
  const clothOnBench=()=>{
    const bench=by('窗边 · 象牙白收纳矮柜')
    return cloth.position.distanceTo(cloth.initial.clone().sub(bench.initial).applyQuaternion(bench.quaternion).add(bench.position))<.035
  }
  // Gather just the hanging skirt at the lip. The turntable and books stay on the top.
  let tucked=false
  function updateCloth(){
    const next=!!state.tuckCloth||clothDoorKeys.some(key=>state[key])&&clothOnBench()
    if(next===tucked)return
    tucked=next
    cloth.children[0].traverse(m=>{
      if(!m.isMesh)return
      const attr=m.geometry.attributes.position
      m.flatHem??=attr.array.slice()
      for(let i=0;i<attr.count;i++){
        const y=m.flatHem[i*3+1],drop=Math.max(0,clothTop-y)
        attr.setY(i,tucked?y+drop*.929:y)
      }
      attr.needsUpdate=true
      m.geometry.computeVertexNormals()
      m.geometry.computeBoundingSphere()
      m.geometry.computeBoundingBox()
    })
    sim.colliders(cloth,tucked?cloth.userData.shapes.slice(0,1):cloth.userData.shapes)
  }
  function update(){
    bags.update()
    updateCloth()
    for(const [o,d] of items){
      const m=state[d.key]
      const mode=['fold','spread','drape','air'].includes(m)?m:'rest'
      if(mode===d.mode)continue
      const v=variant(o,mode)
      d.variants[d.mode].group.visible=false
      v.group.visible=true;d.mode=mode
      o.draped=mode==='drape'
      o.graspPoints=v.grips
      o.restExtent=o.draped?variant(o,'fold').extent:null
      o.extent.copy(v.extent)
      sim.colliders(o,mode==='rest'?o.userData.shapes:[[[0,0,0],v.extent.toArray(),[0,0,0,1]]])
    }
  }
  function setCoatAside(blanket){
    if(blanket.name!=='沙发 · 羊羔绒毯')return
    const coat=by('沙发 · 灰黑外套'),sofa=by('墨蓝双人沙发')
    const atop=coat.initial.clone().sub(sofa.initial).applyQuaternion(sofa.quaternion).add(sofa.position)
    if(held()===coat||!coat.visible||coat.position.distanceTo(atop)>.19)return false
    const patch={}
    arrange(coat,'fold',p(3.095,2.998,.747),patch,sofa)
    set(patch)
    return true
  }
  const folded=o=>items.get(o)?.mode==='fold'||items.get(o)?.mode==='rest'&&o.name.startsWith('衣柜 · 折叠上衣')
  function settlePile(o){
    if(!folded(o))return
    // One piece per pickup. Lower the remaining touching layers in the same
    // column, stopping at a gap so the shelf above is never pulled down.
    const pile=[...items.keys()].filter(k=>k!==o&&k.visible&&!sim.carrying(k)&&folded(k)&&
      k.position.y>o.position.y&&Math.hypot(k.position.x-o.position.x,k.position.z-o.position.z)<.12)
      .sort((a,b)=>a.position.y-b.position.y)
    let top=o.position.y+o.extent.y/2
    let floor=top-o.extent.y
    for(const k of pile){
      const half=k.extent.y*.5
      if(Math.abs(k.position.y-half-top)>.012)break
      top=k.position.y+half
      const pt=k.position.clone()
      pt.y=floor+half
      move(k,pt,k.quaternion)
      floor=pt.y+half+.001
    }
  }
  function pickup(o){
    if(!api.baskets.inside(o))settlePile(o)
    bags.pickup(o)
    setCoatAside(o)
    if(o===cloth&&tucked)set({tuckCloth:false})
    const d=items.get(o)
    if(!d||d.mode==='fold')return
    if(d.mode==='air'){set({[d.key]:'drape'});return}
    if(covers.test(o.name)||wearable.test(o.name)||o.extent.y>.32)set({[d.key]:'drape'})
  }
  function putDown(o){
    bags.putDown(o)
    if(o.draped){set({[items.get(o).key]:'fold'});o.quaternion.identity()}
  }
  function restore(o){
    bags.restore(o)
    if(o===cloth)set({tuckCloth:false})
    if(items.has(o))set({[items.get(o).key]:null})
    if(o.name.startsWith('衣柜 · 折叠上衣')){
      for(const k of items.keys())if(k!==o&&k.name.startsWith('衣柜 · 折叠上衣')&&
        k.visible&&folded(k)&&!sim.carrying(k)&&k.initial.y>o.initial.y&&
        k.position.distanceTo(o.initial)<.016)move(k,k.initial,k.original)
    }
  }
  function arrange(o,mode,at,patch,root){
    const h=variant(o,mode).extent.y
    patch[items.get(o).key]=mode
    const base=at.clone().addScaledVector(Y,h*.5+.002)
    move(o,root?base.sub(root.initial).applyQuaternion(root.quaternion).add(root.position):base,root?.quaternion||o.original)
  }
  function tidyBed(){
    const bed=by('双人床 · 奶油白床架与车木立柱')
    const patch={}
    let quilts=0,shirts=0
    for(const [i,n] of ['团起的奶茶色棉被','深咖绒毯','米白绒里被','淡粉色折毯','薄灰家居衣','浅蓝棉衫','炭灰外套'].entries()){
      const o=by(n)
      if(!o.visible||o===held()||o.position.distanceTo(bed.position)>1.44||o.position.y<.48)continue
      const at=i<4?p(3.68,-2.37,.515+.133*quilts++):p(4.25,-2.387,.515+.076*shirts++)
      arrange(o,'fold',at,patch,bed)
    }
    const duck=by('床尾 · 小黄鸭毛绒玩具')
    const local=duck.position.clone().sub(bed.position).applyQuaternion(bed.quaternion.clone().invert()).add(bed.initial)
    if(duck!==held()&&local.y>.49&&local.y<.94&&local.z>1.18&&local.z<1.81&&local.x>3.23&&local.x<4.65)
      move(duck,p(3.55,-1.052,.64).sub(bed.initial).applyQuaternion(bed.quaternion).add(bed.position),bed.quaternion)
    set(patch)
  }
  function clearSeat(info){
    if(info.root.name.startsWith('双人床')){tidyBed();return}
    if(info.root.name!=='墨蓝双人沙发')return
    const couch=info.root
    const near=o=>o.position.distanceTo(o.initial.clone().sub(couch.initial).applyQuaternion(couch.quaternion).add(couch.position))<.39
    const blanket=by('沙发 · 羊羔绒毯')
    setCoatAside(blanket)
    if(near(blanket)&&info.pose!=='lie'){
      const patch={}
      arrange(blanket,'fold',p(3.48,3.012,.41),patch,couch)
      set(patch)
    }
    if(info.pose!=='lie')return
    for(const [i,n] of ['沙发 · 羊羔绒毯','薰衣草圆枕','象牙白小靠垫'].entries()){
      const o=by(n)
      if(!near(o)&&!(i===0&&o.position.distanceTo(couch.position)<.8))continue
      const pt=[null,p(4.846,3.403,.966),p(3.322,3.508,1.07)][i]
      if(i===0){
        const patch={}
        arrange(o,'fold',p(3.51,2.169,.302),patch,by('云朵脚凳'))
        set(patch);continue
      }
      const q=couch.quaternion.clone()
      if(i===2)q.multiply(new T.Quaternion().setFromAxisAngle(Y,Math.PI/2))
      move(o,pt.sub(couch.initial).applyQuaternion(couch.quaternion).add(couch.position),q)
    }
  }
  function foldIntoWardrobe(o,patch){
    const size=variant(o,'fold').extent
    for(const y of [-4.498,-3.778,-4.138]){
      const at=p(2.276,y,1.105)
      const pile=objects.filter(k=>k!==o&&k.visible&&k.userData.kg&&
        Math.abs(k.position.x-at.x)<.27&&Math.abs(k.position.z-at.z)<.166&&
        k.position.y>at.y&&k.position.y<1.39)
      for(const k of pile)at.y=Math.max(at.y,k.position.y+k.extent.y*.5)
      if(at.y+size.y>1.356)continue
      arrange(o,'fold',at,patch)
      return true
    }
    api.toast('中层已满，请先腾出放衣物的位置')
    return false
  }
  function actions(o,h){
    if(h){
      const action=drying.action(o,h)
      return action?[action]:[]
    }
    const list=[],d=items.get(o)
    if(o===cloth&&clothOnBench()&&!clothDoorKeys.some(key=>state[key])){
      list.push({label:tucked?'垂下桌巾':'掀起桌巾',run:()=>set({tuckCloth:!tucked})})
    }
    if(d){
      const cover=covers.test(o.name)
      if(d.mode!=='fold')list.push({label:cover?'叠好'+(/被/.test(o.name)?'被子':'毯子'):'叠好衣物',run:()=>{
        const patch={}
        if(o.foldSize&&api.baskets.inside(o)){
          set({[d.key]:'fold'})
          api.baskets.restore(o)
          return
        }
        const at=o.position.clone().addScaledVector(Y,-o.extent.y*.5)
        if(o.userData.zone==='卧室'&&at.x>3.25&&at.z>.85&&at.z<2.65)at.y=Math.max(.516,at.y)
        if(o.name==='沙发 · 灰黑外套'&&setCoatAside(by('沙发 · 羊羔绒毯')))return
        setCoatAside(o)
        if(o.name==='沙发 · 羊羔绒毯'){
          const couch=by('墨蓝双人沙发')
          const atRest=o.initial.clone().sub(couch.initial).applyQuaternion(couch.quaternion).add(couch.position)
          if(o.position.distanceTo(atRest)<.1){
            arrange(o,'fold',p(3.536,3.013,.411),patch,couch)
            set(patch)
            return
          }
        }
        if(o.extent.y>.32&&!cover){
          if(o.name.startsWith('衣柜 · ')){
            if(foldIntoWardrobe(o,patch))set(patch)
            return
          }
          else if(o.userData.zone==='卧室'){
            at.set(2.263,.111,1.916)
            for(const k of objects)if(k!==o&&k.visible&&k.userData.kg&&k.position.y<.48&&
              Math.abs(k.position.x-at.x)<.19&&Math.abs(k.position.z-at.z)<.16)at.y=Math.max(at.y,k.position.y+k.extent.y/2)
          }else if(o.userData.zone==='卫生间'||o.userData.zone==='生活阳台'){
            const washer=by('滚筒洗衣机')
            const top=washer.position.y+washer.extent.y/2
            at.set(.45,.874,4.46).sub(washer.initial).applyQuaternion(washer.quaternion).add(washer.position)
            for(const k of objects)if(k!==o&&k.visible&&k.userData.kg&&k.position.y>=top&&k.position.y<top+.42&&
              Math.abs(k.position.x-at.x)<.17&&Math.abs(k.position.z-at.z)<.155)at.y=Math.max(at.y,k.position.y+k.extent.y/2)
            if(at.y>top+.37){api.toast('洗衣机上的衣物太高了，先收起几件');return}
          }else at.y=0
        }
        arrange(o,'fold',at,patch)
        set(patch)
      }})
      if(d.mode==='fold'&&cover)list.push({label:'展开毯被',run:()=>{
        const patch={}
        if(o.position.distanceTo(o.initial)<.59){restore(o);move(o,o.initial,o.original);return}
        arrange(o,'spread',o.position.clone().addScaledVector(Y,-o.extent.y*.5),patch);set(patch)
      }})
      if(d.mode!=='rest'&&o.name.startsWith('衣柜 · ')&&!o.name.includes('折叠')){
        list.push({label:'挂回衣柜',run:()=>{restore(o);move(o,o.initial,o.original)}})
      }
      if(d.mode!=='rest')list.push({label:'恢复原样',run:()=>{
        restore(o)
        if(o.foldSize)api.baskets.restore(o)
        else{move(o,o.initial,o.original);api.fixtures.restoreHanging(o)}
      }})
    }
    if(o&&/双人床|床垫|睡枕|棉被|绒里被|折毯/.test(o.name))list.push({label:'整理床铺',run:tidyBed})
    return list
  }
  function tick(t){
    const o=held()
    if(!o?.draped)return
    const sheet=items.get(o).variants.drape
    sheet.swing??=makeSwing(sheet)
    sheet.swing(o,t)
  }
  return api.linen={update,pickup,putDown,folded,actions,tick,restore,clearSeat,
    family:drying.family,color:o=>items.get(o)?.mat.color}
}

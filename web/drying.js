import * as T from 'three'
import {Y} from './studio.js'

const V=T.Vector3
const hangerName=/^(晾衣架 |衣架 · 弯钩 )/
// Every loadable textile also needs a dry, held and hanging representation.
export const laundry=/上衣|睡衣|家居衣|薄衫|衬衫|棉衫|风衣|外套|羽绒服|长袖|浴袍|浴巾|毛巾|挂巾|方巾|擦手巾|折叠白巾|待洗彩色衣物|长衫|毛衣|外衫|长裤|抹布|折叠布|挂布|小花绒毯/
const outdoor=o=>o?.name.startsWith('晾衣架 ')
const axis=o=>outdoor(o)?'x':'z'
const turning=o=>new T.Quaternion().setFromAxisAngle(Y,outdoor(o)?-Math.PI/2:0)

// Local origin is the hanger neck. Rotate the body into the hanger's plane
// after it has been created so a garment works on either rail.
export function airShape(o,add,mat,trim){
  const towel=/巾|布|毯|长裤/.test(o.name)
  const thick=/外套|风衣|羽绒服/.test(o.name)
  const short=/短袖|薄衫|奶油色外衫|云白上衣|米白上衣/.test(o.name)
  const length=thick?.793:short?.594:.661
  const tube=(pts,r,m=mat)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),Math.max(12,pts.length),r,8,false),m)
  if(towel){
    const len=/方巾|抹布/.test(o.name)?.285:.506
    const w=len<.4?.255:.338
    const shape=new T.PlaneGeometry(1,1,32,48),attr=shape.attributes.position
    for(let j=0;j<=48;j++)for(let i=0;i<=32;i++){
      const u=i/32-.5,v=(j-24)/24
      const turn=Math.PI*.5*T.MathUtils.clamp(v*7,-1,1)
      const sag=Math.max(0,Math.abs(v)-1/7)*len*(v>0?1:.72)
      attr.setXYZ(j*33+i,u*w,-.118+.014*Math.cos(turn)-sag+.006*Math.sin(15*u)*v,
        .015*Math.sin(turn)+sag*(.025*Math.cos(20*u)+.017*Math.sin(33*u)))
    }
    shape.computeVertexNormals()
    add(shape)
    for(const row of [0,46,48])tube(Array.from({length:33},(_,i)=>new V().fromBufferAttribute(attr,row*33+i)),.003,trim)
    return
  }
  const surface=new T.PlaneGeometry(1,1,40,32),pos=surface.attributes.position
  function body(t,a){
    const r=Math.min(t*6.6,1)
    const puff=thick?.012*Math.abs(Math.sin(t*7*Math.PI)):0
    const width=.054*(1-r)+(.182+.019*t+.009*Math.sin(t*6)+puff)*r
    const z=.038+puff+.006*Math.sin(11*a+.83*t)
    return new V(width*Math.cos(a),-length*t+.006*Math.sin(7*a)*t,z*Math.sin(a))
  }
  for(let j=0;j<=32;j++)for(let i=0;i<=40;i++){
    const v=body(j/32,i*Math.PI/20)
    pos.setXYZ(j*41+i,v.x,v.y,v.z)
  }
  surface.computeVertexNormals()
  add(surface)
  for(const row of [0,.985,1])tube(Array.from({length:41},(_,i)=>body(row,i*Math.PI/20)),row?.0025:.006,trim)
  for(const sign of [-1,1]){
    const end=short?-.289:-.635
    const arm=[new V(sign*.133,-.083,0),new V(sign*.186,-.144,0),new V(sign*.21,end*.67,.013),new V(sign*.214,end,.026)]
    tube(arm,thick?.057:.043)
    tube([arm[3],arm[3].clone().add(new V(0,.024,0))],thick?.058:.045,trim)
  }
  if(thick)tube(Array.from({length:28},(_,i)=>body(i/27,Math.PI/2)),.003,trim)
}

export function setupDrying(api,items,variant){
  const {objects,set,sim,move}=api
  const hangers=objects.filter(o=>hangerName.test(o.name))
  const rail=objects.find(o=>o.name==='晾衣横杆')
  const rack=objects.find(o=>o.name.startsWith('落地挂衣架 · '))
  const clothing=[...items.keys()].filter(o=>laundry.test(o.name))
  const allowed=new Set(clothing)
  const anchors=new Map()
  for(const hanger of hangers){
    const k=axis(hanger)
    const match=clothing.filter(o=>o.userData.zone===hanger.userData.zone&&o.extent.y>.35&&
       Math.abs(o.initial[k]-hanger.initial[k])<.055&&hanger.initial.distanceTo(o.initial)<.59)
    for(const o of match)anchors.set(o,hanger)
  }
  function localOf(o,hanger){
    return o.position.clone().sub(hanger.position).applyQuaternion(hanger.quaternion.clone().invert())
  }
  function attached(o,hanger){
    if(!o.visible||(sim.carrying(o)&&!sim.carrying(hanger))||o.position.distanceToSquared(hanger.position)>.48)return false
    const local=localOf(o,hanger)
    if(items.get(o).mode==='air'){
      return Math.hypot(local.x,local.z)<.054&&Math.abs(local.y+o.extent.y/2)<.145
    }
    if(items.get(o).mode!=='rest'||anchors.get(o)!==hanger)return false
    return local.distanceTo(o.initial.clone().sub(hanger.initial))<.035
  }
  const occupant=hanger=>clothing.find(o=>attached(o,hanger))
  function family(o){
    if(o===rack){
      return hangers.filter(k=>!outdoor(k)&&k.position.distanceTo(k.initial.clone().sub(rack.initial)
        .applyQuaternion(rack.quaternion).add(rack.position))<.05).flatMap(k=>[k,...family(k)])
    }
    if(!hangers.includes(o))return []
    const garment=occupant(o)
    return garment?[garment]:[]
  }
  function action(o,h){
    if(!o||!h||!allowed.has(h))return
    const hit=hangers.includes(o)?o:allowed.has(o)?hangers.find(k=>attached(o,k)):null
    if(!hit&&o!==rail&&o!==rack)return
    const isBalcony=o===rail||outdoor(hit)
    const candidates=hangers.filter(k=>outdoor(k)===isBalcony&&!sim.carrying(k)&&k.visible&&
      (k===hit||k.position.distanceTo(isBalcony?k.initial:k.initial.clone().sub(rack.initial).applyQuaternion(rack.quaternion).add(rack.position))<.05))
    const empty=k=>!occupant(k)
    const home=anchors.get(h)
    const target=hit&&empty(hit)?hit:candidates.includes(home)&&empty(home)?home:candidates.find(empty)
    const label=isBalcony?'挂上晾衣架':'挂回落地衣架'
    if(!target)return {label:'衣架已满',space:true,run:()=>api.toast('先收起一件衣服，腾出一个衣架')}
    return {label,space:true,run:()=>{
      if(api.held()!==h||occupant(target))return
      api.release()
      const original=home===target
      const mode=original?'rest':'air'
      const shape=variant(h,mode)
      const offset=original?h.initial.clone().sub(target.initial):new V(0,-shape.extent.y*.5-(/巾|布|毯|长裤/.test(h.name)?.104:0),0)
      const q=target.quaternion.clone()
      const at=offset.applyQuaternion(q).add(target.position)
      if(!original)q.multiply(turning(target))
      move(h,at,q)
      set({[items.get(h).key]:mode})
      api.toast(h.name+' 已挂好')
    }}
  }
  return {action,family}
}

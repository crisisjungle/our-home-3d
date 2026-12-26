import * as T from 'three'
import {p,Y} from './studio.js'
const Q=T.Quaternion
export function storage({objects,state,move,set,toast,held,release}){
 const by=n=>objects.find(o=>o.name===n)
 const shoe=by('白色玄关鞋柜'),night=by('床头 · 两斗边柜')
 const entries=new Map()
 for(const o of objects){
   const shelf=/^(鞋柜门|玄关顶柜门) (\d+)$/.exec(o.name)
   const drawer=/床头柜 · .抽屉/.test(o.name)
   if(!drawer&&!shelf)continue
   const key='storage'+o.userData.id
   const root=drawer?night:shoe
   const dir=shelf&&(+shelf[2]%2?1:-1)
   const axis=drawer?o.initial:p(shelf[1]==='鞋柜门'?.548:.505,-o.initial.z-dir*.218,0)
   function end(open){
     const rot=new Q().setFromAxisAngle(Y,!drawer&&open?-dir*1.485:0)
     let v=o.initial.clone().sub(axis).applyQuaternion(rot).add(axis)
     if(drawer&&open)v.x-=.297
     return [v.sub(root.initial).applyQuaternion(root.quaternion).add(root.position),root.quaternion.clone().multiply(rot)]
   }
   entries.set(o,{key,root,drawer,end})
 }
 const family=o=>Array.from(entries,([k,d])=>d.root===o&&k.position.distanceTo(d.end(!!state[d.key])[0])<.09?k:null).filter(Boolean)
 function actions(o){
    const list=[]
    for(const [m,d] of entries){
       if(o!==m&&o!==d.root)continue
       const value=!!state[d.key]
       const label=o===m?(d.drawer?(value?'推回抽屉':'拉开抽屉'):(value?'关柜门':'开柜门')):(value?'关':'开')+m.name.split(' · ').pop()
       if(o===shoe&&m.name.includes('顶柜'))continue
       list.push({label,door:true,run:()=>{
         if(held()===m||held()===d.root)release()
         const was=m.position.clone(),[v,r]=d.end(!value)
         if(d.drawer){
           for(const c of objects){
             if(!c.userData.kg||!c.visible||c===m||c===d.root||c.userData.kg>1)continue
             const local=c.position.clone().sub(was).applyQuaternion(m.quaternion.clone().invert())
             if(Math.abs(local.x)<.222&&Math.abs(local.z)<.216&&Math.abs(local.y)<.103)move(c,c.position.clone().add(v).sub(was),c.quaternion)
           }
         }
         move(m,v,r);set({[d.key]:!value})
       }})
    }
    return list
 }
 // Search follows the moved shoe cabinet. Open the leaf covering the item
 // and its paired leaf when the target spans their central seam.
 function reveal(o){
   if(!o.userData.kg||o===shoe)return
   const local=o.position.clone().sub(shoe.position).applyQuaternion(shoe.quaternion.clone().invert()).add(shoe.initial)
   if(local.x<.033||local.x>.482||local.y<1.637||local.y>2.49||local.z< -5.69||local.z> -3.959)return
   const patch={}
   for(const [leaf,d] of entries){
     if(!leaf.name.startsWith('玄关顶柜门 ')||state[d.key]||Math.abs(leaf.initial.z-local.z)>.218+o.extent.z*.5)continue
     move(leaf,...d.end(true))
     patch[d.key]=true
   }
   if(Object.keys(patch).length)set(patch)
   return shoe
 }
 function restore(o){
   const patch={}
   for(const [m,d] of entries)if(m===o||d.root===o){patch[d.key]=false;if(d.root===o)move(m,m.initial,m.original)}
   if(Object.keys(patch).length)set(patch)
 }
 return {family,actions,restore,reveal}
}

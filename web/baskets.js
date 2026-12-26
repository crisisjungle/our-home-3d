import {itemIcons} from './examine.js'
import {dialog,close} from './ui.js'

// Keep the real scene objects: opening a basket does not grant copies of
// its contents. The local slots also work after moving or turning the basket.
export function setupBaskets(api){
  const {objects,held,move,sim,toast}=api
  const by=n=>objects.find(o=>o.name===n)
  const bins=new Map(),owners=new Map()
  function add(name,pattern,label,stack=false){
    const bin=by(name)
    const items=objects.filter(o=>pattern.test(o.name))
    bins.set(bin,{items,label,stack})
    for(const o of items)owners.set(o,bin)
  }
  add('白色折叠洗衣篮',/^白筐 · /,'翻找衣物',true)
  add('粉色提手脏衣筐',/^粉筐 · /,'翻找衣物',true)
  add('角落晾衣笼',/^待洗彩色衣物 |^搭在筐上的白浴巾$/,'翻找衣物',true)
  add('面盆旁的不锈钢收纳篮',/^牙刷 |^牙膏$/,'翻找洗漱用品')
  add('搁架 · 透明小盒',/^搁架 · 蜜桃软包$/,'查看盒内')
  add('小格条纹篮',/^篮中折叠织物$/,'翻找篮子')
  for(const name of ['浅网筐','帆布袋','双耳编织篮','敞口方盒']){
    const bin=by('飘窗 · '+name)
    const items=objects.filter(o=>/^飘窗 · (毛线球|包裹) /.test(o.name)&&o.initial.x>5.46&&Math.abs(o.initial.z-bin.initial.z)<.18)
    bins.set(bin,{items,label:items.some(k=>k.name.includes('毛线球'))?'翻找线团和包裹':'翻找包裹'})
    for(const o of items)owners.set(o,bin)
  }

  const stacked=o=>!o.name.includes('白浴巾')
  const home=(bin,slot)=>slot.initial.clone().sub(bin.initial).applyQuaternion(bin.quaternion).add(bin.position)
  function inside(o){
    const bin=owners.get(o)
    if(!bin||!o.visible||sim.carrying(o)&&!sim.carrying(bin))return
    const {items,stack}=bins.get(bin)
    const local=o.position.clone().sub(bin.position).applyQuaternion(bin.quaternion.clone().invert()).add(bin.initial)
    if(stack&&stacked(o)){
      if(items.some(k=>stacked(k)&&local.distanceTo(k.initial)<.018))return bin
    }else if(local.distanceTo(o.initial)<.023)return bin
  }
  const contents=bin=>bins.get(bin)?.items.filter(o=>inside(o)===bin)||[]
  function stackClothes(bin,skip,put){
    const {items,stack}=bins.get(bin)
    if(!stack)return
    let index=0
    for(const o of items){
      if(o===skip||!stacked(o)||o!==put&&inside(o)!==bin)continue
      const at=home(bin,items[index++])
      if(o===put||o.position.distanceToSquared(at)>.000001)move(o,at,bin.quaternion)
    }
  }
  function pickup(o){
    const bin=inside(o)
    if(bin)stackClothes(bin,o)
  }
  function restore(o){
    const bin=owners.get(o)
    if(bin){
      move(o,home(bin,o),bin.quaternion)
      stackClothes(bin,null,o)
    }else if(bins.has(o))stackClothes(o)
  }
  function browse(bin){
    const items=contents(bin).reverse()
    if(!items.length){toast('里面已经空了');return}
    const s=dialog(bin.name,'<p>选一件拿出来。对准原来的容器按空格就能放回。</p>')
    const icons=itemIcons(api.studio,items)
    for(const [i,o] of items.entries()){
      const name=document.createElement('span')
      name.textContent=o.name
      const btn=document.createElement('button')
      btn.className='basket-item'
      const pick=document.createElement('b')
      pick.textContent='拿起'
      btn.append(icons[i],name,pick)
      btn.setAttribute('aria-label','拿起'+o.name)
      btn.onclick=()=>{
        close()
        if(held()||inside(o)!==bin){toast('里面的物品有变化，请重新打开');return}
        api.take(o)
      }
      s.append(btn)
    }
  }
  function action(o,h){
    if(!o)return
    const bin=bins.has(o)?o:inside(o)
    if(!bin)return
    if(!h&&contents(bin).length)return {label:bins.get(bin).label,run:()=>browse(bin)}
    if(h&&owners.get(h)===bin)return {label:'放回'+bin.name,space:true,run:()=>{
      if(held()!==h)return
      api.release()
      api.linen.restore(h)
      restore(h)
      toast(h.name+' 已放回')
    }}
  }
  return api.baskets={inside,contents,pickup,restore,action}
}

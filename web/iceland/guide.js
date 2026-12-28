// Suggested walking lines. They are not rails or automatic movement.
// Every edge is walked in both directions against the live geometry in
// tests/iceland-ramble.cjs. Arbitrary pins still get a direct bearing.
import walks from './itineraries.json'
import {chartRoads} from './chart-roads.js'
import {saebolWalk,coastVerge} from './saebol-walk.js'
import {MathUtils} from 'three'
import {berths,threshold,local,en,underHouse} from './mooring.js'
import {footstep} from './ramble.js'

const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v)
const here=p=>[p.e,p.n]
const line=id=>walks.find(([key])=>key===id)[2]
const road=id=>chartRoads.find(q=>q.id===id).coords
// Through walks have no aircraft attached. The coast joins the marked
// town square to the north path via Route 54. The riverside turn on
// the south bank has to be approached from behind the rope.
const north=road(473963275)
const junction=(way,p)=>way.findIndex(([e,n])=>e===p[0]&&n===p[1])
const trail=line('north')
export const through=[
  ['coast',null,[...saebolWalk(line('village'),road),...coastVerge(),
    ...north.slice(0,junction(north,trail.at(-1))+1)]],
  ['crossing',null,north.slice(junction(north,trail[25]),junction(north,trail[16])+1)],
  ['mouth',null,[line('hairpin')[0],[46,-30.25],line('jet')[0]]],
  // The short return at the east end is the only opening in the railing
  // between the concrete apron and the lower steel landing.
  ['gravel',null,[line('high')[8],[28.49,-30.88],[29.21,-29.89],[28.26,-28.37],[25.69,-27.10]]]
]
const routes=[...walks,...through]
const place=(name,id,i=-1)=>{
  const [e,n]=routes.find(([key])=>key===id)[2].at(i)
  return {name,e,n}
}
// The lower trail terminates on open ground inside the rope. Photos
// 84 and 137 face the two drops from near this end of the trail.
export const lowerVista={...place('下瀑步道','high'),vista:'双瀑近景'}
const falls=[place('上瀑观景台','high',1),place('越溪旧桥','north',6),
  lowerVista,place('红屋牧场','overland')]
// The camera for photo 99 predates the current steel stairs. The nearest
// open sightline is one metre east, on the central landing of the deck.
export const vista={...place('山瀑同框','high',6),vista:'山瀑同框'}
// The historic camera in #32 sits above today's deck. A visitor walks
// three metres forward to see the bar over the front rail at eye level.
export const barVista={...place('上瀑石滩','gravel'),vista:'上瀑石滩',radius:.29}
export function vistaAt(p){
  if(!p||p.deck)return null
  if(p.kind==='steel'&&Math.abs(p.h-18.97)<.24&&distance(here(p),here(vista))<1.35)return vista
  if(p.kind==='steel'&&Math.abs(p.h-17.61)<.17&&distance(here(p),here(barVista))<.69)return barVista
  if(Math.abs(p.h-3.4)<.24&&distance(here(p),here(lowerVista))<1.27)return lowerVista
  return null
}
export const atVista=p=>!!vistaAt(p)
export function vistaCamera(aspect,p){
  // Keep both the left channel and the summit in portrait. Framing
  // adjusts the field of view, never the walker or the terrain.
  const base=aspect<1?78:67
  const spot=vistaAt(p)
  if(spot===barVista){
    const bearing=Math.atan2(4.48-p.e,5.22-p.n)
    const vfov=Math.min(103,Math.max(48.4,2*Math.atan(.485/aspect)*180/Math.PI))
    return {bearing,lens:vfov/base,pitch:-.158}
  }
  if(spot===lowerVista){
    // The middle rock splits the two curtains. Keep the bearing tied
    // to it when the visitor stands off centre. Portrait widens to fit
    // the two outer lips without changing the eye or hiding the ropes.
    const focus=MathUtils.lerp(6.37,7.04,MathUtils.smoothstep(aspect,1.44,1.76))
    const bearing=Math.atan2(61-p.e,focus-p.n)
    const vfov=Math.min(108,Math.max(35.3,2*Math.atan(.422/aspect)*180/Math.PI))
    return {bearing,lens:vfov/base,pitch:.064}
  }
  const vfov=Math.min(108,Math.max(67*.781,2*Math.atan(.604/aspect)*180/Math.PI))
  const bearing=MathUtils.lerp(-.234,-.114,MathUtils.smoothstep(aspect,1.07,1.63))
  return {bearing,lens:vfov/base,pitch:-.025}
}
const river=[vista,place('北岸观瀑','north',11)]
const houses=[place('西屋门廊','west'),place('东屋门廊','east')]
const shore=[place('河口观瀑','jet',0),river[0]]
const town=['村西草坪','南街转角','石堤小径','西岸草坡'].map((s,i)=>place(s,'village',[0,4,10,15][i]))
const village=place('峡湾小镇','village',0)
export function landmarks(p){
  if(p.e>1500&&p.e<2750&&Math.abs(p.n)<740)return town.concat(vista,falls[1],falls[3],shore[0])
  if(p.n>315)return falls.concat(houses,vista,village)
  return falls.concat(p.e>48?shore:river,p.e>48?river[1]:shore[0],village,barVista)
}
export function reached(p,target,{gap,left}){
  if(left>=2.5)return false
  return target.vista?gap<(target.radius??.64)&&vistaAt(p)?.vista===target.vista:gap<1.4
}

function closest(a,b,p){
  const x=b[0]-a[0],y=b[1]-a[1]
  const t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1)))
  return [a[0]+t*x,a[1]+t*y]
}
function reaches(data,site,p,goal){
  const [x,z]=local(site,...goal),dx=x-p.x,dz=z-p.z
  const count=Math.ceil(Math.hypot(dx,dz)/.078)
  let q=p
  for(let i=0;i<count;i++){
    q=footstep(data,site,q,dx/count,dz/count)
    if(!q)return false
  }
  return true
}
export function directions(data,site,p,dest){
  if(!dest.name)return {...dest}
  const nodes=new Map()
  function get(pair){
    const id=pair.join(',')
    if(!nodes.has(id))nodes.set(id,{pair,edges:new Set(),cost:Infinity})
    return nodes.get(id)
  }
  function join(a,b){
    if(a===b)return
    a.edges.add(b);b.edges.add(a)
  }
  const doorstep=get(en(site,threshold,-site.end-.2))
  const idx=berths.findIndex(b=>distance(here(site),here(b))<.04&&Math.cos(site.yaw-b.yaw)>.999)
  const start=p.deck?doorstep:get(here(p))
  const pos=here(p),target=get(here(dest))
  const options=[]
  for(const [,k,points] of routes){
    let a=k===idx?doorstep:null
    for(const pair of points){
      const b=get(pair)
      if(a&&!b.edges.has(a)){
        // A custom landing may occupy one of the trail segments.
        const near=closest(a.pair,pair,here(site))
        let clear=true
        if(distance(near,here(site))<14&&a!==doorstep){
          const steps=Math.ceil(distance(a.pair,pair)/.32)
          for(let i=0;i<=steps;i++){
            const f=i/(steps||1)
            const [x,z]=local(site,a.pair[0]*(1-f)+pair[0]*f,a.pair[1]*(1-f)+pair[1]*f)
            if(underHouse(site,x,z)){clear=false;break}
          }
        }
        if(clear){
          join(a,b)
          if(!p.deck){
            const xy=closest(a.pair,pair,pos),d=distance(xy,pos)
            if(d<6.5)options.push({a,b,d,xy})
          }
        }
      }
      a=b
    }
  }
  if(!p.deck)for(const {a,b,xy} of options.sort((a,b)=>a.d-b.d)){
    if(!reaches(data,site,p,xy))continue
    const next=get(xy)
    join(start,next);join(next,a);join(next,b)
    break
  }
  // Only follow verified vector segments, no raster search on the render thread.
  const active=new Set([start])
  start.cost=0
  while(active.size){
    let q
    for(const node of active)if(!q||q.cost>node.cost)q=node
    if(q===target)break
    active.delete(q)
    for(const edge of q.edges){
      const cost=q.cost+distance(q.pair,edge.pair)
      if(cost>=edge.cost)continue
      edge.cost=cost;edge.previous=q;active.add(edge)
    }
  }
  if(!Number.isFinite(target.cost))return {...dest}
  const path=[]
  for(let node=target;node;node=node.previous)path.unshift(node.pair)
  if(!p.deck&&path.length>1)path.shift()
  return {...dest,path}
}
// Check the heights actually walked on a leg. Interpolating just its two
// end points can put a rising approach to a bridge beneath the deck.
function sameFloor(samples,pos,h){
  if(!samples||!Number.isFinite(h))return true
  for(let i=1;i<samples.length;i++){
    const a=samples[i-1],b=samples[i]
    const q=closest(a,b,pos)
    if(distance(q,pos)>.224)continue
    const t=distance(a,q)/(distance(a,b)||1)
    if(Math.abs(a[2]+(b[2]-a[2])*t-h)<.34)return true
  }
  return false
}
export function guidance(p,target){
  const goal=here(target),pos=here(p),gap=distance(goal,pos)
  const path=target.path
  if(!path)return {aim:goal,left:gap,gap}
  // Half the longest running stride at the 65 ms frame cap is 16.12 cm.
  // Leave a little margin, but don't aim through a rail at a tight bend.
  const corner=.17
  // A walker can leave the trail for a photo, then join it several bends
  // later. Snap only on the recorded line and level, in order, avoiding
  // unvisited shortcuts between adjacent hairpins or across a river.
  if(target.legs&&path.length>1&&distance(pos,path[0])>corner){
    const on=(i)=>distance(pos,closest(path[i],path[i+1],pos))<=corner&&
      sameFloor(target.legs[path.length-2-i],pos,p.h)
    const current=target.legs[path.length-1]
    if(distance(pos,closest(current[0],current.at(-1),pos))>corner&&!on(0)){
      let ahead=0
      for(let i=1;i+1<path.length&&ahead<96&&i<96;i++){
        ahead+=distance(path[i-1],path[i])
        if(on(i)){path.splice(0,i);break}
      }
    }
  }
  while(path.length>1){
    const [a,b]=path
    const near=closest(a,b,pos)
    const turn=distance(pos,a)<=corner
    if(!turn&&!(distance(pos,near)<corner&&distance(near,a)>.16))break
    if(target.legs&&!sameFloor(target.legs[path.length-(turn?1:2)],pos,p.h))break
    path.shift()
  }
  let left=distance(pos,path[0])
  for(let i=1;i<path.length;i++)left+=distance(path[i-1],path[i])
  return {aim:path[0],left,gap}
}

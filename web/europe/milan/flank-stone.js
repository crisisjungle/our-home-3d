// Surface samples on the north flank, with a separate outline for each
// legible jamb statue. The camera is positive local Z. Widths on the sheet
// are measured in a 77-pixel strip, in order from the head to the feet.
// The photographs constrain the fronts. Thickness and hidden folds are estimates.
import patches from './flank.json' with {type:'json'}
import depths from './flank-depth.json' with {type:'json'}
import profiles from './flank-profiles.json' with {type:'json'}
import {head} from './sculpture.js'
import {TAU,marble,trim,lintel,CARVE} from './stone.js'

export const FLANK=34,RELIEF=35
const white=0xffffff
const clamp=u=>Math.max(0,Math.min(1,u))
const mix=(a,b,t)=>a+(b-a)*t
const fields=new Map()
export function uv(tag,u,v){
  const [x,y,w,h]=patches[tag]
  return [(x+.5+(w-1)*clamp(u))/3072,(y+.5+(h-1)*clamp(v))/3328]
}
function height(tag,u,v){
  const raw=depths[tag]
  if(!raw)return 0
  if(!fields.has(tag))fields.set(tag,atob(raw[2]))
  const pixels=fields.get(tag)
  const [w,h]=raw,s=clamp(u)*(w-1),t=clamp(v)*(h-1)
  const i=Math.min(w-2,Math.floor(s)),j=Math.min(h-2,Math.floor(t))
  const line=y=>mix(pixels.charCodeAt(y*w+i),pixels.charCodeAt(y*w+i+1),s-i)
  return (mix(line(j),line(j+1),t-j)-127.5)/127.5
}

export function patch(b,tag,x,y,z,w,h,kind=FLANK){
  b.face([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],
    white,kind,[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>uv(tag,u,v)))
}

// Rows are ordered from the floor up. Reverse the sweep in the extrados
// of an arch if necessary. A surface is local, including under Stone.at.
export function mesh(b,tag,nu,nv,point,kind=FLANK){
  const start=b.uv.length,coords=[]
  const rows=Array.from({length:nv+1},(_,j)=>Array.from({length:nu+1},(_,i)=>{
    const [x,y,z,u=i/nu,v=j/nv]=point(i/nu,j/nv,i,j)
    coords.push(uv(tag,u,v))
    return [x,y,z]
  }))
  b.skin(rows,white,kind,false)
  for(let k=0;k<coords.length;k++){
    b.uv[start+3*k]=coords[k][0]
    b.uv[start+3*k+1]=coords[k][1]
  }
}

export function relief(b,tag,x,y,z,w,h,d=.058){
  if(!b.level)return patch(b,tag,x,y,z,w,h,RELIEF)
  const detailed=b.level===2
  const [nu,nv]=depths[tag]||[24,27]
  const mul=detailed?1:.32
  mesh(b,tag,Math.round(nu*mul),Math.round(nv*mul),(u,v)=>{
    const border=clamp(14*Math.min(u,v,1-u,1-v))
    const depth=d*(.68+.865*height(tag,u,v))*border
    return [x+w*(u-.5),y+h*(v-.5),z+depth]
  },RELIEF)
}

const levels=[.046,.135,.212,.324,.446,.584,.729,.872,.983]
const plain=[[29,48],[28,49],[16,60],[9,68],[10,67],[16,62],[19,58],[18,59],[17,58]]
const carrier=[[17,52],[13,64],[8,72],[5,70],[7,63],[15,60],[12,61],[15,57],[18,62]]
const leaning=[[31,56],[30,56],[17,58],[12,62],[7,62],[9,63],[19,61],[24,64],[15,63]]
const armour=[[31,50],[26,53],[15,62],[13,65],[16,64],[10,69],[17,56],[17,54],[16,59]]
const shield=[[24,47],[22,47],[14,63],[8,72],[10,69],[21,62],[20,64],[22,63],[21,60]]
const outlines={
  central0:[[11,34],[12,44],[8,53],[7,58],[3,58],[2,62],[6,66],[19,70],[18,65]],
  central1:[[39,52],[37,52],[21,57],[14,61],[19,70],[14,74],[6,61],[2,60],[4,54]],
  central2:[[29,45],[28,44],[21,50],[17,76],[2,64],[10,52],[14,50],[18,43],[18,52]],
  central3:[[26,45],[24,46],[9,63],[9,58],[12,59],[14,57],[19,56],[19,53],[19,53]],
  central4:[[27,44],[23,45],[10,59],[7,57],[8,54],[7,56],[12,56],[14,54],[21,51]],
  central5:leaning,central6:[[31,49],[29,47],[13,62],[7,66],[9,64],[12,62],[21,53],[20,54],[16,56]],
  upper0e:leaning,upper0w:shield,upper1e:shield,upper1w:armour,upper2e:armour,upper2w:shield,
  upper3e:armour,upper3w:armour,upper4e:shield,upper4w:armour,upper5e:armour,upper5w:leaning,
  upper6e:armour,upper6w:armour,
  west0:[[49,63],[46,61],[32,61],[24,61],[26,65],[25,68],[29,54],[26,51],[29,52]],
  west1:[[36,53],[35,54],[20,57],[14,64],[12,64],[10,56],[12,54],[16,53],[21,50]],
  west2:leaning,west3:[[30,45],[29,46],[23,55],[15,58],[17,55],[19,52],[19,54],[17,55],[16,59]],
  west4:leaning,west5:leaning,west6:plain,
  cornerProphet0:[[32,49],[31,48],[9,61],[7,60],[10,63],[12,66],[13,62],[16,57],[17,58]],
  cornerProphet1:[[31,47],[32,48],[21,61],[16,61],[14,59],[15,59],[16,59],[14,55],[16,57]],
  bearer0:carrier,bearer1:carrier,bearer2:carrier,bearer3:carrier
}

function section(line,t){
  const k=levels.findIndex(f=>f>=t)
  if(k===0)return line[0].map(p=>mix((line[0][0]+line[0][1])*.5,p,Math.sqrt(t/levels[0])))
  if(k<0)return line.at(-1)
  const u=(t-levels[k-1])/(levels[k]-levels[k-1])
  return line[k].map((x,i)=>mix(line[k-1][i],x,u))
}

// Turn toward the observed side of each bracket. Head centres follow
// the hand-traced photo contours. These are posture studies, not labels.
const faceTurn={
  '39e':[.29,-.97,.55,1.34],'39w':[-.86,0,0,0],
  '38e':[-.23,.38,-.62,0],'38w':[.351,-.64,0,0],
  '37e':[.703,.64,.781,-.416],'37w':[.211,-.788,-.131,.177],
  '36e':[-.475,.808,.714,-.178],'36w':[-.871,-.611,-.218,.162],
  '35e':[.765,.752,-.52,.128],'35w':[-.493,-.486,-.141,-.748],
  '34e':[-.41,-.24,-.199,-.76],'34w':[-.994,-.292,-1.171,-.391],
  '33e':[.61,.242,.17,.646],'33w':[-.31,-.363,-.166,.208]
}
const angle={
  central0:-.38,central1:.41,central2:-.318,central3:-.368,central4:.355,central5:-.159,central6:.479,
  west0:.711,west1:.13,west2:.344,west3:.24,west4:.16,west5:.29,west6:-.43,east1:-.82,
  cornerProphet0:.146,cornerProphet1:-.2,
  upper2e:-.514,upper2w:.874,upper3e:.33,upper3w:-.3,upper4e:.511,upper4w:-.329
}
const raised=new Set(['39e3','38e1','34e3'])
const beards=new Set(['39e1','37w2','36e1','36e3','35w2','34e2','33w3','central0','central2','central3','central4','cornerProphet1'])
function portrait(b,tag,line,x,y,z,w,h){
  const a=angle[tag]??faceTurn[tag.slice(0,3)]?.[+tag[3]]??0
  const cx=x+w*((line[0][0]+line[0][1])/154-.5)
  if(b.level===2){
    b.at(cx,y,z+.044,0,t=>head(t,false,beards.has(tag),a,false,true),h,h,h)
  }else{
    b.at(cx,y,z+.038,a,t=>{
      t.shaft(0,0,0,[[.772,.041],[.842,.036],[.861,.043],[.887,.051],
        [.953,.054],[.98,.037],[.995,.012],[.996,0]],8,marble,0,CARVE)
      t.rod([0,.924,.051],[0,.899,.073],.012,marble,6,.008,CARVE)
    },h,h,h)
  }
}

// Indexed front and return skins meet along the silhouette. A small
// differential relief comes from the local contrast, never the sky or
// the lamp behind it. The unseen reverse is stone with no mirrored faces.
export function carving(b,tag,x,y,z,w,h,d){
  const line=profiles[tag]||outlines[tag]||plain
  const photo=!!patches[tag]
  const n=b.level===2?18:b.level?9:5,rings=b.level===2?34:b.level?15:9
  const bearing=tag.startsWith('bearer')
  const modelHead=!bearing&&!raised.has(tag)
  if(modelHead)portrait(b,tag,line,x,y,z,w,h)
  function point(u,v,reverse){
    v*=modelHead?.88:.9992
    const t=1-v,[left,right]=section(line,t)
    const a=(reverse?1:0)*Math.PI+Math.PI*u
    const f=mix(left,right,(Math.cos(a)+1)*.5)/77
    const collar=modelHead?.41+.59*clamp((t-.12)/.099):1
    const radius=d*collar*(bearing?.94:Math.max(.46,Math.min(1,(right-left)/47)))
    const face=photo&&!reverse?.051*height(tag,f,v):0
    const folds=.022*clamp((t-.23)/.3)*Math.cos(16*a+t*3.53+.5*Math.sin(6.27*t+4*a))
    const relief=(radius+face+folds)*Math.sin(a)
    const drop=t<.046?Math.sqrt(t/.046):1
    return [x+(f-.5)*w,y+h*v,z+relief*drop,f,v]
  }
  const plainHalf=reverse=>b.skin(Array.from({length:rings+1},(_,j)=>
    Array.from({length:n+1},(_,k)=>point(k/n,j/rings,reverse).slice(0,3))),marble,CARVE,false)
  if(photo)mesh(b,tag,n,rings,(u,v)=>point(u,v,false),RELIEF)
  else plainHalf(false)
  plainHalf(true)
  // Close the cut across the shoulders and the bearing at the base.
  for(const v of [0,1]){
    const centre=point(0,v,false).slice(0,3)
    centre[0]=(centre[0]+point(1,v,false)[0])/2
    for(const back of [false,true])for(let k=0;k<n;k++)
      b.face(centre,point(k/n,v,back),point((k+1)/n,v,back),null,lintel,CARVE)
  }
  if(modelHead){
    const [l,r]=line[1]
    const mid=x+w*((l+r)/154-.5)
    b.shaft(mid,y+h*.831,z,[[0,.102],[.037,.116],[.071,.083],[.105,.063],[.11,0]],8,lintel,0,CARVE)
  }
}

export function consoleStone(b,tag,x,y,z,w,h,d){
  const profile=[[0,.071],[.121,.257],[.314,.341],[.472,.386],[.733,.459],[.832,.489],
    [.887,.433],[.905,.485],[.94,.5],[1,.489]]
  mesh(b,tag,b.level===2?15:8,profile.length-1,(u,v,i,j)=>{
    const [q,r]=profile[j],angle=(u-.5)*Math.PI
    const depth=(d+(b.level===2?.057*height(tag,u,q):0))*Math.cos(angle)*2*r
    return [x+w*r*Math.sin(angle),y-h*(1-q),z+depth,u,q]
  },RELIEF)
  b.box(x,y-.029,z,w*.931,.058,d*1.694,trim,CARVE)
  b.shaft(x,y-h,z,profile.map(([q,r])=>[q*h,r*w*.82,lintel,d*.69*r]),8,marble,TAU/16,CARVE)
}

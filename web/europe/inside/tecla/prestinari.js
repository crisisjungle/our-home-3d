// Vallardi pl. XXX at four metres per 1014 scan pixels. Local U increases
// to the right, D points out of the east wall. The scan's base line and
// centre correct for the page skew before placing independent subjects.
import survey from './prassede.json' with {type:'json'}
import samples from './prestinari.bin'
import {mix,soft,ivory,pi} from './stonework.js'
const {plates,sections,fields,ppm}=survey
export const Y=y=>(2611-y)/ppm
const X=(x,y)=>(x-820-(2611-y)*.0043)/ppm
function engraved(a,id,x,y,d,u,v,gain=1){
  const [,b,,t]=plates[id]
  return a.at(id,x,y,d,u,b+t-v,gain)
}
export function tablet(a,id,x,X,y,Y,d,gain=1){
  const [l,t,r,b]=plates[id]
  a.k.grid(a.mat,1,1,(u,v)=>engraved(a,id,mix(x,X,u),mix(y,Y,v),d,mix(l,r,u),mix(b,t,v),gain))
}
function highRelief(a){
  const {k,mat,block}=a
  const [w,h,offset,base,step]=fields.cross
  const [l,t,r,b]=plates.cross
  block(-.94,.941,Y(b),Y(t),.041,.335,ivory)
  k.grid(mat,w-1,h-1,(u,v)=>{
    const x=mix(l,r,u),y=mix(b,t,v)
    const index=offset+Math.round((1-v)*(h-1))*w+Math.round(u*(w-1))
    const d=base+samples[index]*step
    return engraved(a,'cross',X(x,y),Y(y),d,x,y,.98+.119*Math.min(1,(d-.346)/.388))
  })
  // The bottom edge of the two capes projects in front of the central
  // table. Close the visible underside and edges as they turn into stone.
  const boundary=(u,v,axis,j)=>{
    const i=axis===0?j*(w-1):Math.round(u*(w-1))
    const q=axis===1?j*(h-1):Math.round(u*(h-1))
    const x=mix(l,r,i/(w-1)),y=mix(t,b,q/(h-1))
    const d=base+samples[offset+q*w+i]*step
    return [...a.point(X(x,y),Y(y),mix(.321,d,v)),u,v,.74+.21*v]
  }
  for(const side of [0,1]){
    k.grid('dusk',w-1,1,(u,v)=>boundary(u,v,1,side),soft)
    k.grid('dusk',h-1,1,(u,v)=>boundary(u,v,0,side),soft)
  }
}

function portrait(a,key,d){
  const {k,mat,point}=a
  const rows=sections[key],m=rows.length-1
  const ring=(u,v,rear)=>{
    const i=Math.round((1-v)*m),[y,L,R,t]=rows[i]
    const f=(u-.5)*pi
    const x=mix(L,R,.5+.5*Math.sin(f))
    const back=rear?-.79:1
    const depth=d+back*Math.cos(f)*t
    return rear?[...point(X(x,y),Y(y),depth),u,v]:
      engraved(a,key,X(x,y),Y(y),depth,x,y,.87+.164*Math.cos(f))
  }
  k.grid(mat,12,m,(u,v)=>ring(u,v,false))
  k.grid('dusk',7,m,(u,v)=>ring(u,v,true),ivory)
  for(const i of [0,1])k.grid('dusk',12,1,(u,v)=>{
    const p=ring(u,i,false),q=ring(u,i,true)
    return [mix(p[0],q[0],v),mix(p[1],q[1],v),mix(p[2],q[2],v),u,v]
  },soft)
}
export function prestinari(a){
  const {rib,oval,block}=a
  highRelief(a)
  for(const id of Object.keys(sections)){
    const d=id==='pope'||id==='reader'?.727:.788
    portrait(a,id,d)
  }
  // Triple cross and the raised palm. Its arms are free of the niche.
  rib([[-1.362,3.151,.894],[-1.377,4.455,.914],[-1.38,4.681,.901]],.012,ivory)
  for(const [y,w] of [[4.421,.096],[4.52,.075],[4.621,.047]])
    rib([[-1.377-w,y,.914],[-1.377+w,y,.914]],.009,ivory)
  oval(-1.721,4.63,.843,.036,.074,.033)
  block(-1.865,-1.373,Y(1822),Y(1798),.436,.933,ivory)
  tablet(a,'label',-1.849,-1.368,Y(1819),Y(1800),.938)
  block(1.348,1.851,Y(1821),Y(1797),.421,.924,ivory)
  // The narrow span of the warrior's ankles bears on individual boots.
  for(const q of [-1,1])oval(.015+q*.091,Y(617),.814,.064,.043,.105)
}

export function capital(a,x,d,sign){
  const {k,mat,rib,block}=a
  const key=sign<0?'capL':'capR'
  const [l,t,r,b]=plates[key]
  k.grid(mat,16,6,(u,v)=>{
    const radius=.151+.077*v**1.86
    const dx=Math.sin(2*pi*u),dz=Math.cos(2*pi*u)
    return engraved(a,key,x+dx*radius,Y(mix(1178,1081,v)),d+dz*radius,
      mix(l,r,.5+.48*dx),mix(b,t,v),.94+.07*dz)
  })
  for(let j=0;j<8;j++){
    const t=j*pi*.25
    const local=(r,y,da=0)=>[x+r*Math.sin(t+da),y,d+r*Math.cos(t+da)]
    rib([local(.139,5.664),local(.172,5.799,.02),local(.211,5.84,.012),
      local(.224,5.844,-.075),local(.231,5.798,-.147)],[.009,.045,.039,.02,.014],0x3b322d,'dusk',5)
    rib([local(.148,5.705,-.276),local(.175,5.879,-.16),
      local(.224,5.958,-.192),local(.24,5.915,-.225)],[.012,.025,.027,.012],0x473e39,'dusk',5)
  }
  block(x-.207,x+.207,Y(1098),Y(1079),d-.212,d+.215,0x473e3b)
}

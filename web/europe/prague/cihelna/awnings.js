import {axes,ash,iron,lead} from './skin.js'
import {frame,lerp,mix} from '../vitus/mesh.js'
import {bottom,quayPoint} from './quay.js'

export const period=ref=>ref===27452?'film':ref==='brickTour'?'tour':ref==='brickApril'?'april':ref==='brickAugust'?'august':'mesh'
const white=[.795,.784,.734],canvas=[.638,.573,.464],rail=[.523,.519,.497],blue=[.033,.046,.066]
const first=axes.R1,mid=axes.R2
const tent=(L,R,end,top)=>({L,R,end,top})
const row=(axis,points)=>points.map(([u,v,w,d])=>[axis.plan(u,v),axis.plan(w,d)])
const early=row(first,[[.35,1.965,.679,7.567],[8.973,1.521,9.27,7.02],[16.879,1.109,17.28,6.558]])
const last=[mid.plan(5.845,.961),mid.plan(5.583,6.505)]
const summer=[
  tent(early[0],early[1],6.131,8.075),tent(early[1],early[2],6.027,7.982),
  tent(early[2],last,5.982,7.964)]
// Two groups in the 2026 frames share the southern fold. The April
// orthophoto exposes eight otherwise hidden tables at the Charles Bridge end.
const april=row(first,[[4.51,2.667,4.757,6.68],[12.547,2.181,12.816,6.295],[20.399,1.317,20.54,5.951]])
const north=row(mid,[[8.44,1.591,8.377,5.883],[16.31,1.583,16.201,5.851]])
const recent=[...april,...north]
function fold(points){
  return points.slice(1).map((v,i)=>tent(points[i],v,5.984,7.627))
}
const film=row(mid,[[-.489,1.331,-.692,6.158],[5.165,1.257,5.051,6.033],[10.852,1.288,10.731,6.121],[16.212,1.317,16.111,6.113]])
const filmCover=[tent(early[0],early[1],5.883,7.101),tent(early[1],film[0],5.852,7.022),...film.slice(1).map((p,i)=>tent(film[i],p,5.944,7.073))]
// Shorter folds in the operator's panoramas. Several ties are
// seen from both ends. The two ends use the nearest aerial alignment.
const openDay=[
  ...row(first,[[4.573,2.63,4.85,6.73],[9.32,2.222,9.46,6.58],[14.48,1.824,14.672,6.338]]),
  ...row(mid,[[.673,1.456,.459,6.182],[3.828,1.391,3.72,6.146],[8.476,1.352,8.421,6.058],[12.958,1.31,12.832,6.128],[16.343,1.584,16.417,5.89]])
]
const parasols=[['R2',19.216,3.864,1.75,5.994,6.932],['R3',1.48,3.77,1.763,6.12,7.061],['R3',7.498,4.324,1.782,6.114,7.045]]
const plans={
  mesh:{tents:summer,parasols:[['R2',8.29,2.11,1.409,5.97,6.814],['R2',8.16,4.982,1.411,5.98,7.151],
    ['R2',14.297,4.975,1.514,5.972,6.993],['R3',.251,3.975,1.851,6.14,6.959],['R3',4.208,4.11,1.959,6.16,6.974],['R3',8.276,4.114,1.913,6.035,6.873]]},
  tour:{tents:openDay.slice(1).map((p,i)=>tent(openDay[i],p,6.413,7.956)),parasols},
  april:{tents:fold(recent),parasols},
  august:{tents:fold(recent),parasols:[['R1',2.468,5.164,1.721,6.13,7.085],['R2',18.86,2.17,1.694,6.006,6.914],
    ['R3',.035,4.631,1.691,5.82,6.857],['R3',3.409,4.617,1.639,5.968,6.938],['R3',6.935,4.575,1.566,5.974,6.874],['R4',.127,3.33,1.894,6.12,7.147]]},
  film:{tents:filmCover,parasols:[['R2',19.319,4.342,2.528,5.947,7.934],['R3',3.473,4.275,2.322,5.886,7.48]]}
}
const v3=([x,z],y)=>[x,y,z]
const neutral=[.351,.333,.297]
function frameFoot(b,foot,xz,top){
  let [x,z]=xz
  const entry=quayPoint(x,z)
  if(!entry)throw Error('Cihelná · canopy post off deck')
  if(entry.wall<.789){
    const f=entry.r.r
    x+=f.dz*(.789-entry.wall)
    z-=f.dx*(.789-entry.wall)
    b.line('solid',[x,top-.036,z],v3(xz,top-.036),.033,5,rail)
  }
  const y=bottom(x,z)
  foot.push([x,z,y,top])
  b.post('solid',x,z,.034,y,top,7,rail)
  b.lathe('solid',x,y,z,[[0,.184],[.025,.181],[.052,.089],[.087,.075]],8,lead)
  b.post('solid',x,z,.045,y+.36,y+.49,8,ash)
}
function festoon(b,p,q){
  const n=Math.round(Math.hypot(...p.map((v,i)=>q[i]-v))/1.05)
  b.line('solid',p,q,.011,4,iron)
  for(let i=0;i<n;i++){
    const [x,y,z]=lerp(p,q,(i+.5)/n)
    b.post('solid',x,z,.029,y-.055,y+.008,6,iron)
    b.lathe('bulb',x,y-.093,z,[[0,0],[.013,.03],[.041,.032],[.05,.019]],7,[1.,.513,.206])
  }
}
function canopy(b,foot,triangles,t,continueFold,old){
  const {L,R,end,top}=t
  const length=Math.hypot(R[0][0]-L[0][0],R[0][1]-L[0][1])
  const at=(s,v,h)=>v3(lerp(lerp(L[0],L[1],v),lerp(R[0],R[1],v),s),h)
  const skin=old?canvas:white
  const corners=[at(0,0,end),at(1,0,end),at(1,1,end),at(0,1,end)]
  const a=at(.253,.5,top),c=at(.747,.5,top)
  const flat=([x,y,z],d)=>[x,y-d,z]
  function hip(p,q,u,v){
    const n=4
    const pos=(s,t)=>{
      const pt=lerp(lerp(p,q,s),lerp(u,v||u,s),t)
      pt[1]-=.249*(4*t*(1-t))*Math.min(1,(top-end)*.75)
      return pt
    }
    for(let i=0;i<n;i++){
      const low=i/n,high=(i+1)/n
      const face=[pos(0,low),pos(1,low),pos(1,high),...(v||i!==n-1?[pos(0,high)]:[])]
      const value=skin.map(y=>y*(.839+.141*low))
      b.face('cloth',face[0],face[1],face[2],face[3],value)
      triangles.push(face.slice(0,3))
      if(face.length===4)triangles.push([face[0],face[2],face[3]])
    }
    b.rail('cloth',Array.from({length:n+1},(_,i)=>pos(0,i/n)),.013,4,neutral)
  }
  hip(corners[0],corners[1],a,c)
  hip(corners[1],corners[2],c)
  hip(corners[2],corners[3],c,a)
  hip(corners[3],corners[0],a)
  b.line('cloth',a,c,.036,7,white)
  for(const i of corners.keys()){
    if(continueFold&&(i===0||i===3))continue
    const delta=L===april[0]||L===openDay[0]?.037:.012
    const f=at(i===0||i===3?delta:.988,i<2?.018:.982,end)
    frameFoot(b,foot,[f[0],f[2]],end-.025)
  }
  for(let i=0;i<4;i++){
    if(i===3&&continueFold)continue
    const p=corners[i],q=corners[(i+1)%4]
    const obj=frame([p[0],p[2]],[q[0],q[2]])
    b.prism('cloth',obj,0,obj.w,end-.147,end,-.012,.009,skin)
    b.prism('cloth',obj,0,obj.w,end-.168,end-.143,-.012,.018,rail)
    const n=Math.max(3,Math.round(obj.w/1.47))
    for(let j=0;j<n;j++){
      const x=obj.w*j/n,z=obj.w*(j+1)/n
      b.line('solid',obj(x,end-.02,-.054),obj(z,end-.283,-.054),.019,4,rail)
      b.line('solid',obj((x+z)*.5,end-.151,-.079),obj((x+z)*.5,end-.151,-.03),.031,6,lead)
      b.line('solid',obj(x,end-.283,-.059),obj(z,end-.02,-.059),.019,4,rail)
    }
    if(i%2===0)festoon(b,flat(p,.188),flat(q,.188))
  }
  for(const p of [a,c]){
    const origin=flat(p,.13)
    for(const q of corners)if(Math.hypot(p[0]-q[0],p[2]-q[2])<length*.659)
      b.line('solid',flat(q,.111),origin,.025,5,lead)
    b.line('solid',p,flat(p,.551),.039,6,rail)
  }
}
function umbrella(b,foot,triangles,row,old){
  const [k,u,v,w,rim,top]=row,f=axes[k]
  const point=f(u,top,v)
  frameFoot(b,foot,f.plan(u,v),top+.026)
  const shade=old?blue:white
  const a=old?12:4
  const edge=i=>{
    const t=Math.PI*(.25+i*2/a)
    const r=w*(old?1.:Math.SQRT2)
    return f(u+r*Math.cos(t),rim,v+r*Math.sin(t))
  }
  for(let i=0;i<a;i++){
    const p=edge(i),q=edge(i+1)
    const at=(p,t)=>{
      const r=lerp(p,point,t)
      r[1]-=(old?.331:.145)*4*t*(1-t)
      return r
    }
    for(let j=0;j<4;j++){
      const face=[at(p,j*.25),at(q,j*.25),at(q,(j+1)*.25),at(p,(j+1)*.25)]
      b.face('cloth',face[0],face[1],face[2],j<3?face[3]:null,shade)
      triangles.push(face.slice(0,3))
      if(j<3)triangles.push([face[0],face[2],face[3]])
    }
    b.line('solid',f(u,top-.387,v),p,.015,4,ash)
    b.rail('cloth',Array.from({length:5},(_,j)=>at(p,j*.25)),.013,4,old?iron:rail)
    b.face('cloth',p,q,[q[0],rim-.121,q[2]],[p[0],rim-.121,p[2]],shade)
  }
}

export function awnings(b,date){
  const plan=plans[date],foot=[],triangles=[]
  plan.tents.forEach((item,j)=>canopy(b,foot,triangles,item,j>0,date==='film'))
  for(const row of plan.parasols)umbrella(b,foot,triangles,row,date==='film')
  return {foot,triangles,tents:plan.tents.length,parasols:plan.parasols.length}
}

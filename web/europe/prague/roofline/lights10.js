// Both roof lights are on the east pitch of no. 50/10. Crossbars
// divide the larger frame into the four-by-two panes seen in L20.
// Profiles of the side flashings return to the new six-sided pitch.
import {mix,lerp} from '../vitus/mesh.js'
import {shade} from './slopes.js'
import {tarnish,axes,july,porcelain,slate,mv,zinc,spine,edgeRed,trim} from './apron.js'
import measured from './forefield.json' with {type:'json'}

const board=shade(0x433237), dark=shade(0x211e20), pewter=shade(0x6c6860)
const strip=shade(0x72554b),oak=shade(0x533222)
function skylight(b,{east},small){
  const [u,d,y,w,h,tw,fall]=small?measured.single:measured.eight
  const plane=axes[2],roof=east.surfaces[1]
  function p(s,t,relief=0){
    const a=(s-.5)*w,c=(t-.5)*h
    const l=c*Math.cos(fall)+relief*Math.sin(fall)
    return plane(u+a*Math.cos(tw)-l*Math.sin(tw),y-c*Math.sin(fall)+relief*Math.cos(fall),d+a*Math.sin(tw)+l*Math.cos(tw))
  }
  const bearing=([x,h,z])=>[x,Math.max(19.893,Math.min(h-.027,roof.h(x,z)-.009)),z]
  // The IPR gutter is not parallel with the ridge. Bridge both projecting
  // lower corners to the stone course a little behind the gutter.
  function drop(s,t){
    const q=bearing(p(s,t,-.006))
    if(!small&&t>.904){
      const [x,,z]=p(s,.898,-.026)
      const f=Math.min(1,(t-.904)/.096)
      return [mix(q[0],x,f),mix(q[1],19.896,f),mix(q[2],z,f)]
    }
    return q
  }
  const corners=[[0,0],[1,0],[1,1],[0,1]]
  const uv=small?[[579,2891],[637,2877],[633,2925],[577,2943]]:
    [[1163,2633],[1322,2589],[1354,2799],[1198,2854]]
  const source=(x,t)=>july(...lerp(lerp(uv[0],uv[1],x),lerp(uv[3],uv[2],x),t))
  const rows=small?1:2,cols=small?1:4
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const l=i/cols,r=(i+1)/cols,a=j/rows,c=(j+1)/rows
    b.grid('fore',1,1,(s,t)=>p(mix(l,r,s),mix(a,c,t),-.012),
      (s,t)=>source(mix(l+.012,r-.012,s),mix(a+.014,c-.014,t)),
      small?[1.041,1.13,1.285]:[1.299,1.321,1.369])
  }
  corners.forEach((A,j)=>{
    const C=corners[(j+1)%4]
    const border=s=>lerp(A,C,s)
    const dx=(A[1]-C[1])*.044/w,dy=(C[0]-A[0])*.052/h
    const lip=(s,t)=>{
      const [x,z]=border(s)
      return p(x+dx*t,z+dy*t,.008-.021*t)
    }
    b.grid('trim',2,1,lip,null,slate)
    b.grid('trim',8,1,(s,t)=>t?drop(...border(s)):lip(s,0),null,j===2?tarnish:dark)
    b.line('trim',p(...A,.006),p(...C,.006),small?.019:.026,6,j>1?zinc:tarnish)
    b.line('trim',lip(0,1),lip(1,1),.011,5,pewter)
    if(!small&&j===2){
      const gutter=s=>{
        const [x,,z]=p(s,.801,-.058)
        return [x,19.904,z]
      }
      b.grid('trim',2,1,(s,t)=>t?drop(s,1):gutter(s),null,pewter)
      b.line('trim',p(0,1,.018),p(1,1,.018),.021,6,zinc)
    }else{
      const hem=(s,t)=>{
        const [x,z]=border(s)
        if(!t)return drop(x,z)
        const pt=p(x-1.35*dx,z-1.43*dy)
        return mv(bearing(pt),.021)
      }
      b.grid('trim',7,1,hem,null,j===0?strip:tarnish)
    }
  })
  if(!small){
    for(const t of [.488,.511])b.line('trim',p(0,t,.013),p(1,t,.013),.014,5,pewter)
    for(let i=1;i<cols;i++){
      b.line('trim',p(i/4,0,.009),p(i/4,1,.009),.025,6,board)
      b.line('trim',p(i/4,0,.036),p(i/4,1,.036),.012,5,zinc)
    }
  }else for(const s of [.31,.756])b.line('trim',p(s,.89,.007),p(s,1,.012),.016,6,slate)
  return rows*cols
}

// The small orange hood sits in the valley, behind the nearer ridge.
// A second leaded cover has unequal edges and three raised seams.
function covers(b,east){
  const f=axes[2],roof=east.surfaces[0]
  const down=p=>[p[0],roof.h(p[0],p[2])-.032,p[2]]
  const u=5.072
  function shoulder(s,t){
    const x=u+s*mix(.692,.534,t)-.091*t
    const d=mix(-2.027,-.523,t)+.081*s
    return f(x,mix(22.295,22.399,t)-Math.abs(s)*.388,d)
  }
  for(const dir of [-1,1]){
    const panel=(s,t)=>shoulder(s*dir,t)
    // Use the three cropped rows visible on the actual hood.
    b.grid('fore',3,4,panel,(s,t)=>porcelain(1633-34*s+12*t,2609+21*s+9*t),dir<0?1.313:1.148)
    b.face('trim',panel(0,0),panel(1,0),down(panel(1,0)),down(panel(0,0)),oak)
    b.grid('trim',6,1,(s,t)=>t?down(panel(1,s)):panel(1,s),null,trim)
    b.line('trim',panel(0,0),panel(1,0),.042,6,edgeRed)
    b.line('trim',panel(1,0),panel(1,1),.026,6,trim)
  }
  spine(b,[shoulder(0,0),shoulder(0,1)],.058,.331)
  const metal=(s,t)=>f(mix(6.228,8.695,s)+.089*t,mix(22.318,22.417,t)+.021*s,
                                  mix(-2.054,-.276,t)+.04*s)
  for(const s of [0,1]){
    b.grid('trim',5,1,(t,v)=>v?down(metal(s,t)):metal(s,t),null,board)
    b.grid('trim',6,1,(t,v)=>v?down(metal(t,s)):metal(t,s),null,oak)
    b.line('trim',metal(0,s),metal(1,s),.023,6,zinc)
  }
  b.grid('fore',6,6,metal,(s,t)=>porcelain(1744+95*s+48*t,2575-1*s+41*t),.994)
  for(const s of [0,.239,.495,.744,1])b.line('trim',metal(s,0),metal(s,1),.016,6,tarnish)
}

export function lights10(b,g){
  covers(b,g.east)
  return {windows:2,panes:skylight(b,g,true)+skylight(b,g,false),valley:2}
}

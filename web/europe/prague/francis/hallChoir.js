// The separate fresco with the Dove above the presbytery is carried
// by a sail between four arches. The near arch hides its upper part
// from the entrance. See I4, the higher view I15 and I29 from below.
import {mix,TAU} from '../vitus/mesh.js'
import {spring,axis,nave,walls,crossing,dx} from './hallPlan.js'
import {curve,sheet} from './hallParts.js'

const cx=24.817,rx=3.691,rz=3.855
const sail=(x,z)=>[
  cx+rx*x,
  11.216+4.302*Math.sqrt(Math.max(2-x*x-z*z,0))-.105*x,
  axis+rz*z,
]
const below=(p,d)=>[p[0],p[1]-d,p[2]]
const ribs=[
  // X, spring, keystone, half-width of the clear span, finish to next.
  [crossing+dx,spring,15.371,nave,'slivenec'],
  [20.307,10.251,15.213,3.527,'slivenec'],
  [20.308,10.25,14.793,3.397,'cream'],
  [20.293,10.255,14.413,3.289,'cream'],
  [20.273,10.251,14.153,3.266,'ribStone'],
  [20.515,10.246,14.559,3.351,'ribStone'],
  [cx-rx,11.321,15.623,rz],
]
const rear=[
  [cx+rx,11.111,15.413,rz,'ribStone'],
  [28.684,11.041,15.493,3.627,'ribStone'],
  [29.303,10.281,15.477,nave,'choirRib'],
  [30.317,10.269,15.576,nave,'choirRib'],
  [31.174,10.236,15.463,nave,'ribStone'],
  [walls.back,spring,14.681,nave],
]
function lintel(b,sections){
  const arch=(u,[x,y,h,r])=>[x,y+(h-y)*Math.sin(u*Math.PI),axis-r*Math.cos(u*Math.PI)]
  for(let i=0;i<sections.length-1;i++){
    const p=sections[i],q=sections[i+1],key=p[4]
    const at=(u,v)=>{
      const a=arch(u,p),z=arch(u,q)
      return a.map((value,k)=>mix(value,z[k],v))
    }
    if(key==='choirRib'||key==='ribStone'){
      const band=key==='choirRib'?2:sections===rear?0:4
      b.grid('panels',48,5,at,(u,v)=>sheet(key,u,i===4&&sections===rear?v:(i-band+v)*.5),
        key==='choirRib'?1.267:1.105)
    }else{
      b.grid(key,48,3,at,(u,v)=>[u*4.51,v*.822],1.079)
    }
    for(const side of [0,1]){
      b.grid('wall',4,2,(u,v)=>{
        const a=at(side,u)
        return [a[0],mix(spring-.015,a[1],v),a[2]]
      },null,.975)
    }
    if(key==='slivenec'||key==='ribStone'||(key==='choirRib'&&i===2)){
      b.rail('gold',curve(48,u=>below(arch(u,p),.019)),.021,6,.972)
    }
  }
  if(sections===rear){
    b.grid('plaster',48,4,(u,t)=>{
      const p=arch(u,sections.at(-1))
      return [p[0],mix(spring,p[1],t),p[2]]
    },null,.807)
  }
}

// Each gallery has a side arch perpendicular to the presbytery, a
// painted reveal and its own gold pendant over the marble cornice.
function sideArch(b,sign){
  const [a,z]=[22.634,28.255]
  const wall=5.536
  const p=u=>sail(-Math.cos(Math.PI*u),sign)
  const q=u=>{
    const t=.5-.5*Math.cos(Math.PI*u)
    return [mix(a,z,t),spring+4.884*Math.sin(u*Math.PI),axis+sign*wall]
  }
  function arch(u,v,d=0){
    const A=p(u),B=q(u)
    return below(A.map((x,i)=>mix(x,B[i],v)),d)
  }
  b.grid('panels',40,8,(u,v)=>arch(u,v),
    (u,v)=>sheet(sign<0?'choirRoofL':'choirRoofR',sign<0?1-v:v,Math.abs(2*u-1)*.943),.84)
  for(const [lo,hi]of [[0,.142],[.923,1]]){
    b.grid('panels',40,2,(u,v)=>arch(u,mix(lo,hi,v),.017),(u,v)=>sheet('ribStone',u,v),1.184)
    b.rail('gold',curve(40,u=>arch(u,(lo+hi)*.5,.045)),.042,7,.986)
  }
  // Inner opening in the outer wall. Its bottom edge continues the
  // window head behind the pipes, the crown lies under the side vault.
  const h=u=>spring+3.612*Math.sin(u*Math.PI)
  b.grid('wall',40,5,(u,t)=>{
    const v=q(u)
    return [v[0],mix(h(u),v[1],t),v[2]]
  },null,.924)
  b.grid('panels',40,7,(u,v)=>{
    const w=q(u)
    return [w[0],mix(spring,h(u),v),w[2]]
  },(u,v)=>sheet('sideLunette',.5-.5*Math.cos(u*Math.PI),1-(h(u)-spring)*v/3.612),[.847,.642,0])
  b.rail('brown',curve(40,u=>{
    const w=q(u)
    return [w[0],h(u),w[2]-.052*sign]
  }),.107,7,.824)
  for(const end of [0,1]){
    b.grid('panels',12,4,(u,t)=>{
      const v=arch(end,u)
      return [v[0],mix(spring-.024,v[1],t),v[2]]
    },(u,t)=>sheet(sign<0?'choirRoofL':'choirRoofR',sign<0?1-u:u,1-.057*t),.876)
  }

}
export function presbytery(b){
  b.grid('panels',64,64,(u,v)=>sail(2*v-1,2*u-1),
    (u,v)=>sheet('choirSky',u,v),[1.078,0,.177])
  b.rail('gold',curve(128,t=>below(sail(Math.cos(TAU*t),Math.sin(TAU*t)),.029)),.025,6,.829)
  // I26 resolves the painted triangle between the rear arch and
  // the organ arch. Other triangles keep the native I15 projection.
  b.grid('panels',28,18,(u,t)=>{
    const a=Math.PI*.5*u
    return below(sail(mix(Math.cos(a),1,t),mix(Math.sin(a),1,t)),.035)
  },(u,t)=>sheet('charity',u,t),.861)
  for(const u of [0,1]){
    b.rail('gold',curve(24,t=>below(sail(u?t:1,u?1:t),.051)),.018,6,.861)
  }
  lintel(b,ribs)
  lintel(b,rear)
  sideArch(b,-1)
  sideArch(b,1)
}

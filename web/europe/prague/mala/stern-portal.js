// Šternberský palác, č.p. 7. Photo registration and relief sources:
// scripts/europe/prague/stern_portal.py. Keep both wood leaves behind
// the ashlar and the two hardware details in front of their supports.
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import plate from './stern-portal.json'
import ornaments from './stern-portal.bin'
import {mix} from '../vitus/mesh.js'
export {default as portalMap} from './stern-portal.webp'
const [radius,height,spring,r,apex,sill,edge]=plate.portal
const uv=(x,y)=>[x/2048,y/1800]
const rise=(u)=>Math.sqrt(Math.max(0,1-(u/r)**2))
export function stoneDoor(b,f){
  const at=(x,y,z)=>f(3.54+x,11.38+y,z)
  function rect(cal,n=3,m=3,t=.923){
    b.grid('palaceDoor',n,m,(s,a)=>at(...cal(s,a)),(s,a)=>{
      const [x,y,z]=cal(s,a)
      const [u,v,w]=plate.uv.map(([l,h,k,q])=>(3.54+x)*l+(11.38+y)*h+k*z+q)
      return uv(u/w,v/w)
    },t)
  }
  const face=(x,u,y,h,d,t)=>rect((a,c)=>[mix(x,u,a),mix(y,h,c),d],4,4,t)
  // Pale render and the masonry of the recess are much lighter than
  // the broad shaded piers. The wood below the open metalwork uses
  // clear strips either side of the close-up, avoiding a second cast.
  const inside=-5.738
  for(const [x,y] of [[-2.166,-1.133],[1.139,1.792]]){
    b.grid('palaceDoor',7,9,(s,t)=>at(mix(x,y,s),mix(-.16,4.65,t),-5.435),
      (s,t)=>uv(2+1.875*(24+16*Math.cos(s*8)),2+1.875*mix(594,229,t)),
      (s,t)=>.756-.166*Math.max(0,t-.57)-.112*Math.pow(1-t,6))
  }
  b.grid('palaceDoor',7,6,(s,t)=>at(mix(-1.57,1.61,s),mix(3.279,4.624,t),-5.428),
    (s,t)=>uv(2+1.875*(21+13*Math.sin(17*s)),2+1.875*mix(430,246,t)),(s,t)=>.697-.327*t)
  b.prism('oxide',f,4.898,5.044,12.357,12.608,-5.445,-5.337,.896)
  b.grid('palaceDoor',1,1,(s,t)=>at(mix(1.359,1.491,s),mix(.981,1.223,t),-5.332),
    (s,t)=>uv(2+1.875*mix(524,545,s),2+1.875*mix(462,424,t)),.874)
  b.prism('iron',f,1.874,1.932,11.724,11.785,-5.441,-5.37,.696)
  b.grid('palaceDoor',10,7,(s,t)=>at(.324+.267*s,.763+.273*t,inside+.0151),
    (s,t)=>uv(1086+55+49*Math.cos(3*Math.PI*s),648+mix(933,158,t)),[.315,.347,.528])

  b.prism('vault',f,2.215,4.887,11.228,15.193,-5.942,-5.803,.318)
  // The surveyed front wall recedes 35 cm on the portal axis.
  b.prism('vault',f,2.124,4.921,14.486,16.066,-5.813,-5.483,.378)
  for(const e of [-1,1]){
    const oak=(p,q,l,h,z)=>face(e*p,e*q,l,h,z,.871)
    oak(.002,.902,.006,spring-.002,inside)
    rect((s,t)=>{
      const x=e*r*s
      return [x,spring+(apex-spring)*rise(x)*t,inside+.002]
    },18,4,.886)
    b.prism('timber',f,3.54+(e===1?0:-.894),3.54+(e===1?.894:0),11.329,13.30,-5.844,-5.748,.551)
    for(const [a,c,h,y]of [[.252,.668,.982,1.508],[.255,.669,.206,.796]]){
      oak(a,c,h,y,inside+.011)
      for(const u of [a,c])rect((v,t)=>[e*(u+(v-.5)*.034),mix(h,y,t),inside+.02+.017*Math.sin(v*Math.PI)],5,2,.978)
      for(const k of [h,y])rect((s,v)=>[e*mix(a,c,s),k+(v-.5)*.038,inside+.019+.014*Math.sin(v*Math.PI)],3,5,.952)
    }
    for(const [a,c,l,h,z]of [
      [r,radius,sill,spring-.195,edge],[r-.021,radius+.027,spring-.203,spring,edge+.019],
      [r-.016,radius+.008,-.064,sill,edge+.031],[r-.029,radius+.01,-.035,.411,edge+.068],
      [r+.049,radius-.06,sill+.036,spring-.253,edge+.017],
      [r+.074,radius-.092,sill+.066,spring-.285,edge+.042]
    ]){
      face(e*a,e*c,l,h,z)
      for(const u of [a,c])rect((s,t)=>[e*u,mix(l,h,t),mix(z-.055,z,s)],2,3,.773)
      for(const y of [l,h])rect((s,t)=>[e*mix(a,c,s),y,mix(z-.055,z,t)],3,1,.799)
    }
    rect((s,t)=>[e*mix(r,.884,s),mix(.354,spring,t),mix(edge,-5.799,s)],4,5,.681)
    rect((s,t)=>[e*mix(.731,r,s),s*sill,mix(inside,edge,t)],3,3,.716)
    rect((s,t)=>[e*radius,mix(-.026,height,t),mix(-5.534,edge,s)],2,5,.845)
    face(e*r,e*radius,spring,height,edge)
    // The transverse moulding, keystone and arched soffit project
    // continuously around the lunette rather than closing the opening.
    const ring=s=>e*r*Math.cos(s*Math.PI*.5)
    const top=s=>spring+.849*Math.sin(s*Math.PI*.5)
    rect((s,t)=>[ring(s),mix(top(s),height,t),edge],24,5)
    rect((s,t)=>[ring(s),mix(top(s),top(s)-.093,t),mix(edge,inside,t)],24,4,.686)
    for(const [a,z,w] of [[.031,.009,.042],[.091,.021,.016]]){
      rect((s,t)=>[ring(s)*(1+a+w*t),spring+(top(s)-spring)*(1+a+t*w),edge+z+.019*Math.sin(Math.PI*t)],20,4,.926)
    }
  }
  for(const [a,c,u,v,d]of [[-.74,.74,.012,.122,inside+.019],[-.028,.028,.031,apex,inside+.037],
           [-r,r,1.733,1.899,inside+.064],[-.103,.103,1.764,1.937,inside+.071],
           [-radius,radius,height-.149,height,edge+.022]]){
    b.prism(d<-5.5?'timber':'ashlar',f,3.54+a,3.54+c,11.38+u,11.38+v,Math.min(d-.067,d<-5.5?inside-.017:edge-.031),d-.005,.42)
    face(a,c,u,v,d)
  }
  rect((s,t)=>[mix(-1,1,s)*mix(.179,.283,t),mix(2.768,height+.023,t),edge+.056+.023*t],5,6,.993)
  b.prism('iron',f,3.49,3.584,14.756,14.849,-5.52,-5.387,.536)
  b.prism('ashlar',f,2.817,4.263,11.242,11.396,-5.88,-5.338,.423)
  b.grid('palaceDoor',4,1,(s,t)=>at(mix(-.726,.726,s),-.044+.065*t,-5.333),
    (s,t)=>uv(2+1.875*mix(184,405,s),2+1.875*mix(667,662,t)),.89)
  b.grid('palaceDoor',3,3,(s,t)=>at(mix(-.728,.728,s),.021,mix(-5.811,-5.318,t)),
    (s,t)=>uv(2+1.875*mix(184,408,s),2+1.875*mix(636,663,t)))
  // The real surface between the address tablets is narrow. Map the
  // unobstructed edge of each stone course around the relief, including
  // the arch reveal. Preserve the measured curvature and both rebates.
  const starMask=s=>15.704-(4.797-1.87)*.495*(1-Math.sqrt(Math.max(0,1-(s*2-1)**2)))
  const background=(s,t)=>15.307<starMask(s)?mix(starMask(s),17.179,t):mix(15.307,17.179,t)
  b.grid('palaceDoor',42,9,(s,t)=>f(mix(1.87,4.797,s),background(s,t),.069),
    (s,t)=>uv(1086+28+24*Math.cos(Math.PI*s*5),4+Math.min(639,550-324*(background(s,t)-15.72))),.898)
  for(const [y,h,d,j,k]of [[16.041,.058,.102,430,418],[16.10,.241,.134,417,321],[16.33,.066,.156,324,298],[16.376,.461,.084,304,153],[16.812,.275,.102,165,71],[17.084,.226,.239,78,38]]){
    b.grid('palaceDoor',8,3,(s,t)=>f(1.88+s*2.916,y+h*t,d+.012*Math.sin(t*Math.PI)),
      (s,t)=>uv(1086+51+48*Math.cos(4.47*Math.PI*s),4+mix(j,k,t)),.971)
    for(const [t,h0]of [[0,j],[1,k]])b.grid('palaceDoor',7,1,(s,v)=>f(1.88+s*2.916,y+h*t,mix(.067,d,v)),
      (s,v)=>uv(1086+124+35*s,4+h0+v),.745)
  }
  // Two enamel address tablets, scaled from the same photograph as the crest.
  for(const [mid,w,y,h,x0,y0,x1,y1]of [[2.345,.312,15.818,.244,59,474,170,556],[4.35,.232,15.808,.194,806,486,894,551]]){
    b.prism('iron',f,mid-w/2,mid+w/2,y-h/2,y+h/2,.021,.102,.432)
    b.grid('palaceDoor',1,1,(s,t)=>f(mid+w*(s-.5),y+h*(t-.5),.107),
      (s,t)=>uv(1086+mix(x0,x1,s),4+mix(y1,y0,t)),.928)
  }
  const q=new Float32Array(unzlibSync(ornaments).buffer)
  for(let i=0;i<q.length;i+=15){
    const p=j=>f(q[i+j],q[i+j+1],q[i+j+2])
    b.face('palaceDoor',p(0),p(5),p(10),null,q[i+2]<0?.71:.917,[0,5,10].map(j=>uv(q[i+j+3],q[i+j+4])))
  }
}

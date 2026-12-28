// U Zlatého klíče (270/3). Mostecká owns the two north openings.
// The measured west pier, arch and elbow meet its last vault here.
import {frame,mix} from '../vitus/mesh.js'
import {axis,depth,station,arcadeBack,arcadePier} from '../mostecka/passage.js'
import {M,local,shift,block,panel,band,patch,recess,line,profile,rgb,tint,
  dark,white,metal} from './stone.js'

export const keyWall=frame([-539.632,-126.289],[-545.573,-99.576])
const E=keyWall
const X=-539.196,Z=-125.499,R=1.838
const rad=Math.PI/180
const arc=(u,y,d=0)=>{
  const a=333.9*rad-u/R
  return [X+(R+d)*Math.cos(a),y,Z+(R+d)*Math.sin(a)]
}
const length=(333.9-129.1)*rad*R
const toPlan=([x,y,z])=>[x,z]
const join=frame(axis.plan(axis.w,.112),toPlan(arc(0,0)))
const base=frame(axis.plan(axis.w,.113),E.a)
const returnSide=frame(toPlan(arc(length,0)),E.plan(2.555,.063))
const ochre=rgb(0xc6a578),cream=rgb(0xcba97b),shadow=rgb(0x8b693e)
const sill=rgb(0x57473a),paint=rgb(0xe6dfcf),granite=rgb(0x796f65)
const iridescent=rgb(0x858985),wood=rgb(0x43352b)
const lintel=16.235
const lights=[[17.501,19.72],[21.388,23.619],[25.297,27.287]]
const pier=1.523,end=5.729,centre=(pier+end)*.5,radius=(end-pier)*.5
const axis270=axis.w
const reach=(x,z)=>x> -541.62&&x< -536.41&&z> -127.31&&z< -119.504
function elbow(x,z){
  const q=station(x,z)-axis270,d=depth(x,z)
  if(q<-.297||q>3.232)return false
  const [u,e]=local(E,x,z)
  // The arcade on the square rises slightly to the west. At the bend,
  // follow its original back, then the recessed right jamb of the exit.
  if(q<1.703&&d>arcadePier+.299&&d<arcadeBack-.362&&e< -1.191)return true
  return u>pier+.286&&u<end-.303&&e<.146&&e> -1.704&&d>2.48
}
export function keyWalk(x,z,walk){return reach(x,z)&&elbow(x,z)?walk(x,z):null}
export function keyBlocked(x,z){
  if(!reach(x,z)||elbow(x,z))return false
  const [u,e]=local(E,x,z),q=station(x,z)-axis270
  if(q<-.067)return false
  return u>-.898&&u<6.084&&e<.058&&depth(x,z)>.027
}

const bay=[4.385,8.501,12.552,16.724,20.764,24.859]
function strip(b,f,l,r,low,high,d,c){
  panel(b,f,l,r,low,high,d,c,f===arc?Math.ceil((r-l)/.129):1,1)
}
function plaster(b,f,l,r,lo,hi,openings,c){
  let x=l
  for(const [m,w,a,h]of openings){
    strip(b,f,x,m-w,lo,hi,0,c)
    strip(b,f,m-w,m+w,lo,a,0,c)
    strip(b,f,m-w,m+w,h,hi,0,c)
    x=m+w
  }
  strip(b,f,x,r,lo,hi,0,c)
}
function curve(b,f,l,r,points,c){
  if(f!==arc){band(b,f,l,r,points,c);return}
  b.grid(M,Math.ceil((r-l)/.114),points.length-1,(u,v,i,j)=>f(mix(l,r,u),...points[j]),null,c)
}
function moulding(b,f,l,r){
  curve(b,f,l,r,[[16.114,-.021],[16.169,.139],[16.217,.165],[16.241,.161],
    [16.248,.121],[16.332,.088],[16.402,.116],[16.451,.101],[16.46,.019]],cream)
  curve(b,f,l,r,[[17.269,.009],[17.337,.081],[17.381,.084],[17.404,.018]],cream)
  curve(b,f,l,r,[[27.792,.011],[27.856,.126],[27.938,.144],[27.971,.089],
    [28.32,.228],[28.57,.454],[28.613,.471],[28.667,.355],[28.789,.466],[28.82,.491]],ochre)
  curve(b,f,l,r,[[28.816,.492],[28.859,.531],[28.934,.511],[28.913,-.164]],metal)
}
function cassette(b,f,l,r,y,hi,d=.031){
  strip(b,f,l-.042,r+.042,y-.038,hi+.038,d,cream)
  const n=f===arc?Math.ceil((r-l)/.093):1
  patch(b,f,'keyFleck',l,r,y,hi,d+.016,1.227,n,1)
}
function sash(b,f,x,w,y,hi,j,k){
  const sillY=y+.709*(hi-y),q=-.202
  recess(b,f,x,w,y,hi,.002,q,tint(ochre,.502))
  const back=f===arc?-.245:q
  for(const side of [-1,1]){
    const l=side<0?x-w:x+.009,r=side<0?x-.009:x+w
    const film=j===0?(k%3===0?'keyGauze':'keyRed'):j===1?'keyShade':'keyPale'
    const n=f===arc?5:1
    patch(b,f,film,l,r,y,sillY,back,.911,n,1)
    patch(b,f,j===2?'keyPale':'keyShade',l,r,sillY,hi,back,.89,n,1)
  }
  // A continuous reveal around the curved frame avoids radial cracks.
  if(f===arc){
    for(const v of [y,hi])b.grid(M,10,1,(u,t)=>f(mix(x-w,x+w,u),v,mix(.006,back,t)),null,tint(ochre,.55))
    for(const u of [x-w,x+w])b.face(M,f(u,y,q),f(u,hi,q),f(u,hi,back),f(u,y,back),shadow)
  }
  for(const u of [x-w+.019,x,x+w-.019])strip(b,f,u-.022,u+.022,y,hi,back+.054,paint)
  for(const v of [y+.019,sillY,hi-.027]){
    strip(b,f,x-w,x+w,v-.029,v+.029,back+.049,paint)
  }
  curve(b,f,x-w-.042,x+w+.042,[[y-.083,.012],[y-.048,.063],[y-.006,.083],[y+.003,-.172]],sill)
  if(j!==0)curve(b,f,x-w-.034,x+w+.034,
    [[y-.228,.003],[y-.179,.036],[y-.127,.025],[y-.085,.009]],cream)
}
function storeys(b,f,l,r,centres){
  const curved=f===arc
  const locations=curved?centres:centres.flatMap(x=>[x-.651,x+.651])
  for(let j=0;j<3;j++){
    const [a,h]=lights[j]
    const w=curved?.511:.47
    const lo=j?(a+lights[j-1][1])*.5:lintel
    const hi=j===2?28.823:(h+lights[j+1][0])*.5
    plaster(b,f,l,r,lo,hi,locations.map(x=>[x,w,a,h]),ochre)
    for(const [k,x]of locations.entries())sash(b,f,x,w,a,h,j,k)
  }
  for(const [k,x]of centres.entries()){
    const w=curved?.531:1.121
    const n=curved?3:5
    for(let i=0;i<n;i++){
      const a=x-w+2*w*i/n
      cassette(b,f,a+.057,a+2*w/n-.057,16.621,17.097)
    }
    const u=curved?x+.698:x+1.35
    const v=centres[k+1]?(centres[k+1]-(curved?.698:1.35)):r-.215
    if(v-u>.318){
      cassette(b,f,u+.047,v-.047,16.587,17.191)
      for(const [a,h]of [[17.43,20.499],[20.726,24.373],[24.564,27.933]]){
        strip(b,f,u-.055,v+.055,a,h,.035,cream)
        strip(b,f,u,v,a,h,.053,ochre)
      }
    }
  }
  moulding(b,f,l,r)
}

function streetCorner(b,f,l,r){
  strip(b,f,l,r,10.957,lintel,0,ochre)
  block(b,f,(r+l)/2,r-l,10.88,11.975,-.093,.038,granite)
  for(const y of [12.058,12.788,13.518,14.248,14.978,15.708]){
    strip(b,f,l,r,y-.008,y+.013,.009,shadow)
    if(r-l>.716)cassette(b,f,l+.137,r-.137,y+.118,y+.568)
  }
}
function opening(b){
  streetCorner(b,base,0,base.w)
  streetCorner(b,E,0,pier)
  const x=base.w*.692
  patch(b,base,'keyNo',x-.167,x+.167,15.377,15.643,.076)
  patch(b,base,'keyStreet',.627,1.596,14.751,15.114,.078)
  const arch=u=>[centre-radius*Math.cos(u*Math.PI),13.652+1.747*Math.sin(u*Math.PI)]
  const n=30,span=Array.from({length:n+1},(_,i)=>arch(i/n))
  b.grid(M,n,1,(u,v)=>{
    const [a,h]=arch(u)
    return E(a,mix(h,lintel,v))
  },null,ochre)
  profile(b,E,span,[[0,0],[.053,.098],[.116,.104],[.143,.055],[.177,.048],[.21,.011]],cream)
  b.grid(M,n,1,(u,v)=>E(...arch(u),mix(-1.138,.01,v)),null,tint(ochre,.613))
  for(const a of [pier,end]){
    b.face(M,E(a,10.883),E(a,13.656),E(a,13.656,-1.14),E(a,10.883,-1.14),tint(ochre,.61))
  }
  // The original street model capped the west end of the seven vaults.
  // Connect the measured side opening to the last of them. At u=0 the
  // curve, spring, back and pier coincide with Mostecká's existing vault.
  const corner=(t,h)=>axis(axis.w,h,-mix(arcadePier,arcadeBack,t))
  const va=s=>13.939+(arcadeBack-arcadePier)*.333*Math.sqrt(Math.max(0,4*s*(1-s)))
  const cover=(s,t,h)=>{
    const a=corner(t,h),e=E(mix(pier,end,t),h,-1.122)
    return a.map((p,i)=>mix(p,e[i],s))
  }
  b.grid(M,10,26,(s,t)=>{
    const archH=13.652+1.747*Math.sqrt(Math.max(0,4*t*(1-t)))
    return cover(s,t,mix(va(t),archH,s)+.044*Math.sin(Math.PI*s))
  },null,tint(ochre,.488))
  for(const t of [0,1]){
    b.grid(M,2,2,(s,v)=>cover(s,t,mix(10.837,16.264,v)),null,tint(ochre,.548))
    const a=corner(t,0),e=E(mix(pier,end,t),0,-1.122)
    const f=frame(toPlan(a),toPlan(e))
    block(b,f,f.w*.5,f.w,11.116,11.847,-.032,.034,granite)
  }
  b.face(M,base(0,10.835),corner(0,10.835),corner(0,16.29),base(0,16.29),tint(ochre,.796))
}
function shops(b){
  let l=end
  for(const [i,x]of bay.slice(1).entries()){
    const w=i===2?1.266:1.347
    const v=x-w,e=x+w
    streetCorner(b,E,l,v)
    const y=11.813-.021*x
    const t=i<3?15.992:14.436
    recess(b,E,x,w,y,t,.004,-.324,tint(ochre,.494))
    if(i===2)patch(b,E,'keyDoor',v,e,y,t,-.311,.834)
    else{
      for(const j of [0,1,2]){
        const a=mix(v,e,j/3),k=mix(v,e,(j+1)/3)
        patch(b,E,'keyDoor',a,k,y,t,-.309,i<2?.831:.623)
        block(b,E,a+.018,.054,y,t,-.305,-.172,wood)
      }
    }
    block(b,E,x,2*w,10.833,y,-.416,.035,granite)
    for(const h of [y+.23,y+.35,t-.643])block(b,E,x,2*w,h,h+.054,-.297,-.181,wood)
    if(i>=3)strip(b,E,v,e,t,lintel,.017,paint)
    else{
      strip(b,E,v,e,t,lintel,.017,ochre)
      if(i===0||i===1)patch(b,E,'keyStore',v+.121,e-.136,t-.614,t-.036,-.118,1.015)
    }
    l=e
  }
  streetCorner(b,E,l,E.w)
  patch(b,E,'keyBell',15.078,15.277,13.429,13.826,.071)
  const endWall=frame(E.b,[-545.9,-99.7])
  strip(b,endWall,0,endWall.w,10.509,28.871,0,ochre)
}
export function keyFacade(b){
  opening(b)
  shops(b)
  const angles=[313.12,236.3,155.5].map(a=>(333.9-a)*rad*R)
  storeys(b,arc,0,length,angles)
  const face=shift(E,.063)
  storeys(b,face,2.555,E.w,bay)
  for(const f of [join,returnSide]){
    strip(b,f,0,f.w,lintel,28.854,0,ochre)
    moulding(b,f,0,f.w)
  }
  curve(b,face,0,2.555,[[16.131,-.015],[16.196,.099],[16.234,.011]],cream)
  b.grid(M,48,1,(s,t)=>arc(s*length,16.175,-R*(1-t)),null,tint(shadow,.718))
  b.face(M,base(0,16.182),E(0,16.182),E(3.1,16.182),axis(axis.w,16.182,-3.43),tint(ochre,.466))
  b.face(M,E(5.667,lintel),E(E.w,lintel),face(E.w,lintel),face(5.667,lintel),shadow)
}

function zincDormer(b,x,d){
  // Four curved caps in the 2023 west strip. The city envelope bounded
  // each of them by a flat box with its top at 30.83 m.
  const f=shift(E,d)
  const half=1.122,baseY=29.01,spring=29.971
  const top=v=>spring+.879*Math.sin(v*Math.PI)
  const u=v=>x-half*Math.cos(v*Math.PI)
  const n=16
  b.grid(M,n,1,(v,t)=>f(u(v),mix(baseY,top(v),t)),null,tint(dark,.894))
  const path=(s,t)=>f(u(s),top(s)+.041,-2.664*t+.088)
  b.grid(M,n,5,path,null,iridescent)
  for(const dir of [-1,1]){
    const a=x+dir*half
    b.face(M,f(a,baseY),f(a,spring+.043),f(a,spring+.043,-2.635),f(a,baseY,-2.64),iridescent)
  }
  b.rail(M,Array.from({length:n+1},(_,i)=>path(i/n,0)),.074,6,metal)
  block(b,f,x,2*half,29.287,29.41,-.06,.093,iridescent)
  line(b,f,x,29.351,x,30.773,.053,.042,white)
  for(const m of [-.89,.89])line(b,f,x+m,29.345,x+m,30.371,.053,.036,white)
  line(b,f,x-.879,30.219,x+.879,30.219,.054,.022,paint,4)
}
function brow(b,u){
  const one=(s,t)=>axis(u+(s-.5)*2.428,29.665+.502*Math.sin(s*Math.PI)*t,-1.257)
  b.grid(M,16,1,one,null,dark)
  b.grid('clay',16,4,(s,t)=>{
    const [,y]=one(s,1-t)
    const p=axis(u+(s-.5)*2.428,y+.034+.98*t,-1.164-t*1.578)
    return p
  },(s,t)=>[s*.456,.75*t],.875)
  b.rail(M,Array.from({length:17},(_,i)=>one(i/16,1)),.038,4,metal)
}
export function keyRoof(b){
  for(const [x,d]of [[8.598,-.452],[12.449,-.481],[16.55,-.479],[20.627,-.394]])zincDormer(b,x,d)
  for(const u of [37.06,41.048,45.003])brow(b,u)
  // The turret changes from a short vertical drum to a rolled eave,
  // a conical cap and the little metal point visible in R9.
  const cover=[[28.877,2.411],[29.334,1.993],[29.827,1.907],[29.959,1.961],
    [30.085,2.108],[30.248,2.028],[30.653,1.659],[31.16,1.07],[31.631,.49],[31.74,.322]]
  b.grid('clay',50,cover.length-1,(s,t,i,j)=>{
    const [y,r]=cover[j]
    return [X+r*Math.cos(-s*2*Math.PI),y,Z+r*Math.sin(-s*2*Math.PI)]
  },(s,t,p,i,j)=>[s*3,(cover[j][0]-cover[0][0])*.571],.926)
  b.lathe(M,X,31.656,Z,[[0,.396],[.13,.332],[.262,.191],[.294,.203],
    [.335,.095],[.441,.105],[.506,.072],[.537,.11],[.615,.105],[.672,.038],[1.038,.007]],12,metal)
  b.lathe(M,X,28.882,Z,[[-.097,2.275],[.016,2.426],[.076,2.406]],40,metal)
}


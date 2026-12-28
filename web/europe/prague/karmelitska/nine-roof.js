// U Žernovů, Malostranské náměstí 262/9. t is distance inwards from
// the municipal eave, not distance from the recessed arcade façade.
// IPR 2023 L16 sections and S9 / S117, see nine_roof.py.
import {ShapeUtils,Vector2} from 'three'
import {M,block,band,rgb,tint,iron,oak} from './stone.js'
import {mix} from '../vitus/mesh.js'

const plaster=rgb(0xb89a72),edge=rgb(0xd3b28a),slate=rgb(0x4e4740)
const cheek=rgb(0x423635),dark=rgb(0x211d1c),lime=rgb(0xd4cdc1)
const glass=rgb(0x484449),oxide=rgb(0x844531)
const {PI,cos,sin,hypot}=Math

// The eastern group has nine complete lights, plus a half light at
// each pier. The ten eyes were read separately on the full width S9.
export const eastEyes=[.728,1.183,1.619,2.089,2.549,3.006,3.471,3.917,4.387,4.829]
export const eastCentre=u=>27.552+.012*(u-2.5)
function gallery(b,h){
  const f=(u,y,d=0)=>h.f(u,eastCentre(u)+y,d)
  const left=.499,right=5.054
  for(const [i,x] of eastEyes.entries()){
    const side=(dir,w)=>{
      // Web bridging the eye to the two arches. Each of the four
      // scallops is cut out, including the narrow ones under the cap.
      const half=[[.057,.077],[.108,.366],[w,.366],[w,.28],
        [w-.067,.25],[w-.091,.188],[w-.091,-.252],
        [w-.064,-.318],[w,-.348],[w,-.421],[.105,-.421],[.058,-.074]]
      return half.map(([a,y])=>new Vector2(x+dir*a,y))
    }
    const outline=[...side(1,i<9?(eastEyes[i+1]-x)/2:right-x),
      ...side(-1,i?(x-eastEyes[i-1])/2:x-left).reverse()]
    const hole=Array.from({length:8},(_,j)=>new Vector2(x+.043*cos(j*PI/4),.043*sin(j*PI/4)))
    const tris=ShapeUtils.triangulateShape(outline,[hole])
    const at=(v,d)=>f(v.x,v.y,d)
    for(const d of [.088,-.083]){
      const points=[...outline,...hole].map(v=>at(v,d))
      const tone=tint(plaster,d>0?1:.67)
      for(const [a,z,c] of tris)b.face(M,points[a],points[z],points[c],null,tone)
    }
    for(const ring of [outline,hole])for(const [j,a]of ring.entries()){
      const z=ring[(j+1)%ring.length]
      // Coincident faces within the upper and lower rails and at the
      // seams of adjacent half arches are completely buried.
      if(ring===outline&&(a.x===z.x&&Math.abs(a.x-x)>.15||a.y===z.y&&Math.abs(a.y)>.33))continue
      b.face(M,at(a,-.083),at(z,-.083),at(z,.088),at(a,.088),tint(plaster,ring===hole?.38:.59))
    }
  }
  for(const [lo,hi]of [[.008,left],[right,5.41]]){
    block(b,f,(lo+hi)/2,hi-lo,-.438,.372,-.143,.095,plaster)
    block(b,f,(lo+hi)/2,hi-lo-.096,-.331,.295,.093,.151,tint(edge,.885))
  }
  block(b,f,2.695,5.39,-.637,-.414,-.163,.108,plaster)
  band(b,f,0,5.41,[[.355,-.104],[.355,.123],[.404,.21],[.511,.322],
    [.556,.333],[.573,.312],[.573,-.17]],plaster)
  block(b,f,2.705,5.41,.57,.586,-.18,.357,slate)
  // In S9 a closed panel rises behind each shoulder of the pediment.
  block(b,h.f,7.868,4.936,27.038,28.124,-.152,-.018,plaster)
  for(const side of [-1,1]){
    // Cut both mouldings at the sloping cornice. Continuing across
    // the pediment would leave a strip suspended over the carving.
    const shoulder=(p,y,d)=>{
      const end=h.apex[0]+side*(h.apex[1]-y)*2.54/1.898
      return h.f(mix(side<0?5.398:10.335,end,p),y,d)
    }
    band(b,shoulder,0,1,[[28.032,-.036],[28.085,.052],[28.113,.094],
      [28.174,.105],[28.174,-.164]],plaster)
  }
}

// Thirty columns by eight rows in the existing bobrovka sheet.
// Survey peaks in the repeated seams run across the main slope and
// along the little cross gable. Do not scale the two by plan length.
const sheet=.205*30,course=.32*8
function lay(b,F,pts,tex,tone=1){
  const [a,z,c,d]=pts.map(p=>F(...p))
  b.face('clay',a,z,c,d,tone,pts.map(tex))
}
function slope(b,F,w){
  const a=[-.011,26.959,.407],e=[w,26.959,.407]
  const foot=[-.031,27.486,1.126],heel=[w,27.662,1.126]
  const l=[-.091,28.35,3.293],r=[w,28.535,3.293]
  const m=[-.1894,30.32,6.9481]
  const ridge=[-.2373,30.94,8.0971],end=[w,30.94,8.4073]
  const uv=([u,y,t])=>[u/sheet,-hypot(t-.407,y-26.959)/course]
  lay(b,F,[a,e,heel,foot],uv,.816)
  lay(b,F,[foot,heel,r,l],uv,.951)
  lay(b,F,[l,r,end,m],uv,.998)
  lay(b,F,[m,end,ridge],uv,.998)
  // Join the measured eave to the back of the stone rail and retain
  // the common edges of both party walls, including the eastern kink.
  for(const [start,finish]of [[a,foot],[foot,l],[l,m],[e,heel],[heel,r],[r,end]]){
    const low=([u,y,t])=>F(u,26.362,t)
    b.face(M,F(...start),F(...finish),low(finish),low(start),tint(plaster,.74))
  }
  b.face(M,F(...a),F(...e),F(w,26.799,.282),F(0,26.799,.282),slate)
  // The shared east edge is a thin weathering following *both*
  // pitches. The former 3.08 m long slab rose as a false chimney.
  const breaks=[[.407,26.995],[1.126,27.548],[3.293,28.488],
    [6.9481,31.144],[8.0971,31.002]]
  for(const [s,sgn]of [[0,0],[1,-1],[1,1]]){
    b.grid(M,1,breaks.length-1,(v,t,i,j)=>{
      const [depth,y]=breaks[j]
      const u=depth<6.9482?-.02726*depth:-.1894-.0417*(depth-6.9481)
      return F(u+.113*(s?sgn:2*v-1),y-(s?v*1.135:0),depth)
    },null,s?tint(lime,.69):lime)
  }
}

function cross(b,F,h){
  const [x,peak]=h.apex,hw=2.54
  for(const side of [-1,1]){
    const u=x+side*hw,heel=[u,27.089,.09],head=[x,peak+.025,.094]
    const foot=[u,27.322,1.14],start=[x,29.291,1.14],end=[x,29.309,5.181]
    const tex=([a,y,t])=>[t/sheet,Math.abs(a-x)*1.273/course]
    lay(b,F,[head,heel,foot,start],tex,.941)
    lay(b,F,[start,foot,end],tex,.98)
    // The apron is a continuous roof, not a strip above an open gap.
    b.face(M,F(...heel),F(...foot),F(u,26.938,.813),F(u,26.938,.09),edge)
    b.face(M,F(...foot),F(...end),F(u,26.938,.813),null,tint(edge,.77))
    b.face(M,F(...head),F(...heel),h.f(u,27.048,.18),h.f(x,peak,.18),oak)
    // S9 shows seventeen exposed pan ends on either side of the
    // centre cap. Taper the raised edges back onto the sloping faces.
    for(let j=0;j<17;j++){
      const pan=(p,r=0,d=.088)=>F(mix(x,u,(j+p)/17),mix(head[1],heel[1],(j+p)/17)+r,d)
      const a=pan(0),z=pan(.25,.061),c=pan(.72,.063),e=pan(1),rear=pan(.5,.016,.214)
      b.face(M,a,z,c,e,tint(oxide,.61))
      b.face(M,a,z,rear,null,oxide)
      b.face(M,z,c,rear,null,tint(oxide,1.131))
      b.face(M,c,e,rear,null,tint(oxide,.82))
    }
  }
  b.rail(M,[F(x,peak+.023,.083),F(x,29.297,1.14),F(x,29.311,5.181)],.052,5,oxide)
}

const lights=[
  // Centre u, width, t at eave, eave height, fall per plan metre.
  [2.692,1.738,2.244,29.104,.213],[5.269,1.774,2.232,29.105,.207],
  [10.562,1.573,2.105,29.083,.205],[13.548,1.507,2.21,29.084,.186]
]
function dormer(b,F,[x,w,t,y,fall]){
  const a=x-w/2,e=x+w/2,back=6.557,top=y+(back-t)*fall
  const row=hypot(1,fall)/course
  lay(b,F,[[a,y,t],[e,y,t],[e,top,back],[a,top,back]],
    ([u,h,d])=>[u/sheet,(t-d)*row],.936)
  const foot=27.713
  for(const u of [a,e]){
    b.grid(M,1,1,(p,q)=>F(u,mix(foot,mix(y,top,p),q),mix(t,back,p)),
      null,(p,q)=>tint(cheek,.31+.68*q+.23*p))
  }
  b.face(M,F(a,y,t),F(e,y,t),F(e,y-.086,t),F(a,y-.086,t),oak)
  // A dark recessed opening is visible in the forward L16 return.
  // The individual divisions of the glass are unresolved.
  b.grid(M,1,1,(p,q)=>F(mix(a,e,p),mix(foot,y,q),t+.094),null,
    (p,q)=>tint(glass,.17+.39*p+.46*q))
  for(const u of [a,e]){
    const s=u===a?1:-1
    b.face(M,F(u,foot,t),F(u,y,t),F(u+s*.087,y,t+.096),F(u+s*.087,foot,t+.096),oak)
  }
}

function stack(b,F,x1,x2,t1,t2,y,high){
  const run=[[x1,t1],[x2,t1],[x2,t2],[x1,t2]]
  for(const [j,[x,t]]of run.entries()){
    const [a,d]=run[(j+1)%4]
    const c=tint(lime,[1,.94,.91,.86][j])
    b.grid(M,1,1,(p,q)=>F(mix(x,a,p),mix(29.744,y,q),mix(t,d,p)),
      null,(p,q)=>tint(c,.46+.51*q))
  }
  const crown=run.map(([u,v])=>F(u,y,v))
  b.face(M,...crown,lime)
  if(!high){
    b.face(M,F(x1+.19,y+.006,t1+.17),F(x2-.13,y+.006,t1+.17),
      F(x2-.13,y+.006,t2-.14),F(x1+.19,y+.006,t2-.14),dark)
    return
  }
  // Only two front caps are resolved in V111. Their centres project
  // to (118,946) and (143,942) at the 1920 px source width.
  for(const [u,head]of [[7.496,33.203],[7.815,33.232]]){
    const [x,,z]=F(u,y,7.191)
    b.lathe(M,x,y,z,[[0,.076],[head-y-.019,.076],[head-y-.017,.134],[head-y+.024,0]],8,iron)
  }
}
export function nineRoof(b,h){
  const F=(x,y,t)=>h.baseLine(x,y,-t)
  gallery(b,h)
  slope(b,F,h.w)
  cross(b,F,h)
  for(const light of lights)dormer(b,F,light)
  stack(b,F,7.298,8.098,6.966,8.726,32.954,true)
  stack(b,F,13.533,14.388,6.983,7.688,31.962,false)
}

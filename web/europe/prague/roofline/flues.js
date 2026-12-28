// 50/10. All cap fittings are in the horizontal plane of their own
// photographed stack. Plaster stains stay on the masonry. The hollow
// openings, bevels and aerial hardware remain three-dimensional.
import {frame,mix,lerp,TAU} from '../vitus/mesh.js'
import {shade} from './slopes.js'
import {local,axes,slate,zinc,tarnish,mv,porcelain,july} from './apron.js'
import measured from './forefield.json' with {type:'json'}

const black=shade(0x1d1515),soot=shade(0x402d28),concrete=shade(0xb89974)
const wire=shade(0x55463f),cream=shade(0xebdbc2),foot=shade(0x47413f)
const copper=shade(0xa77954),lead=shade(0x534b48)
const table={
  square:[844,2351,899,2461,.096,.312],
  double:[962,2581,1036,2959,.124,.389],
  elbow:[1219,2348,1324,2541,.077,.478],
  brick:[1535,2142,1567,2308,.052,.257],
  mast:[1606,2275,1637,2423,.089,.208]
}
function top(b,f,h,width,depth,outline,topsize){
  // A ring of stone with four reveals and a recessed dark floor.
  const [a,c,d,e]=outline
  const [du,dv]=topsize
  const x0=(a+c-du)*.5,x1=x0+du,z0=(d+e-dv)*.5,z1=z0+dv
  const rim=(u,v)=>f(u*width,h,v*depth)
  const q=[[a,d],[c,d],[c,e],[a,e]].map(p=>rim(...p))
  const r=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(p=>rim(...p))
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.face('trim',q[i],r[i],r[j],q[j],concrete)
    b.face('trim',r[i],mv(r[i],-.316),mv(r[j],-.316),r[j],i===3?soot:black)
    b.line('trim',r[i],r[j],.009,4,foot)
  }
  b.face('trim',...r.map(p=>mv(p,-.316)),black)
}
const mouth={
  square:[[[-.5,.5,-.5,.5],[.47,.461]]],
  brick:[[[-.5,.5,-.5,.5],[.48,.367]]],
  double:[[[-.5,.5,-.5,0],[.672,.301]],[[-.5,.5,0,.5],[.672,.277]]],
  elbow:[[[-.5,-.015,-.5,0],[.267,.304]],[[-.5,-.015,0,.5],[.271,.265]],[[-.015,.5,.039,.5],[.327,.166]]],
  mast:[[[-.5,.5,-.5,.5],[.643,.391]]]
}

function place(b,key,west,east){
  const [x,z,h,width,depth,gamma]=measured.caps[key]
  const f=frame([x,z],[x+Math.sin(gamma),z-Math.cos(gamma)])
  const [left,up,right,bottom,dilate,fall]=table[key]
  const outline=key==='elbow'?
    [[-.5,-.5],[-.015,-.5],[-.015,.039],[.5,.039],[.5,.5],[-.5,.5]]:
    [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]
  const apply=(u,v,offset=dilate)=>[(width+2*offset)*u,(depth+2*offset)*v]
  function at(u,v,y,offset=dilate){
    const [s,d]=apply(u,v,offset)
    return f(s,y,d)
  }
  function join(u,v,r=.0){
    const p=at(u,v,h,dilate+r)
    const [a,d]=local(axes[1],p)
    const cross=d>mix(2.1,1.97,Math.min(1,a/12))-.183*Math.max(0,a-12)
    const surface=key==='double'?east.surfaces[1]:cross?east.surfaces[0]:west.surfaces[+(d>0)]
    const y=surface.h(p[0],p[2])
    return Math.max(19.68,Math.min(h-fall-.065,y))
  }
  function siding(a,c){
    const pair=s=>lerp(a,c,s)
    const eastFace=a[1]===.5&&c[1]===.5
    const broad=a[1]===c[1]
    const flat=key==='elbow'&&a[0]===-.015
    const body=(s,v)=>{
      const [u,t]=pair(s)
      if(v<0)return at(u,t,mix(h,h-fall,1+v),dilate*(1+v))
      const floor=key==='double'?19.592:join(u,t)-.045
      return at(u,t,mix(h-fall,floor,v))
    }
    const photo=(s,v)=>{
      const [u,t]=pair(s)
      const k=broad?u+.5:t+.5
      if(key==='square'&&eastFace){
        return porcelain(1560+39*k,v<0?mix(2338,2351,v+1):mix(2351,2441,v))
      }
      if(key==='mast'&&!eastFace)return july(1592+9*k,2281+132*(v+1)*.5)
      const slope=key==='brick'?14:key==='square'?8:key==='mast'?6:17
      const y0=up-slope*k
      const y1=up+(key==='elbow'?47:key==='square'?22:38)-slope*k
      return july(mix(left,right,k),v<0?mix(y0,y1,v+1):mix(y1,bottom-slope*k,v))
    }
    const gain=eastFace?(key==='brick'?[1.272,1.17,.971]:key==='mast'?.947:1.116):
      broad?.927:flat?.553:[1.532,1.391,1.197]
    b.grid('fore',4,1,(s,t)=>body(s,t-1),(s,t)=>photo(s,t-1),gain)
    b.grid('fore',4,3,body,photo,gain)
    // Stepped metal apron turns up the stack then lies on the actual
    // roof. The outermost face of the twin stack drops below the gutter.
    if(key==='double'){
      // The rendered roof ends at the gutter. Keep the lower masonry
      // continuous down to the neighbouring valley behind that edge.
      b.grid('fore',3,2,(s,t)=>mv(body(s,1),-1.719*t),
        (s,t)=>july(963+73*s,2965+34*t-19*s),eastFace?1.192:1.371)
      if(eastFace||!broad)return
    }
    const lip=(s,r)=>{
      const [u,t]=pair(s)
      return at(u,t,join(u,t,.14*r)+mix(.153,.009,r),dilate+.14*r)
    }
    b.grid('trim',7,1,lip,null,lead)
    b.rail('trim',Array.from({length:8},(_,k)=>lip(k/7,.012)),.014,5,slate)
  }
  outline.forEach((pt,i)=>siding(pt,outline[(i+1)%outline.length]))
  for(const [q,left] of mouth[key])top(b,f,h,width,depth,q,left)
  if(key==='double'){
    const loop=[[-.392,23.206,.033],[-.424,22.381,.13],[-.462,21.137,.218],
      [-.463,20.807,.198],[-.493,20.239,.172],[-.537,20.04,.154],[-.89,19.951,.177]]
    for(const i of [0,1])b.rail('trim',loop.map(([a,y,d],j)=>f(a-i*.042*Math.sin(j*.9),y,d+i*.031)),.008,5,cream)
  }
  if(key==='mast')receiver(b,f,h)
  return mouth[key].length
}

// July 2016 view, from left to right, two small dishes on the low arm
// and one larger oblique dish behind the rear strap. The dish faces
// curve toward the feed. Their hidden reverse sides are estimates.
function receiver(b,f,h){
  const rod=(u,y,d,t,k,q,r=.012,mat=wire)=>b.line('trim',f(u,y,d),f(t,k,q),r,5,mat)
  const z=.435
  for(const s of [-1,1])rod(s*.239,21.03,z,s*.239,h-.039,z,.018,lead)
  for(let i=0;i<=8;i++)rod(-.244,h-.158-i*.315,z,.244,h-.158-i*.315,z,.011,wire)
  for(const y of [h-.075,h-.785]){
    for(const s of [-1,1])rod(s*.235,y,z,s*.369,y,.392,.017,zinc)
  }
  rod(-.168,h-.551,.47,-.168,h+1.229,.47,.015,tarnish)
  rod(-1.021,h+1.239,.399,.834,h+1.227,.704,.008,copper)
  for(const dx of [-.842,-.617,-.373,-.103,.158,.418,.636]){
    const d=.573+.165*dx
    rod(dx,h+1.227,d-.127,dx,h+1.227,d+.117,.008,zinc)
  }
  rod(-.177,h-.049,z,-.177,h-.092,1.27,.011,zinc)
  for(let j=0;j<7;j++){
    const d=.65+.089*j
    rod(-.304,h-.036,d,-.07,h-.036,d,.008,cream)
  }
  const bent=[[-.163,h+.811,.51],[-.151,h+.308,.53],[-.261,h-.284,.518],
    [-.267,h-1.54,.517],[-.122,h-2.42,.524],[-.108,20.355,.622]]
  b.rail('trim',bent.map(q=>f(...q)),.009,5,tarnish)
  for(const [u,y,d,r,angle] of [[-.978,h-1.243,.329,.317,-1.15],[-1.213,h-2.086,.368,.334,-1.34],[.45,h-1.829,.477,.461,-1.541]]){
    const sin=Math.sin(angle),cos=Math.cos(angle)
    const p=(a,t,w)=>f(u+a*cos+w*sin,y+t,d-a*sin+w*cos)
    const point=(i,t)=>{
      const a=i*TAU,s=r*t
      return p(s*Math.cos(a),s*Math.sin(a)*1.053,.055*t*t)
    }
    const shell=(s,t)=>point(s,.042+.958*t)
    b.grid('trim',16,3,shell,null,shade(0xe2e0dc))
    b.rail('trim',Array.from({length:17},(_,i)=>point(i/16,1)),.009,4,cream)
    b.line('trim',f(Math.sign(u)*.22,y-.071,.244),p(0,-.052,-.032),.019,5,zinc)
    const feed=p(0,-.079,.392)
    b.line('trim',p(0,-.081,0),feed,.012,5,copper)
    b.line('trim',feed,p(0,-.038,.353),.028,6,cream)
  }
}

export function flues(b,{west,east}){
  const count=Object.keys(measured.caps).reduce((n,k)=>n+place(b,k,west,east),0)
  if(count!==8)throw Error('Mostecká 50/10: flues')
  return {caps:5,vents:count,receivers:3}
}

// Registered views of the projected street corner: U0 and E2 for 272/1,
// P94 and R9 for the doors under the adjoining arcades. Coordinates
// are metres along the existing cadastral baseline. The rear edge
// follows the pedestrian survey. Door depth and hidden leaves are estimates.
import {Color} from 'three'
import {TAU,mix} from '../vitus/mesh.js'
import fit from './square.json' with {type:'json'}
import {faceAxis as axis,arcades,arcadeBack as back,arcadePier as pier} from './passage.js'
import rects from './arcDetails.json' with {type:'json'}

const at=(u,h,d)=>axis(u,h,-d)
const pigment=c=>new Color(c).toArray()
const iron=pigment(0x31312b),wood=pigment(0x402b20),brass=pigment(0xb88c48)
const shade=pigment(0x171515),oak=pigment(0x604128),darkGlass=pigment(0x171f1c)
const finish=u=>u<arcades[0].b?'petVault':'arcVault'
const rail=(b,l,r,y,h,d,w,col=wood)=>b.prism('joinery',axis,l,r,y,h,-d-w,-d,col)
const slot=(name,s,t)=>{
  const [x,y,w,h]=rects[name]
  return [(x+.5+(w-1)*s)/384,1-(y+.5+(h-1)*(1-t))/256]
}
function plate(b,key,l,r,y,h,d,value){
  b.grid('arcDetails',1,1,(s,t)=>at(mix(l,r,s),mix(y,h,t),d),
    (s,t)=>slot(key,s,t),value)
}

// [left, right, spring, apex, reveal, use]. The dark entrance in U0 is
// set off the axis of the middle arch. E2 looks across its eastern door,
// including the shutter folded out against the wall. Only openings with
// a visible head or jamb are included in the less legible western part.
export const openings=[
  [[...fit.jamb[0],13.113,.381,'display'],
   [...fit.jamb[1],13.351,.439,'door'],
   [...fit.jamb[2],14.013,.361,'crystal']],
  [[22.418,26.256,12.72,14.011,.42,'bar'],
   [28.89,30.336,13.574,13.574,.28,'door'],
   [31.37,34.067,12.631,13.832,.306,'restaurant']],
  [[38.362,40.606,13.834,13.834,.253,'jeweller']]
]

function blank(b,l,r,floor,top){
  if(r-l<.005)return
  const to=(s,t)=>at(mix(l,r,s),mix(floor,top,t),back)
  b.grid('arcVault',6,11,to,null,(s,t)=>[
    (.49+.382*Math.sin(Math.PI*s))*(.39+.72*Math.sin(Math.PI*t)),0,.416])
  b.prism('arcVault',axis,l,r,floor,floor+.362,-back,-back+.051,[.54,0,.36])
  b.prism(finish(l),axis,l,r,floor+.344,floor+.371,-back,-back+.066,[.19,0,.355])
}

// The rear wall stops at the intrados. Form the stone reveal, archivolt,
// springing strip and the wooden fanlight on the far side of that void.
function head(b,l,r,y,h,d,top,crystal,flat){
  const w=(r-l)/2,u=l+w,rise=h-y,n=flat?1:26
  const rim=(s,t)=>{
    const a=(s-.5)*Math.PI
    return flat?[mix(l,r,s),h+t]:[u+(w+t)*Math.sin(a),y+(rise+t)*Math.cos(a)]
  }
  b.grid('arcVault',n,4,(s,t)=>{
    const [x,z]=rim(s,0)
    return at(x,mix(z,top,t),back)
  },null,(s,t)=>[.53-.263*t,0,.41])
  b.grid(finish(l),n,2,(s,t)=>at(...rim(s,0),mix(back,d,t)),null,
    (s,t)=>[.127-.078*t,0,.414])
  const frame=[[-.009,-.003],[.005,-.057],[.038,-.065],[.049,-.108],
    [.086,-.107],[.109,-.044],[.151,-.039],[.162,.003]]
  const plaster=[.216,0,.448]
  b.grid(finish(l),n,frame.length-1,(s,t,i,j)=>at(...rim(s,frame[j][0]),back+frame[j][1]),null,plaster)
  for(const [x,sign] of [[l,-1],[r,1]]){
    b.grid(finish(l),1,3,(s,t)=>at(x,mix(y-3.77,y,t),mix(back,d,s)),null,
      (s,t)=>[.181-.108*s,0,.391])
    b.grid(finish(l),frame.length-1,3,(s,t,i)=>at(x+sign*frame[i][0],y-3.59+3.59*t,back+frame[i][1]),null,plaster)
  }
  if(flat)return
  const fan=(s,t)=>{
    const [x,z]=rim(s,0)
    return at(x,mix(y,z,t),d+.014)
  }
  if(crystal){
    b.grid('arcBoh',n,3,fan,(s,t)=>{
      const [x,z]=rim(s,0)
      return [Math.max(0,Math.min(1,(x-l)/(r-l))),.397+.603*t*(z-y)/rise]
    },[1.52,.144,.42])
  }else{
    b.grid('joinery',n,1,fan,null,darkGlass)
    for(const a of [-.61,0,.61]){
      const x=u+a*w
      rail(b,x-.026,x+.026,y,y+rise*Math.sqrt(1-a*a),d-.043,.095,wood)
    }
  }
  b.grid('joinery',n,1,(s,t)=>at(...rim(s,-.089*t),d-.059),null,wood)
  b.grid('joinery',n,1,(s,t)=>at(...rim(s,-.089),mix(d-.059,d+.028,t)),null,oak)
}

function shutter(b,x,y,span,drop,u,open){
  // The east leaf is folded back against the wall, leaving the passage
  // free at eye height. The centre gate uses two closed, panelled leaves.
  const c=open?wood:shade
  rail(b,x,x+span,y,y+drop,u,.071,c)
  for(const h of [.146,.955,drop-.109])
    rail(b,x+.028,x+span-.028,y+h-.046,y+h+.025,u-.035,.044,wood)
  for(const a of [.067,span-.067])
    rail(b,x+a-.037,x+a+.037,y+.048,y+drop-.035,u-.038,.041,wood)
  for(const [lo,hi] of [[.21,.828],[1.055,drop-.238]]){
    if(hi-lo<.13)continue
    for(const f of [x+.17,x+span-.17])
      rail(b,f-.022,f+.022,y+lo,y+hi,u-.026,.034,c)
    for(const h of [lo,hi])rail(b,x+.15,x+span-.15,y+h-.02,y+h+.02,u-.027,.034,wood)
    rail(b,x+.201,x+span-.201,y+lo+.042,y+hi-.042,u-.016,.017,open?oak:iron)
  }
}

function shop(b,record,top,floor,ground){
  const [l,r,spring,peak,recess,name]=record
  const d=back+recess,c=(l+r)/2,crystal=name==='crystal',flat=peak===spring
  const y=Math.max(ground(...axis.plan(l,-back)),ground(...axis.plan(r,-back)))+.029
  head(b,l,r,spring,peak,d,top,crystal,flat)
  b.prism('arcVault',axis,l-.093,r+.093,Math.min(y-.19,floor),y,-d-.06,-back+.189,[.835,0,.471])
  rail(b,l,r,y,spring,d+.037,.038,darkGlass)
  if(name==='door'){
    for(const x of [l+.027,c+.029])shutter(b,x,y+.011,c-l-.056,spring-y-.051,d-.036,false)
    for(const dir of [-1,1]){
      const x=c+dir*.137
      b.rail('joinery',[at(x,y+.882,d-.09),at(x,y+.917,d-.165),at(x,y+1.09,d-.165),
        at(x,y+1.122,d-.09)],.016,6,brass)
    }
  }else{
    if(name==='display'){
      shutter(b,r+.169,y,1.037,spring-y+.102,back-.196,true)
      b.grid('joinery',12,1,(s,t)=>at(r+.169+1.037*s,
        spring+.088+t*.791*Math.sqrt(s*(2-s)),back-.19),null,wood)
      b.line('joinery',at(r+.191,spring+.035,back-.204),at(r+1.174,spring+.609,back-.204),.031,5,iron)
    }
    if(crystal){
      plate(b,'glass',l+.039,c-.021,y+.173,spring,d+.01,[1.25,.184,.57])
      b.grid('arcBoh',1,2,(s,t)=>at(mix(c,r,s),mix(y+.186,spring,t),d+.011),
        (s,t)=>[.466+.53*s,.398*t],[1.14,.347,.639])
    }
    if(name==='jeweller')b.panel('arcKey',axis,l+.092,r-.092,12.612,peak-.021,-d-.005,[1.26,.36,.66])
    const width=r-l
    for(const q of [.064,.501,.936]){
      const x=l+q*width
      rail(b,x-.024,x+.024,y+.159,spring,d-.035,.08,crystal?oak:wood)
    }
    const glow=crystal?.31:name==='bar'?.17:.085
    if(!crystal){
      // A dark backing and two steps of shelving are visible through
      // the glass. Stock hidden by diners and vehicles is not modelled.
      for(const k of [.313,.502,.691]){
        rail(b,l+.105,r-.105,y+(spring-y)*k,y+(spring-y)*k+.039,d+.016,.027,wood)
      }
      b.grid('arcVault',1,2,(s,t)=>at(mix(l+.111,r-.111,s),mix(y+.245,spring-.076,t),d+.034),null,
        (s,t)=>[.134+.124*t,glow*t*.51,.537])
    }
    rail(b,l,r,y,y+.185,d-.053,.079,wood)
  }
  for(const x of [l+.048,r-.048])rail(b,x-.048,x+.048,y,spring,d-.068,.093,wood)
  rail(b,l,r,spring-.046,spring+.056,d-.074,.108,wood)
  rail(b,l,r,spring-.059,spring-.043,d-.08,.044,oak)
}

export function shopfronts(b,ground){
  for(const [i,{a,b:end,top}] of arcades.entries()){
    // The pavement slopes up across all seven arches. Bury the lowest
    // wall course under the high side of each threshold, not above it.
    const floor=ground(...axis.plan(a,-back))-.157
    let previous=a
    for(const entry of openings[i]){
      blank(b,previous,entry[0],floor,top)
      shop(b,entry,top,floor,ground)
      previous=entry[1]
    }
    blank(b,previous,end,floor,top)
  }
  // The west end at 270/3 continues through the return in karmelitska.
  // The east end, including its transverse vault, is closed in oriel.js.
}

function oval(b,key,u,y,d,w,h,rect){
  const pos=(s,t,z)=>at(u+w*(s-.5),y+h*(t-.5),z)
  const uv=([s,t])=>[mix(rect[0],rect[2],s),mix(rect[1],rect[3],t)]
  const rim=t=>[.5+.5*Math.cos(TAU*t),.5+.5*Math.sin(TAU*t)]
  for(let i=0;i<36;i++){
    const pts=[[.5,.5],rim(i/36),rim((i+1)/36)]
    b.face(key,...pts.map(q=>pos(...q,d)),null,[1.272,.15,.66],pts.map(uv))
    b.face('joinery',...pts.map(q=>pos(...q,d+.049)),null,wood)
  }
  b.grid('joinery',36,1,(s,t)=>pos(...rim(s),d+.049*t),null,oak)
  b.rail('joinery',Array.from({length:37},(_,i)=>pos(...rim(i/36),d-.007)),.016,5,
    key==='arcBadge'?brass:wood)
}

function directionPost(b,ground){
  // The same four plates appear in E2 and U0. Their pole is outside
  // the arcade, near the kerb rather than on the face of the pilaster.
  const [u,motor]=fit.plates[1],d=-.663
  const [x,z]=axis.plan(u,-d),level=ground(x,z)
  b.post('joinery',x,z,.035,level-.045,motor+.886,8,pigment(0x888681))
  for(const [key,y,w,h] of [['arrow',motor+.626,.465,.479],['motor',motor,.65,.65],
    ['except',motor-.524,.476,.281],['zone',motor-.948,.601,.517]]){
    const pos=(s,t,off)=>at(u+w*(s-.5)*.98,y+h*(t-.5),d+.192*w*(s-.5)+off)
    const circle=key==='motor',n=circle?28:4
    const edge=i=>circle?[.5+.5*Math.cos(TAU*i/n),.5+.5*Math.sin(TAU*i/n)]:
      [[0,0],[1,0],[1,1],[0,1]][i%4]
    for(let i=0;i<n;i++){
      const p=edge(i),q=edge(i+1),uv=[[.5,.5],p,q]
      b.face('arcDetails',...uv.map(a=>pos(...a,-.056)),null,[1.34,0,.711],uv.map(a=>slot(key,...a)))
      b.face('joinery',...uv.map(a=>pos(...a,-.036)),null,pigment(0x666964))
      b.face('joinery',pos(...p,-.036),pos(...q,-.036),pos(...q,-.056),pos(...p,-.056),iron)
    }
    b.line('iron',at(u-.151,y,d-.037),at(u+.154,y,d+.023),.018,6)
  }
}

// The back of the striped movable sign is visible beside the
// crossing in E2. No legend is legible from the opposite side.
export function bankPost(b,ground){
  const x=-498.23,z=-130.22,y=ground(x,z)
  const f=b.frame([x,z],[x+.921,z+.39])
  const steel=pigment(0x858d91),edge=pigment(0xb2b7ba)
  b.lathe('joinery',x,y-.023,z,[[0,.426],[.042,.43],[.106,.276],[.108,0]],10,iron,0,.731)
  const pole=h=>f(-.031*h,y+h,-.013*h)
  b.line('joinery',pole(.061),pole(2.014),.031,8,steel)
  for(let i=0;i<4;i++){
    const h=.214+i*.15
    b.line('joinery',pole(h),pole(h+.149),.0325,8,pigment(i%2?0xe2e1de:0x962212))
  }
  b.prism('joinery',f,-.357,.256,y+.795,y+1.314,.018,.042,steel)
  const face=a=>f(-.057+.354*Math.cos(a),y+1.696+.354*Math.sin(a),.02)
  for(let i=0;i<28;i++)
    b.face('joinery',f(-.057,y+1.696,.02),face(TAU*i/28),face(TAU*(i+1)/28),null,steel)
  b.ring('joinery',f,-.057,y+1.696,.02,.356,.012,28,edge)
  for(const h of [.889,1.192,1.484,1.88]){
    b.prism('joinery',f,-.201,.106,y+h-.011,y+h+.012,-.066,.034,edge)
  }
}

// The ribbed dark bin sits just inside the raised corner of Lázeňská.
// G10 shows the recessed top, dark base and a short lip above the rim.
function laneBin(b,ground){
  const x=-387.787,z=-86.234,y=ground(x,z)
  const f=b.frame([x,z],[x+.957,z+.292])
  b.lathe('joinery',x,y,z,[[-.112,.203],[.073,.226],[.092,.249],
    [.763,.248],[.791,.227],[.797,0]],12,pigment(0x57534e))
  b.lathe('joinery',x,y,z,[[.767,.249],[.811,.247],[.842,.226],[.846,.146],[.819,.128],
    [.807,0]],12,iron)
  b.prism('joinery',f,-.139,.141,y+.812,y+.967,-.175,-.088,shade)
}

export function signs(b,ground){
  laneBin(b,ground)
  directionPost(b,ground)
  // The red street tablet is fixed to the second pier. Both S-shaped
  // wall anchors lie a little below their stone imposts in U0 and E2.
  const [street,nameY]=fit.plates[0]
  rail(b,street-.433,street+.433,nameY-.232,nameY+.233,-.241,.133,shade)
  plate(b,'street',street-.413,street+.413,nameY-.214,nameY+.215,-.244,[1.38,0,.81])
  for(const [u,y] of [[6.284,13.075],[13.211,13.216]]){
    const p=(du,dy)=>at(u+du,y+dy,-.194)
    b.line('iron',p(-.183,.033),p(.182,.033),.022,6)
    b.line('iron',p(0,-.204),p(0,.081),.018,6)
    for(const dir of [-1,1])
      b.rail('iron',[p(0,-.115),p(dir*.069,-.042),p(dir*.083,.043),p(dir*.13,.045)],.013,6)
  }
  // The small display just inside the east passage is seen almost
  // edge-on across the square. The larger arched window is behind it.
  const east=5.191
  b.prism('plinth',axis,-4.257,-2.658,12.57,13.946,-5.486,-5.22,[.807,0,.572])
  rail(b,-4.196,-2.676,9.975,12.622,east,.232,wood)
  rail(b,-4.135,-2.737,10.119,11.259,east-.017,.032,oak)
  for(const x of [-4.14,-3.45,-2.792])rail(b,x,x+.053,10.002,11.297,east-.029,.048,wood)
  b.panel('arcShop',axis,-4.134,-2.738,11.336,12.557,-east+.024,[1.59,.373,.54])
  rail(b,-4.22,-2.651,11.26,11.338,east-.074,.146,wood)
  // Changing-rate board facing along the arcade, and a separate board
  // beside the crystal shop on the rear wall.
  const [rate,rateY]=fit.plates[2]
  const edge=arcades[0].arches[2][0]
  b.prism('joinery',axis,edge-.008,edge+.058,11.747,12.796,-.908,-.233,wood)
  b.grid('arcDetails',1,1,(s,t)=>at(edge+.061,mix(11.759,12.785,t),mix(.241,.897,s)),
    (s,t)=>slot('change',s,t),[1.42,.052,.62])
  rail(b,rate-.34,rate+.337,rateY-.528,rateY+.507,back-.129,.131,wood)
  plate(b,'change',rate-.305,rate+.305,rateY-.484,rateY+.484,back-.131,[1.147,.079,.625])
  b.line('iron',at(14.127,12.886,back),at(14.127,13.038,back-.557),.036,7)
  b.ring('joinery',axis,14.127,12.823,.402-back,.144,.025,12,brass)
  for(const [key,x,y,w,quad] of [
    ['arcCafe',24.105,13.787,1.403,[.246,.357,.704,.837]],
    ['arcEat',31.313,13.739,1.517,[.231,.312,.727,.836]]
  ]){
    oval(b,key,x,y,.38,w,.786,quad)
    for(const dir of [-1,1])
      b.line('iron',at(x+dir*.363,y+.329,.402),at(x+dir*.537,15.236,.402),.014,5)
  }
}

// Only the 2016 view has the suspended blue oval in this span.
export function shopBadge(b){
  const u=16.055,d=.352
  oval(b,'arcBadge',u,13.91,d,1.435,1.036,[.023,.015,.956,.993])
  for(const dir of [-1,1]){
    b.line('iron',at(u+.392*dir,14.323,d+.022),at(u+.761*dir,14.973,d+.022),.012,5)
  }
}

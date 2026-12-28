// Street observations in U0 (2012) and E2 (2016). The square parasol
// and the 2016 striped post are different dates at the same street end.
import * as T from 'three'
import {masonry,frame,TAU} from '../vitus/mesh.js'
import {stools,parasol,cornerPoint,poles,tables} from '../roofline/queue.js'
import notes from '../roofline/square_cast.json' with {type:'json'}
import {october} from './gelato.js'
import {bankPost,shopBadge} from './arcade.js'

const ink=n=>new T.Color(n).toArray()
const pole=ink(0x7c7771),cream=ink(0xe3cfac),walnut=ink(0x433023),brass=ink(0x826347)
const grey=ink(0x939698),rust=ink(0x6d422d),lining=ink(0x3d2d27)
const key='joinery'
const cloth=0xf6e7c5
const a=parasol.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
const site=(u,v)=>cornerPoint(parasol.u+u*c-v*s,parasol.v+u*s+v*c)
const tableSites=tables.map(([u,v])=>cornerPoint(u,v))
const poleBase=site(0,0)
const ends=site(1,0),corner=frame(poleBase,ends)
export function cafeTop(x,z,ref,pad=0){
  if(!poles[ref]||x< -500||x> -488||z< -141||z> -127)return -Infinity
  const [u,v,h,w,r]=poles[ref]
  const d=Math.hypot(x-u,z-v)
  if(d<pad+(pad?.062:w*.51))return 10.681+h+r*.5
  if(ref==='e2'){
    if(Math.hypot(x+498.23,z+130.22)<pad+.381)return 12.827
    return -Infinity
  }
  const X=x-poleBase[0],Z=z-poleBase[1]
  if(!pad&&Math.abs(X*corner.dx+Z*corner.dz)<parasol.w+.014&&
      Math.abs(Z*corner.dx-X*corner.dz)<parasol.d+.014)return 13.434
  if(Math.hypot(X,Z)<.088+pad)return 13.421
  for(const [tx,tz] of tableSites)if(Math.hypot(x-tx,z-tz)<.396+pad)return 11.569
  for(const chair of stools)if(Math.hypot(x-chair.x,z-chair.z)<.267+pad)return 11.584
  return -Infinity
}
function shelter(b,walk){
  const {w,d}=parasol
  const [x,z]=poleBase,y=walk(x,z)
  b.lathe(key,x,y,z,[[-.04,.218],[.076,.218],[.102,.064],[.207,.052],[2.65,.046],[2.93,.014]],10,walnut)
  const point=(u,v,h)=>{
    const [x,z]=site(u*w,v*d)
    return [x,y+h,z]
  }
  const rim=(j,k)=>[[-1,k],[k,1],[1,-k],[-k,-1]][j]
  for(let j=0;j<4;j++){
    const cover=(u,t,dh=0)=>{
      const [m,n]=rim(j,2*u-1)
      const bag=Math.sin(Math.PI*u*2)**2
      return point(m*t,n*t,2.851-.81*t-.052*t*(1-t)-.039*t*bag-.012*Math.sin(Math.PI*t)+dh)
    }
    const tone=ink(cloth)
    b.grid(key,16,9,(u,t)=>cover(u,.027+t*.973),null,(u,t)=>tone.map(v=>v*(.83+.094*Math.cos(u*9.83)*t)))
    b.grid(key,16,3,(u,t)=>cover(u,1,-t*(.196-.011*Math.cos(u*12))),null,cream)
    b.grid(key,16,1,(u,t)=>cover(u,1,-(.209-.011*Math.cos(u*12))+.016*t),null,rust)
    b.grid(key,12,4,(u,t)=>cover(u,.252*t,.065),null,cream)
    b.grid(key,12,1,(u,t)=>cover(u,.252,.034+.031*t),null,walnut)
    for(const u of [0,.5]){
      const tip=cover(u,1,-.039)
      b.line(key,point(0,0,2.759),tip,.014,5,pole)
      b.line(key,point(0,0,2.016),cover(u,.522,-.046),.012,5,rust)
    }
    if(j===3){
      // Folded brown print on the outer hem visible in U0.
      b.grid('squareRoof',8,2,(u,t)=>{
        const [x,y,z]=cover(.032+.235*u,1,-.171+.132*t)
        const [a,b]=site(0,-d-.004)
        return [x+a-site(0,-d)[0],y,z+b-site(0,-d)[1]]
      },(u,t)=>[(193+64*u)/1920,1-(1245-16*t+5*u)/1440],[1.426,0,.628])
    }
  }
  b.lathe(key,x,y,z,[[2.797,.047],[2.947,.051],[2.984,.001]],10,ink(0xc1a484))
}


function terrace(b,walk){
  for(const [x,z]of tableSites){
    const y=walk(x,z)
    b.lathe(key,x,y,z,[[-.041,.153],[.051,.154],[.092,.044],[.636,.041],[.698,.178]],9,lining)
    b.lathe(key,x,y,z,[[.688,.002],[.688,.366],[.744,.369],[.746,.002]],22,walnut)
    b.lathe(key,x+.253,y+.746,z+.115,[[0,.034],[.133,.049],[.139,.029]],8,cream)
  }
  for(const {x,z,yaw} of stools){
    const c=Math.cos(yaw),s=Math.sin(yaw),y=walk(x,z)
    const Q=(i,h,d=0)=>[x+c*i+s*d,h+y,z-s*i+c*d]
    b.prism(key,Q,-.193,.193,.432,.462,-.183,.206,walnut)
    for(const j of [-1,1]){
      for(const k of [-1,1]){
        const [X,,Z]=Q(j*.186,0,k*.193)
        b.line(key,[X,walk(X,Z)-.014,Z],Q(j*.159,.446,k*.145),.019,5,brass)
      }
      b.line(key,Q(j*.18,.434,-.15),Q(j*.188,.861,-.223),.022,6,brass)
    }
    const slat=(u,h)=>Q(.204*Math.cos(Math.PI*u),h+.052*Math.sin(u*Math.PI),-.209-.074*Math.sin(u*Math.PI))
    b.grid(key,9,2,(u,t)=>slat(u,.613+.216*t),null,lining)
    b.rail(key,Array.from({length:9},(_,j)=>slat(j/8,.842)),.018,6,brass)
  }
}
function streetSign(b,walk,ref){
  const rain=ref==='e2'
  const [x,z,H,width,h]=poles[ref]
  const ground=walk(x,z),y=ground+H
  const f=frame([x,z],[x-(rain?.721:.891),z+(rain?.697:.452)])
  b.post(key,x,z,.029,ground-.033,y+h*.484,9,grey)
  b.prism(key,f,-width*.5,width*.5,y-h*.5,y+h*.5,.032,.054,grey)
  if(!rain)b.grid('squareRoof',4,3,(u,v)=>f(width*(u-.5),y+h*(v-.5),.056),
    (u,v)=>[(508+58*u)/1920,1-(1227-43*v)/1440],[1.37,0,.667])
  else{
    // Rectangular sign back and the two U clamps from E2. Viewed
    // from the opposite side in 2012, its face and position differ.
    b.grid('signBack',5,4,(u,v)=>f(width*(u-.5),y+h*(v-.5),.056),null,[1.311,0,.657])
    for(const j of [-1,1])b.prism(key,f,-.106,.111,y+j*.14-.011,y+j*.14+.012,-.015,.067,pole)
  }
}

function rainCover(b,walk,index,r,h,tilt,shade){
  const [, , ,x,z,,degrees]=notes.e2[index]
  const yaw=degrees*Math.PI/180,s=Math.sin(yaw),c=Math.cos(yaw)
  const base=walk(x,z)
  const shaft=y=>[x+.279*s+.047*c+tilt*(y-1.28),base+y,z+.279*c-.047*s]
  const [cx,,cz]=shaft(h)
  const centre=shaft(h-.038),tip=shaft(h+.044)
  b.line(key,shaft(1.094),tip,.009,5,lining)
  b.line(key,shaft(1.062),shaft(1.217),.019,6,walnut)
  const P=(i,u,t)=>{
    const a=TAU*(i+u)/8
    const ribs=1+.058*t*(1-4*u*(1-u))
    const dx=r*t*ribs*Math.cos(a),dz=r*t*ribs*Math.sin(a)
    return [cx+dx,base+h-.212*t*t-.024*t*Math.sin(u*Math.PI)-tilt*dx,cz+dz]
  }
  for(let i=0;i<8;i++){
    const cloth=ink(shade).map(v=>v*(1+.09*Math.cos(i+.871)))
    b.grid(key,4,6,(u,v)=>P(i,u,.004+.996*v),null,cloth)
    b.rail(key,Array.from({length:7},(_,j)=>P(i,0,j/6)),.0036,4,lining)
    b.line(key,shaft(h-.324),P(i,0,.668),.0036,4,pole)
  }
  b.line(key,centre,tip,.013,6,pole)
}

export function squareFurnishings(group,mats,walk){
  function add(name,build){
    const part=new T.Group(),b=masonry(part,mats)
    part.name=name
    build(b)
    b.finish()
    for(const mesh of part.children)mesh.castShadow=mesh.receiveShadow=true
    group.add(part)
    return part
  }
  const wet=add('38/24 · říjen 2016',b=>{october(b);streetSign(b,walk,'e2')})
  const dry=add('38/24 · září 2012',b=>{
    shelter(b,walk);terrace(b,walk);streetSign(b,walk,'u0')
  })
  const temporary=add('Mostecká · přenosné značení',b=>{bankPost(b,walk);shopBadge(b)})
  const umbrellas=[[3,.626,2.109,-.052,0x343c47],[9,.604,2.038,.077,0x756e75],
    [11,.551,2.027,.038,0x2b343b]].map(args=>{
      const part=add('Mostecká · deštník '+args[0],b=>rainCover(b,walk,...args))
      const [, , ,x,z]=notes.e2[args[0]]
      return {part,x,z,y:walk(x,z)+.9}
    })
  return (camera,close)=>{
    const ref=camera?.userData?.calendar
    wet.visible=close&&ref==='e2'
    dry.visible=close&&ref==='u0'
    temporary.visible=close&&ref!=='u0'
    for(const {part,x,y,z}of umbrellas){
      const p=camera?.position
      part.visible=wet.visible&&!!p&&Math.hypot(x-p.x,y-p.y,z-p.z)>
        Math.max(1.03,(1.22+T.MathUtils.smoothstep(16-camera.fov,0,12)*2.09)/Math.tan(camera.fov*Math.PI/360))
    }
  }
}

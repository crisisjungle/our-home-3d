import * as T from 'three'
import {random,tau} from '../outside-art.js'
import {seaLevel} from './rock-surface.js'

const {sin,cos,abs,min,max,pow,floor,hypot}=Math
const {smoothstep,lerp}=T.MathUtils

// Four spillways have real upstream pools and a flat lip. River length and
// width, as well as x, y, z, are all measured in metres in the flight world.
export const spillways=[
  {x:122,z:498,y:202,w:100,l:235},
  {x:-480,z:734,y:160,w:50,l:175},
  {x:763,z:1244,y:343,w:58,l:201},
  {x:-1225,z:24,y:82,w:54,l:130}
]
export function channel(o,z){
  const s=(z-o.z)/o.l,t=sin(Math.PI*s)
  const shift=o.w*.18*sin(s*4.)*s
  const span=o.w*.5*(1.03+.14*sin(11*s)+.54*t*t)*(1.-smoothstep(s,.79,1))
  return [o.x+shift,max(0,span)]
}

// Terraces are continuous indexed rings. Cracks and bedding planes follow
// the rock itself, even when viewed from the side or directly from above.
export function buildMesas(map){
  const rng=random(120543),sprout=random(27687),positions=[],paint=[],indices=[],trees=[],mesas=[]
  const minY=seaLevel-15
  function vertex(x,y,z,c,moss,ao){
    positions.push(x,y,z);paint.push(c,moss,ao)
    return paint.length/3-1
  }
  function mesa(cx,cz,rx,rz,h,shape=0,water=null){
    const from=indices.length,start=positions.length
    const dist=hypot(cx,cz),small=shape===1,far=dist>2390
    const near=dist<1570&&!small&&!far
    const n=water?80:far?15:small?19:near?43:24
    const seed=rng()*tau,tilt=rng()*.25-.12,col=rng()
    const exponent=1.93+1.76*rng(),incision=.14+.23*rng()
    const foot=(water?.125:small?.39:.18)*(.61+.84*rng())
    const len=near||water?7:far?2:small?3:5
    const bands=max(1,floor(len*(.28+.75*(h-minY)/540)+rng()*1.4))
    const section=Array.from({length:n},(_,i)=>{
      const angle=tau*i/n,ux=cos(angle),uz=sin(angle)
      const r=1/pow(abs(ux)**exponent+abs(uz)**exponent,1/exponent)
      const fold=sin(5.*angle-seed)+.8*cos(8.*angle+2.-seed)
      const f=1+.097*sin(3*angle+seed)+.064*sin(7*angle-seed)
           +.089*(rng()-.5)-incision*.53*smoothstep(fold,.64,1.63)
      const wall=.55+.38*rng()
      return {ux,uz,r,f,wall,angle}
    })
    let last
    function ring(t,r,ao,moss,cap,treeChance=0,ledge=0,level=0){
      const start=positions.length/3
      for(let i=0;i<n;i++){
        const {ux,uz,r:rad,f,wall,angle}=section[i]
        const relief=.029*cos(4*angle+t*4+seed)+.034*sin(6*angle+t*4.68)+.011*(rng()-.5)
        const outcrop=smoothstep(sin(2*angle+seed+level*4.4)+.57*cos(5.*angle-level)+.65*sin(3*angle+seed),-.41,1.34)
        const k=(r+ledge*(.061+.94*outcrop))*rad*(f+relief)
        let x=cx+rx*(k*ux+tilt*(1-t)),z=cz+rz*(k*uz+.057*sin(t*8+seed)*(1-t))
        const lift=sin(angle*2+seed)*.029+cos(3*angle+t+seed)*.018+.003*(rng()-.5)
        let y=lerp(minY,h,t)+(h-minY)*lift*(1.-.37*smoothstep(t,.68,1.))*min(1,r*3.4)
        if(cap)y+=min(14.,rx*.095)*(1.-r*r)*(.59+.45*sin(x*.04+z*.056+seed))
        let allowTrees=true
        if(water){
          const q=abs((x-cx)/water.w)
          const face=1-smoothstep(q,.64,1.08)
          if(uz<0&&face>0){
            // Recess the wall behind the falling water, while keeping the
            // rim flush with the river surface.
            const target=water.z+rz*(1-r)*(.71+.29*t)+(1-t)*rz*.262
            z=lerp(z,max(water.z+(1-t)*3.,target),face)
          }
          const [river,width]=channel(water,z)
          const edge=abs(x-river)-width
          if(cap){
            const lane=smoothstep(edge,-11,27)
            y=lerp(h-2.21,max(h+4.,y+5.),lane)
            const bank=smoothstep(edge,-7,8)*smoothstep(32.-abs(edge),0,21)
            y+=bank*2.54
            if(z>water.z+water.l-6)y+=5.*smoothstep(z-water.z-water.l,-6.,19.)
            if(z<water.z+water.l+24&&edge<14)allowTrees=false
          }else if(uz<0){
            y=lerp(y,min(y,lerp(minY,h-2.21,t)),face)
            if(face>.015)allowTrees=false
          }
        }
        const lichen=cap?moss:moss-.66*(1.-outcrop)
        const ambient=ao+(1.-ao)*.43*(1.-outcrop)
        vertex(x,y,z,.48*col+.52*wall,lichen,ambient*wall*1.22)
        if(last!==undefined){
          const j=(i+1)%n
          indices.push(last+i,start+i,start+j,last+i,start+j,last+j)
        }
        if(!far&&allowTrees&&treeChance>0&&sprout()<treeChance*(cap?1:outcrop)){
          const size=(cap?5.7:3.8)+sprout()**2*(cap?13:9)
          trees.push([x,y,z,size,cap])
        }
      }
      last=start
    }
    ring(0,1+foot,.72,-.42,false)
    for(let j=0;j<bands;j++){
      // Fractures wash out independently along the circumference. Deep
      // vertical ribs alternate with unbroken walls and isolated ledges.
      const t=(j+.83+.37*(rng()-.5))/(bands+.23)
      const radius=1.+foot*(1.-t)**1.61+.067*sin(t*9+seed)+.081*(rng()-.5)
      const offset=min(.088/bands,5./(h-minY))
      const bevel=(small?.15:.074)*(.32+1.18*rng())
      if(!far)ring(t-offset*2,radius,.62,-.42,false,0,-bevel*.28,j)
      ring(t-offset,radius,.92,-.43,false,0,bevel,j)
      if(!far){
        const green=rng()>.35
        ring(t,radius,1,green?.18:-.52,false,green?.57:0,bevel*.78,j)
        ring(t+offset*.38,radius,green?.73:.85,green?.17:-.36,false,0,-bevel*.59,j)
      }
    }
    ring(.975,.969,.77,-.37,false)
    ring(.991,1.014,.93,-.19,false)
    ring(1,1,1,.42,true,.58)
    const capRings=water?14:near?4:2
    for(let j=1;j<capRings;j++)ring(1,1-j/capRings,1,.45,true,.19)
    const id=vertex(cx,water?h-2.21:h+min(8,rx*.05),cz,col,.52,1)
    for(let i=0;i<n;i++)indices.push(last+i,id,last+(i+1)%n)
    const bound=new T.Sphere(new T.Vector3(cx,(minY+h)*.5,cz),0)
    for(let i=start;i<positions.length;i+=3){
      bound.radius=max(bound.radius,(positions[i]-cx)**2+(positions[i+1]-bound.center.y)**2+(positions[i+2]-cz)**2)
    }
    bound.radius=Math.sqrt(bound.radius)
    mesas.push({from,to:indices.length,bound})
  }
  for(const water of spillways)mesa(water.x,water.z+water.l*.74,water.w*2.07,water.l*.74,water.y,0,water)
  // A winding open passage through the sea stacks. The first
  // spillway is visible both from the balcony and from the entry channel.
  const ridges=[
    [-328,445,109,94,58],[-505,514,119,72,-9],[-606,422,66,58,139],
    [-387,325,39,35,-96,1],[-285,520,61,65,8,1],[-542,431,35,47,139,1],
    [377,529,120,173,132],[452,612,124,115,160],[311,378,85,76,17],
    [291,532,68,76,165,1],[25,565,35,43,87,1],[-51,666,56,75,161,1],
    [240,675,78,79,241],[281,683,40,51,271,1],[-70,716,27,41,181,1],
    [494,420,55,62,-62,1],[368,265,47,41,-66,1],[262,347,35,35,-105,1],
    [407,825,161,106,284],[570,934,148,204,349],[246,936,170,133,150],
    [154,1085,135,136,291],[390,944,74,91,319],[538,835,54,56,390],
    [-597,1224,227,192,162],[-880,716,209,156,215],[-751,731,130,87,164],
    [-378,1125,79,92,147],[-661,708,66,67,105],[-598,821,50,56,135,1],
    [-447,1324,64,88,264],[-781,1058,162,145,233],[-625,1167,92,69,232],
    [-200,1506,175,182,105],[-365,1419,148,107,188],[-84,1597,67,95,163,1],
    [233,1656,140,189,203],[532,1801,291,234,282],[320,1840,137,121,331],
    [724,1607,323,212,456],[989,1319,172,189,331],[633,1353,61,73,290],
    [852,1738,159,165,472],[770,1673,90,67,499],[1302,1048,178,91,212],
    [1073,777,184,141,200],[1205,633,72,91,262],[952,579,46,56,181,1],
    [934,95,159,156,46],[804,71,111,80,7],[1055,102,119,87,142],
    [882,-48,97,72,92],[1212,-296,106,97,-42],[1210,-163,64,106,-95],
    [-779,15,135,142,129],[-711,-102,62,53,6,1],[-935,-21,98,88,112],
    [-1347,405,305,228,301],[-1096,335,121,137,252],[-1233,269,189,101,229],
    [-1466,112,132,167,175],[-1402,-60,57,77,120,1],[-1124,74,42,46,9,1],
    [-1116,1254,246,249,213],[-1298,1365,225,124,328],[-955,987,92,89,272],
    [-1586,654,87,71,263],[-1608,-416,97,102,-14],[-1692,-296,92,98,-83],
    [-363,-834,127,85,-65],[-412,-891,67,70,-16],[-155,-959,50,49,-116,1],
    [417,-1178,184,177,87],[577,-1234,66,118,133],[338,-1110,95,88,51],
    [700,-986,34,43,-51,1],[247,-1070,67,51,-102,1],
    [-776,-1321,211,119,83],[-933,-1390,140,156,127],[-1110,-1406,71,118,204],
    [1613,-1111,121,118,66],[1735,-1036,115,77,11],
    [1584,504,169,171,97],[1785,549,168,106,176],[1703,388,102,67,103]
  ]
  for(const ridge of ridges)mesa(...ridge)
  for(let j=0;j<2;j++)for(let i=0;i<42;i++){
    const a=tau*(i+rng()*.61)/42,s=2890+j*1530+rng()*512
    if(sin(a)<-.54)continue
    const h=62+rng()*418+j*185
    const rx=164+rng()*426,rz=135+rng()*433
    mesa(s*cos(a),s*sin(a),rx,rz,h)
    mesa((s-69)*cos(a+.053),(s-69)*sin(a+.053),rx*.52,rz*.63,h+rng()*188-89)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('paint',new T.Float32BufferAttribute(paint,3))
  g.setIndex(indices);g.computeVertexNormals()
  map.raster(positions,indices)
  return {geometry:g,mesas,trees}
}

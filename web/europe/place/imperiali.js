// Via dei Fori Imperiali. All positions in metres relative to the sill of
// Santa Maria di Loreto. The garden is the pre-excavation one, as it appears
// on the February 2006 Vittoriano photograph. The perimeter is OSM v1.
import * as T from 'three'
import ways from '../../../scripts/europe/imperiali.json'
import {line,tau} from '../inside/stone.js'
import greenery from '../prague/data/leaf.webp'
import bark from '../domes/trunk.webp'
import lawn from './prato.webp'
import {plantedBed,shadeTree} from './bed.js'

const pole=0x363539,casing=0x29282c,travertine=0xe2d9c9
const row=i=>ways[i].line
const border=row(60616316)
const edgePoint=(a,b)=>{
  const z=-54.942
  return [a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]),z]
}
const island=[edgePoint(border[0],border[1]),...border.slice(1,7),edgePoint(border[6],border[7])]
const lamps=[[-24.61,-15.77,-.23],[-50.34,-7.48,.229],[-86.03,-11.71,-.385],[-111.79,-11.49,.392]]
// Pe-Jo 2006, points on the lawn projected using scripts/europe/domes/prato.py.
// The two fan-shaped crowns to the right are pines. The left-hand pair
// of palms have fronds falling well below their crown centres.
const palms=[[19.85,-38.84,11.48,3.98],[22.89,-29.13,13.22,3.39]]
const pines=[[24.06,-24.05,17.67,5.46],[11.7,-32.66,18.98,6.03]]
export async function plants(materials){
  const loader=new T.TextureLoader()
  const [map,stem,turf]=await Promise.all([greenery,bark,lawn].map(src=>loader.loadAsync(src)))
  stem.colorSpace=T.SRGBColorSpace;stem.wrapS=stem.wrapT=T.RepeatWrapping
  materials.leaves=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map,alphaTest:.43})
  materials.trunk=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:stem})
  turf.colorSpace=T.SRGBColorSpace;turf.wrapS=turf.wrapT=T.MirroredRepeatWrapping
  turf.anisotropy=4
  materials.prato=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:turf})
  materials.running=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x008e65})
}
function palm(b,x,z,y,size){
  b.lathe('trunk',x,z,[[.067,.32],[.42,.371],[1.3,.304],[y-.6,.233],[y-.14,.435],[y,.403]],9,0xe9ccad)
  for(let j=0;j<32;j++){
    const az=2.399963*j+x,dx=Math.cos(az),dz=Math.sin(az)
    const sweep=size*(.66+.33*Math.sin(j*.086)),h=size*(1.49-.036*j)
    const p=(u,off=0,tip=0)=>[x+dx*u*sweep-dz*off,y+u*(h-size*u)-tip,z+dz*u*sweep+dx*off]
    const tint=j>25?0x5a562e:j>18?0x40481f:0x48572e
    b.rib('stone',line(7,t=>p(t)),[.051,.047,.043,.035,.03,.024,.021,.011],0x594d26,4)
    for(let i=0;i<12;i++){
      const u=.095+i*.072,v=u+.079
      const w=size*(.051+.061*Math.sin(u*3.14159))
      for(const s of [-1,1]){
        b.quad('stone',p(u),p(u+.19,w*s,.196),p(v+.15,w*s,.204),p(v),tint)
      }
    }
  }
}
function planter(b,x,z,angle,i){
  const tint=0xc8bdac
  b.box('slab',x,.029,z,.963,.604,.963,tint,angle)
  const c=Math.cos(angle),s=Math.sin(angle)
  const at=(u,y,v)=>[x+u*c-v*s,y,z+u*s+v*c]
  for(let j=0;j<4;j++){
    const pt=(u,y,r)=>at(u*Math.cos(j*tau/4)+r*Math.sin(j*tau/4),y,-u*Math.sin(j*tau/4)+r*Math.cos(j*tau/4))
    b.rib('stone',[pt(0,.624,.506),pt(.451,.069,.506),pt(.451,.613,.506),pt(-.451,.613,.506),
      pt(-.451,.066,.506),pt(0,.624,.506)],.019,pole,5)
  }
  // Cone-shaped shrubs / box planters, each on its own recorded side of
  // the street. No placements outside the limits of this part of Rome.
  b.lathe('stone',x,z,[[.61,.106],[.75,.475],[1.02,.421],[2.29,.101],[2.46,.02]],8,0x243018)
  for(let j=0;j<53;j++){
    const az=2.399963*j+i,q=j/53
    b.grid('leaves',1,1,(u,v)=>{
      const d=.545*(1-q),r=.655*(u-.5)
      return [x+Math.cos(az)*d-r*Math.sin(az),.689+1.734*q+(v-.5)*.508,
        z+Math.sin(az)*d+r*Math.cos(az),u,v,.66+.38*v]
    },0x485c38)
  }
}
function signal(b,x,z,theta,s){
  const c=Math.cos(theta),sn=Math.sin(theta)
  const at=(u,y,v)=>[x+u*c-v*sn,y,z+u*sn+v*c]
  b.lathe('stone',x,z,[[0,.113],[.284,.118],[.603,.078],[4.732,.066]],9,pole)
  b.rib('stone',line(24,t=>at(.08*t,4.659+1.751*Math.sin(t*Math.PI*.5),s*4.85*(1-Math.cos(t*Math.PI*.5)))),.067,pole,7)
  const light=(u,y,v)=>{
    b.box('stone',...at(u,y,v),.278,.818,.342,casing,theta)
    for(let j=0;j<3;j++){
      const points=line(15,t=>at(u-.165,y+.145+.262*j+Math.sin(t*tau)*.098,v+Math.cos(t*tau)*.098))
      for(let h=1;h<points.length;h++){
        const mid=at(u-.165,y+.145+.262*j,v)
        b.quad(j?'stone':'running',points[h-1],points[h],mid,mid,j?0x121512:0x36b574)
      }
      b.box('stone',...at(u-.19,y+.254+.262*j,v),.274,.014,.225,0x202224,theta)
    }
  }
  light(-.106,2.427,s*.203)
  light(.046,5.557,4.82*s)
}
function streetlamp(b,x,z,theta){
  b.lathe('stone',x,z,[[0,.231],[.098,.237],[.181,.19],[.343,.211],[.393,.21],[.471,.173],
    [1.539,.111],[1.608,.148],[1.716,.102],[2.238,.101],[2.351,.135],[2.497,.102],
    [6.057,.072],[6.251,.101],[6.337,.064],[7.624,.048],[7.728,.091],[7.92,.02]],11,pole)
  for(let j=0;j<3;j++){
    const a=theta+tau*j/3
    const pt=(u,y)=>[x+Math.cos(a)*u,y,z+Math.sin(a)*u]
    const scroll=[[0,6.49],[.072,6.891],[.216,7.228],[.378,7.379],[.576,7.45],[.75,7.457],[.912,7.383],
      [1.014,7.214],[1.043,7.05],[.968,6.907],[.865,6.869],[.809,6.946],[.879,7.018]]
    b.rib('stone',scroll.map(p=>pt(...p)),.027,pole,5)
    b.rib('stone',[pt(0,6.341),pt(.214,6.926),pt(.394,7.013),pt(.628,6.997),pt(.754,6.879),pt(.754,6.322)],.032,pole,6)
    const [u,,v]=pt(.754,6.3)
    b.lathe('stone',u,v,[[6.192,.171],[6.271,.098],[6.452,.077],[6.503,.018]],10,pole)
    b.lathe('light',u,v,[[6.046,.012],[6.071,.152],[6.092,.21],[6.194,.161]],10,0xffe9c4)
  }
}

function croppedPlot(b){
  const bed=island.map(([x,z])=>new T.Vector2(x,z))
  for(const face of T.ShapeUtils.triangulateShape(bed,[])){
    const [a,d,e]=face.map(i=>[island[i][0],.123,island[i][1]])
    b.grid('prato',1,1,(u,v)=>{
      const x=(a[0]+(d[0]-a[0])*u)*(1-v)+e[0]*v,z=(a[2]+(d[2]-a[2])*u)*(1-v)+e[2]*v
      return [x,.123,z,x/12.8,z/12.8]
    })
  }
}
export function imperiali(b,add,paving,site){
  function course(p,size,h,w,color,drop=0){
    for(let i=1;i<p.length;i++){
      const a=p[i-1],d=p[i],dx=d[0]-a[0],dz=d[1]-a[1],l=Math.hypot(dx,dz),n=Math.ceil(l/size)
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,x=a[0]+dx*t,z=a[1]+dz*t
        if(x< -131.98||z< -54.969||z>122.96||x>121.97)continue
        b.box('slab',x,.001+drop,z,l/n-.011,h,w,color,Math.atan2(dz,dx))
      }
    }
  }
  if(paving)plantedBed(b,paving,site,border.slice(0,-1),{seams:[-55,-53.65151515]})
  else{
    // Isolated plate checks have no Prague pavement outside their crop.
    croppedPlot(b)
    course(island,1.076,.23,.263,0xc9c8bb)
  }
  for(const [x,z,h,r]of palms){
    palm(b,x,z,h,r);add(x,z,h+1.63,.578,.578)
  }
  for(const [x,z,h,r]of pines){
    shadeTree(b,x,.123,z,h-.123,r,0x495d2c,true);add(x,z,h,.598,.598)
  }
  for(const [x,z,a]of lamps){streetlamp(b,x,z,a);add(x,z,7.92,.465,.465)}
  const road=row(836548365),edge=road.slice(11,26).map(([x,z])=>[x-(x+62.333)*.0298,z-(z+62.815)*.0298])
  course(edge,1.277,.156,.37,travertine)
  course([edge.at(-1),[-98.18,-18.074],[-118.531,-9.337],[-131.88,-2.641]],1.244,.109,.357,0xe9e1cd)
  course([[115.21,-37.9],[45.674,-50.4],[39.344,-4.354]],1.266,.083,.221,travertine)
  // The three flights terminate in the gravel area. Limit their rise to
  // the height of the surveyed square, which is level in the composite.
  for(const id of [836548338,43573821,836548340]){
    const [[x,z],[u,v]]=row(id),l=Math.hypot(u-x,v-z),k=Math.atan2(v-z,u-x)
    for(let j=0;j<5;j++){
      const t=(j+.5)/5
      b.box('slab',x+(u-x)*t,.002,z+(v-z)*t,l/5-.008,.042+.029*j,4.47,0xddd6c8,k)
    }
  }
  const [,[x,z],[u,v]]=row(203150441),k=Math.atan2(v-z,u-x)
  for(const s of [-1,1]){
    const d=s*11.304,m=x-Math.sin(k)*d,l=z+Math.cos(k)*d
    signal(b,m,l,k,-s);add(m,l,6.539,.254,.254)
    for(let j=0;j<3;j++){
      const sort=(s>0?-2.29:2.29)-j*2.95
      const a=m+sort*Math.cos(k),c=l+sort*Math.sin(k)
      if(a< -131.36||c< -54.42)continue
      planter(b,a,c,k,j);add(a,c,2.546,1,1,k)
    }
  }
}

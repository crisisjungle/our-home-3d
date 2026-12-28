import * as T from 'three'
import {workshop,tau} from '../inside/stone.js'
import spray from '../prague/data/leaf.webp'

// OSM 306872165/166/167. The municipal account describes four groves
// within three beds. The number of plants is from the project sponsor.
// Their individual positions below are a fit to the moving camera, not
// surveyed planting coordinates.
const beds=[
  [[-150.05,-14.52],[-135.31,-14.56],[-135.21,16.26],[-149.95,16.3]],
  [[-135.27,-19.79],[-150.02,-19.87],[-150.12,-34.28],[-148.88,-36.39],[-145.54,-38.92],[-139.73,-38.98],[-136.5,-37.32],[-135.65,-34.6]],
  [[-135.65,22.26],[-150.12,22.37],[-150.01,37.21],[-148.74,39.71],[-146,41.16],[-139.5,41.11],[-136.79,39.41],[-135.63,36.93]]
]
const lamps=[[-143.35,33.42],[-142.79,-33.26]]
const nearLamp=(x,z)=>lamps.some(([a,b])=>(x-a)**2+(z-b)**2<2.62)
const inside=(x,z)=>beds.some(points=>{
  let odd=false
  for(let i=0;i<points.length;i++){
    const [a,b]=points[i],[c,d]=points[(i+1)%points.length]
    if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))odd=!odd
  }
  return odd
})
export async function gardens(parent){
  const map=await new T.TextureLoader().loadAsync(spray)
  map.anisotropy=6
  const leaf=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.53,side:T.DoubleSide})
  const stone=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const model=workshop({leaf,stone},'广场西缘 · 四丛香樟')
  const plants=[]
  let seed=20240419
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const between=(a,b)=>a+(b-a)*random()
  for(const bed of beds){
    const x=bed.reduce((a,p)=>a+p[0],0)/bed.length,z=bed.reduce((a,p)=>a+p[1],0)/bed.length
    for(let i=0;i<bed.length;i++){
      const [u,v]=bed[i],[a,b]=bed[(i+1)%bed.length]
      model.quad('stone',[u,.09,v],[a,.09,b],[x,.09,z],[x,.09,z],0x3e3e25)
      model.box('stone',(u+a)/2,0,(v+b)/2,Math.hypot(a-u,b-v)+.04,.175,.22,0x867867,Math.atan2(b-v,a-u))
    }
  }
  function bunch(x,y,z,w,h,angle,color,gain,tilt){
    const dx=Math.cos(angle),dz=Math.sin(angle)
    model.grid('leaf',1,1,(u,v)=>{
      const a=(u-.5)*w,b=(v-.5)*h,run=b*tilt
      return [x+a*dx-run*dz,y+b*Math.sqrt(1-tilt*tilt),z+a*dz+run*dx,u,v,(.74+.26*v)*gain]
    },color)
  }
  function crown(x,y,z,r,h,color,count,size){
    for(let i=0;i<count;i++){
      const a=i*2.399963,b=between(-.94,1.0),u=Math.sqrt(1-b*b)*r*between(.51,1.07)
      const m=x+u*Math.cos(a),n=z+u*Math.sin(a)
      const gain=(.76+b*.32)*between(.84,1.29)
      const k=size*between(.77,1.32)
      bunch(m,y+h*b,n,k,k,a+1.57,color,gain,between(-.85,.85))
      bunch(m,y+h*b,n,k,k,a,color,gain,between(.65,1))
    }
  }
  const foliage=[0x557138,0x4a6636,0x5c743a,0x657c42,0x436434]
  for(const [band,center] of [-27.95,-6.94,8.26,30.02].entries()){
    const positions=[]
    for(let i=0;i<11;i++){
      let x,z,found=false
      for(let j=0;j<600&&!found;j++){
        x=between(-147.15,-138.25);z=center+between(-4.91,4.91)
        found=inside(x,z)&&!nearLamp(x,z)&&positions.every(([u,v])=>Math.hypot(x-u,z-v)>2.18)
      }
      if(!found)throw Error('广场花坛种植范围不合法')
      positions.push([x,z])
      const radius=between(1.65,2.58),sy=between(1.43,2.17)
      const y=between(3.02,4.67)
      const color=foliage[Math.floor(random()*foliage.length)]
      plants.push({x,z,radius,top:y+sy+.57})
      for(let k=0;k<4;k++){
        const dir=k*1.59+random(),dx=Math.cos(dir),dz=Math.sin(dir)
        model.rib('stone',[[x,.08,z],[x+.22*dx,1.1,z+.22*dz],[x+.7*dx,y*.73,z+.7*dz],[x+dx,y,z+dz]],[.109,.083,.062,.028],0x554937,6)
      }
      crown(x,y,z,radius,sy,color,72,1.35)
    }
    for(let j=0;j<(band===1||band===2?5:4);j++){
      const x=-142.55+(j%2===0?-5.57:5.5)
      const z=center+between(-.54,.54)+(j-2)*2.48
      crown(x,.97,z,1.13,.91,0x64863c,33,.84)
    }
  }
  for(let i=0;i<2260;i++){
    const x=between(-149.7,-135.51),z=between(-38.89,40.91)
    if(!inside(x,z)||nearLamp(x,z))continue
    const color=random()>.62?0x778740:0x44592d
    bunch(x,.29,z,1.25,.95,random()*tau,color,between(.8,1.23),between(.5,.97))
  }
  model.finish(parent)
  return {plants,height(x,z){
    if(x<-151.2||x>-134.25||z<-40||z>42||!inside(x,z))return -Infinity
    let high=.88
    for(const f of plants){
      const d=(x-f.x)**2+(z-f.z)**2
      if(d<f.radius**2*1.7)high=Math.max(high,f.top-.21*d)
    }
    return high
  }}
}

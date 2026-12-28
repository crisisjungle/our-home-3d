// Kostel sv. Mikuláše on the Old Town Square. The other St Nicholas is
// across the river. Keep the IPR tower meshes, roof, footprint and ID.
// Facade levels and offsets are in metres, with +z towards the garden.
import * as T from 'three'
import {workshop} from '../inside/stone.js'
import view from './nikolas.webp'
import stair from './steps.webp'
import shape from './statues.bin'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'

const cs=.98335,sn=-.18172
const local=(x,z)=>[(x-601)*cs+(z+142.82)*sn,(z+142.82)*cs-(x-601)*sn]
const place=(x,y,z)=>[601+cs*x-sn*z,y,-142.82+sn*x+cs*z]
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const arch=(u,v,w,h,s=.041)=>1-smooth(Math.max(Math.abs(u)-w,v-h,
  Math.hypot(u,Math.max(0,v-h+w))-w,-v),-s,s)
// Street at the first riser, measured against the IPR walk mesh.
const tread=i=>[4.581-i*.263,3.578-i*.319,6.197+(i+1)*.192]
const back=-.37
export function oldEntrance(x,z){
  if(x<596||x>607||z< -145||z> -138)return null
  const [u,v]=local(x,z)
  if(v<back-.13)return null
  for(let i=9;i>=0;i--){
    const [w,d,y]=tread(i)
    if((u/w)**2+((v-back)/d)**2<=1.002)return y
  }
  return null
}
// Remove the 9 south-facing triangles and the short returns that masked
// the windows. Only the render index is replaced, when the spatial index
// is built. Height and the municipality's source lookup remain unchanged.
export function removeFlatWall(meshes){
  for(const key of ['wall1','wall5']){
    const mesh=meshes[key]
    if(!mesh)continue
    const g=mesh.geometry,p=g.attributes.position.array,id=g.index.array
    const replace=mesh.superseded??=new Uint8Array(id.length/3)
    for(let j=0;j<id.length;j+=3){
      const a=id[j]*3
      if(Math.abs(p[a]-601)>20.4||Math.abs(p[a+2]+142.82)>7.9)continue
      let on=true,front=false
      for(let i=j;i<j+3;i++){
        const k=id[i]*3,y=p[k+1],[x,z]=local(p[k],p[k+2])
        if((Math.abs(y-5.57)>.04&&Math.abs(y-23)>.04)||x< -18.95||x>18.25||z>.09||
           (key==='wall1'?z<-.14:Math.abs(Math.abs(x)-7.5)>1||z< -3.82)){
          on=false;break
        }
        if(z>-.6)front=true
      }
      if(!on||!front)continue
      replace[j/3]=1
    }
    if(key==='wall1'){
      // The survey solid extends the eaves all the way down. Follow the
      // measured tower recess on the visible return. Keep the unmoved
      // survey triangles in the spatial index and the original roof.
      const rendered=p.slice()
      for(let j=0;j<p.length;j+=3){
        if(Math.abs(p[j]-618.9)>.03||Math.abs(p[j+2]+146.2)>.03)continue
        const [q]=local(p[j],p[j+2])
        rendered.set(place(q,p[j+1],-1.18),j)
      }
      g.setAttribute('position',new T.BufferAttribute(rendered,3))
    }
  }
}
function wallDepth(x,y,relief){
  const a=Math.abs(x)
  // Three separate forward masses divided by the two curved returns.
  const bay=smooth(a,5.68,5.91)*(1-smooth(a,8.82,9.12))
  const belfry=smooth(a,9.02,9.12)
  const base=1-smooth(y,8.07,8.18)
  const belt=(c,w,amt)=>amt*(1-smooth(Math.abs(y-c),w,w+.081))
  // IPR 2023, northProfile.py. East base -0.723 m, wall -0.970 to
  // -1.139 m, cornice -0.058 m. The west tower stands further out.
  const east=smooth(x,7.91,9.87)
  let z=-.79-.44*bay+.064*belfry+.16*base
  z+=east*(-.293-.121*smooth(y,11.9,13.17)+.154*base+.23*smooth(y,22,23.34))
  z+=belt(8.148,.064,.263)+belt(8.322,.042,.114)+belt(12.158,.093,.234)
  z+=belt(12.366,.056,.137)+belt(12.816,.044,.087)
  const centre=1-smooth(a,5.51,5.71)
  const shafts=smooth(y,12.41,12.62)*(1-smooth(y,22.59,23.32))
  const cap=smooth(y,22.57,22.79)*(1-smooth(y,23.62,23.79))
  // Two pairs of round shafts under the central scrolls, full height.
  const shaft=Math.min(Math.abs(a-2.768),Math.abs(a-4.97))
  const r=.557-.046*smooth(y,12.36,23.1)
  const round=Math.max(0,1-(shaft/r)**2)
  z+=shafts*(Math.sqrt(round)*.535+.071*(1-smooth(shaft,r-.066,r)))
  z+=Math.max(cap*.553,belt(12.572,.151,.48))*(1-smooth(shaft,.631,.727))
  z+=smooth(a,2.15,2.34)*centre*.11
  const backPier=Math.min(Math.abs(a-10.97),Math.abs(a-16.31))
  z+=(1-smooth(backPier,.601,.719))*(shafts*.144+cap*.297)
  const upper=smooth(y,23.3,24.41)
  z+=(.16+Math.max(0.,1-Math.abs(y-25.87)*1.69)*.414)*upper*(1-bay)
  z+=belt(23.77,.075,.282)+belt(25.37,.064,.18)+belt(25.71,.081,.229)
  // Round / oval window reveals and carved stone surrounds.
  const lower=Math.min(Math.abs(a-7.37),Math.abs(a-13.35))
  z-=.213*arch(lower,y-9.835,.671,2.967)
  z+=.09*Math.max(0,arch(lower,y-9.654,.86,3.302)-arch(lower,y-9.835,.671,2.967))
  const oval=Math.hypot((a-7.37)/.66,(y-17.27)/1.018)
  const eye=Math.hypot((a-13.35)/.68,(y-22.98)/1.171)
  const edge=Math.min(oval,eye)
  z+=.12*(1-smooth(edge,1.22,1.37))-.342*(1-smooth(edge,.91,1.09))
  z-=.171*arch(a-13.35,y-16.07,.625,3.065)
  z-=.235*arch(x,y-16.22,1.113,4.91)
  z+=.117*(arch(x,y-15.95,1.345,5.61)-arch(x,y-16.134,1.129,5.144))
  z-=.179*arch(a-3.816,y-18.65,.46,1.59)+.193*arch(x,y-21.95,.487,1.577)
  // Paired stone figures, putti and the door itself. Only the contours
  // and front are attested. Changes in depth are approximations.
  const cherub=Math.hypot((a-1.061)/.543,(y-14.252)/.586)
  z+=.81*relief+.39*Math.sqrt(Math.max(0,1-cherub**2))
  z+=.416*arch(x,y-8.15,1.997,6.191,.083)
  z-=.284*arch(x,y-8.15,1.654,5.787,.075)
  z-=.445*arch(x,y-8.092,1.181,4.18,.087)
  z+=.088*Math.exp(-((Math.max(0,y-12.139)**2+x*x-3.41)**2)*1.95)*smooth(y,11.985,12.081)
  // Meet existing tower fabric with a small reveal along the two ends.
  z+=.17*east*smooth(y,24.51,25.54)
  z=T.MathUtils.lerp(z,x>0?-.07:.097,smooth(a,x>0?17.956:18.61,x>0?18.21:18.915)*(x>0?smooth(y,22.72,25.31):1))
  return z
}
function steps(k){
  for(let i=0;i<10;i++){
    const [w,d,y]=tread(i)
    const top=(u,t,dy=0,lip=0)=>{
      const a=Math.PI*u
      return place((w+lip)*Math.cos(a)*t,y+dy,back+(d+lip)*Math.sin(a)*t)
    }
    const parts=[[-.23,0],[-.055,0],[-.039,.038],[-.012,.038],[0,.024]]
    for(let j=0;j<4;j++){
      const [a,b]=parts[j],[h,e]=parts[j+1]
      k.grid('limestone',62,1,(u,v)=>[...top(u,1,a+v*(h-a),b+v*(e-b)),
        u*4.81,(7*i+(j===0?6.29-3.18*v:3.11-.74*(j-1+v)))/70])
    }
    for(let j=0;j<13;j++){
      const A=(j+.004)/13,B=(j+.996)/13
      k.grid('limestone',5,1,(u,v)=>[...top(A+u*(B-A),v,0,.024),
        u*.52+.37*j,(i*7+.62+1.32*v)/70],[0xe8e7e4,0xffffff,0xf3f1ec][j%3])
    }
  }
}
export async function oldNicholas(prague){
  const group=new T.Group()
  group.name='老城圣尼古拉教堂 · 南侧门廊'
  const [map,stoneMap]=await Promise.all([view,stair].map(src=>new T.TextureLoader().loadAsync(src)))
  stoneMap.wrapS=T.RepeatWrapping;stoneMap.colorSpace=T.SRGBColorSpace
  stoneMap.flipY=false;stoneMap.anisotropy=8
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=12
  const surface=new T.MeshLambertMaterial({map,side:T.DoubleSide,emissiveMap:map,emissive:0xffffff})
  const stone=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map:stoneMap})
  const volume=unzlibSync(shape)
  const k=workshop({surface,limestone:stone},group.name)
  k.grid('surface',506,286,(u,v)=>{
    const x=-18.93+37.15*u,y=5.49+20.57*v
    const n=Math.round(506*u)+507*Math.round(286*v)
    return [...place(x,y,wallDepth(x,y,volume[n]/255)),u,v]
  })
  k.grid('surface',2,286,(u,v)=>{
    const y=5.49+20.57*v
    return [...place(18.212,y,T.MathUtils.lerp(wallDepth(18.22,y,0),-1.31,u)),.999-u*.008,v]
  })
  steps(k)
  k.finish(group)
  for(const m of group.children){m.receiveShadow=true;m.castShadow=m.material===stone}
  prague.group.add(group)
  return n=>{
    surface.emissive.setRGB(.048+n*.287,.047+n*.14,.04+n*.054)
    stone.emissive.setRGB(n*.036,n*.021,n*.012)
  }
}

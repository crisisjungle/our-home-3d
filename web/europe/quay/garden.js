import * as T from 'three'
import {workshop} from '../inside/stone.js'
import {local as kingLocal,d as king} from '../cross/shape.js'
import {uv,faces} from './form.js'

// Outer lip measured on IPR oblique data, 4 cm sampling, x0=145 z0=-8.
// Pixel corners [222,569] [397,610] [431,652] [414,744] [366,775]
// [184,735] [151,698] [166,605]. The summer hedge has a slit to the east.
const cx=156.655,cz=18.94,angle=.19184
const cs=Math.cos(angle),sn=Math.sin(angle)
const at=(u,v,y)=>[cx+cs*u-sn*v,y,cz+sn*u+cs*v]
const local=(x,z)=>[cs*(x-cx)+sn*(z-cz),cs*(z-cz)-sn*(x-cx)]
const mix=(a,b,q)=>a.map((t,i)=>t+(b[i]-t)*q)
const X=5.36,Z=3.38,cut=1.6
const inside=(x,z,p=0)=>Math.abs(x)<X+p&&Math.abs(z)<Z+p&&
  Math.abs(x)+Math.abs(z)<X+Z-cut+Math.SQRT2*p
function ring(t=0){
  const u=X-t,v=Z-t,h=cut-t*(2-Math.SQRT2)
  return [[h-u,-v],[u-h,-v],[u,h-v],[u,v-h],[u-h,v],[h-u,v],[-u,v-h],[-u,h-v]]
}
function grade(x,z){
  return 8.913+.01354*x+.0082*z
}
export function gardenLimit(x,z){
  if(x<143||x>164||z<8||z>31)return false
  const [u,v]=local(x,z)
  return inside(u,v,.121)||Math.abs(u+8.87)<.21&&v> -6.84&&v<9.04
}
export function gardenHeight(x,z){
  if(x<143||x>164||z<8||z>31)return -Infinity
  const [u,v]=local(x,z)
  if(Math.abs(u+8.87)<.149&&v> -6.84&&v<9.04)return 10.223
  if(!inside(u,v,.044))return -Infinity
  return grade(u,v)+(inside(u,v,-.387)?1.04:.345)
}
function beds(k){
  const a=ring(),b=ring(.057),c=ring(.401),d=ring(.46)
  function point(s,i,j,t,h){
    const [x,z]=mix(s[i],s[j],t)
    return at(x,z,grade(x,z)+h)
  }
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    const n=i%2?2:i%4?3:6
    for(let l=0;l<n;l++){
      const path=[[a,-.279],[a,.318],[b,.356],[c,.356],[d,.301],[d,.158]]
      for(let e=1;e<path.length;e++){
        const sample=(u,v)=>{
          const [shape,h]=path[e-1+v]
          const p=point(shape,i,j,(l+.004+.992*u)/n,h)
          return [...p,...uv('stone',u,v,e===1?.664:e===2?.978:e===3?.863:.57)]
        }
        k.grid('stones',1,1,sample)
      }
    }
    k.grid('stones',1,1,(u,v)=>[...point(b,i,j,u,v?.322:-.161),...uv('stone',u,v,.252)])
    // Porous soil inside the box hedge, without photographic cast shadows.
    k.grid('foliage',1,1,(u,v)=>{
      const [x,z]=mix(c[i],c[j],u).map(w=>w*v)
      return [...at(x,z,grade(x,z)+.172),...uv('stone',u,v,.735)]
    },0x473629)
  }
}
function hedge(k,random){
  const segments=[[.467,.116],[.477,.9],[.517,.973],[.592,1.023],
    [.974,1.027],[1.071,1.005],[1.154,.93],[1.186,.154]]
  const profile=segments.map(([t])=>ring(t))
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    const sections=i%2?3:i%4?4:8
    for(let l=0;l<sections;l++){
      const start=l/sections,span=1/sections
      const j1=profile.length-1
      const noise=Array.from({length:11*profile.length},()=>random())
      for(let a=0;a<j1;a++){
        const top=a===3||a===4
        k.grid('foliage',10,1,(u,v)=>{
          const e=a+v
          const n=noise[11*e+Math.round(u*10)]
          const m=u===0||u===1?.5:n
          const t=start+u*span+(i===2?(l<2?-.019:.019):0)
          const [x,z]=mix(profile[e][i],profile[e][j],t)
          const y=grade(x,z)+segments[e][1]+(m-.5)*.052
          const wiggle=(m-.5)*.046
          return [...at(x+wiggle,z-wiggle,y),...uv('box',u,a===0?v:a===6?1-v:(e-1)/5,(top?1.32:.89)*(.753+.424*n)*(e===0||e===7?.352:1))]
        })
      }
      if(i===2&&(l===1||l===2)){
        k.grid('foliage',1,1,(u,v)=>{
          const [x,z]=mix(profile[u?6:1][i],profile[u?6:1][j],l===1?.481:.519)
          return [...at(x,z,grade(x,z)+.161+.773*v),...uv('box',u,v,.64)]
        })
      }
    }
  }
}
function leaves(parent,mats,random){
  const blades=workshop(mats,'Buxus · listy')
  const placements=[],tones=[]
  const sprig=new T.Object3D()
  const base=new T.Color()
  // Two folded, opposite pairs around each tip of a box sprig.
  for(let j=0;j<4;j++){
    const a=Math.PI*(j%2+.5*Math.floor(j/2)),h=.014*Math.floor(j/2)
    blades.grid('green',2,3,(s,t)=>{
      const u=.038*t
      const v=.027*(s-.5)*Math.sin(t*Math.PI)**.56
      const w=h+.018*t+.34*Math.abs(v)
      return [u*Math.cos(a)-v*Math.sin(a),w,u*Math.sin(a)+v*Math.cos(a),s,t,.7+.31*t]
    },[0x84933b,0x8a9b44,0x627c2e,0x557423,0x7d9d34,0x99ad4e][j])
  }
  for(let i=0;i<8;i++){
    const next=(i+1)%8
    const theta=i*Math.PI*.25
    const count=i%2?334:i%4?706:1404
    for(let j=0;j<count;j++){
      const along=random(),top=random()<.47
      if(i===2&&Math.abs(along-.5)<.023)continue
      const r=ring(top?.53+random()*.584:.459+random()*.058)
      const [x,z]=mix(r[i],r[next],along)
      const h=top?1.006+.047*random():.354+.623*random()
      const [a,b,c]=at(x,z,grade(x,z)+h)
      sprig.position.set(a,b,c)
      sprig.rotation.set((top?0:-1.05)+.756*(random()-.43),-angle-theta,.72*(random()-.5),'YXZ')
      sprig.rotateY(random()*Math.PI*2)
      sprig.scale.setScalar(.65+.759*random())
      sprig.updateMatrix()
      placements.push(sprig.matrix.clone())
      tones.push(base.setScalar((.521+random()*.664)*(top?1.14:.26+.43*h)).clone())
    }
  }
  blades.finish(parent,placements)
  const plant=parent.children.at(-1)
  tones.forEach((c,i)=>plant.setColorAt(i,c))
  plant.instanceColor.needsUpdate=true
  plant.receiveShadow=true
}
function blooms(parent,mats,random){
  const stem=workshop(mats,'Tulipa · listy'),flower=workshop(mats,'Tulipa · korunní lístky')
  const tau=Math.PI*2
  const height=.823
  // Broad upright leaves are folded at the midrib and turn out with height.
  stem.rib('green',[[0,0,0],[-.02,.342,.02],[.022,height,0]],.006,0x659142,4)
  for(let i=0;i<4;i++){
    const a=i*2.41,h=.387+i*.05
    stem.grid('green',2,5,(u,v)=>{
      const side=(u-.5)*.076*Math.sin(Math.PI*v)**.753
      const d=(.08+i*.033)*v**1.42+Math.abs(side)*.48
      return [Math.cos(a)*d-Math.sin(a)*side,.03+h*v,Math.sin(a)*d+Math.cos(a)*side,0,0,.711+.425*v]
    },[0x547331,0x819941,0x638436,0x719738][i])
  }
  for(let i=0;i<6;i++){
    const phase=tau*i/6,r=i%2?.037:.045
    flower.grid('flowers',4,4,(u,v)=>{
      const a=phase+(u-.5)*1.971
      const d=r*(.251+.671*Math.sin(v*2.57)+.213*v)
      return [.022+Math.cos(a)*d,height-.028+.105*v-.017*v*(2*u-1)**2,
        d*Math.sin(a),0,0,.599+.695*v]
    })
  }
  const instances=[],colors=[]
  const tulips=[0xf4d83e,0xeff3ed,0xe84055,0xbe2636,0xf48bb4,0xd82426,0xda4384,0xfff6e2,0xb62d70,0xd3392b,0xf5b42b]
  const mock=new T.Object3D()
  for(let row=-8;row<=8;row++)for(let i=-19;i<=19;i++){
    const x=(i+(row%2)*.47+(random()-.5)*.824)*.206
    const z=(row+(random()-.5)*.972)*.217
    if(!inside(x,z,-1.372)||random()<.163)continue
    const [a,b,c]=at(x,z,grade(x,z)+.156)
    mock.position.set(a,b,c)
    mock.rotation.set((random()-.5)*.28,tau*random(),(random()-.5)*.315)
    mock.scale.set(.77+.411*random(),.666+random()*.498,.76+.484*random())
    mock.updateMatrix()
    instances.push(mock.matrix.clone())
    colors.push(new T.Color(tulips[Math.floor(random()*tulips.length)]))
  }
  stem.finish(parent,instances)
  flower.finish(parent,instances)
  const mesh=parent.children.at(-1)
  colors.forEach((c,i)=>mesh.setColorAt(i,c))
  mesh.instanceColor.needsUpdate=true
  for(const m of parent.children){
    m.receiveShadow=true
    m.castShadow=false
  }
}
export function garden(k,mats,parent,prague){
  let seed=191
  function fixed(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  terrace(k,prague)
  beds(k)
  hedge(k,fixed)
  const bed=new T.Group()
  blooms(bed,mats,fixed)
  leaves(bed,mats,fixed)
  parent.add(bed)
  return camera=>{
    const d=Math.hypot(camera.position.x-cx,camera.position.z-cz,camera.position.y-9)
    bed.visible=d<89
    bed.children.at(-1).visible=d<36
  }
}

const clamp=t=>Math.max(0,Math.min(1,t))
const rim=(q,d)=>8.616+.07*clamp(1-q/15)-.038*clamp((q-18)/5)
const end=23.772
const west=-9.192,east=24.91
const south=12.55
function terrace(k,prague){
  // Rectified patch from CZE Prague 002. Long joints point across the
  // walkway, adjacent courses have a half-slab offset. The inner ring
  // under the statue has its own radial courses and its own height.
  const dx=.346*8,dz=.806*4
  for(let i=-4;i<10;i++)for(let j=-3;j<4;j++){
    const x0=Math.max(west,i*dx),x1=Math.min(east,(i+1)*dx)
    const z0=Math.max(-9.46,j*dz),z1=Math.min(south,(j+1)*dz)
    if(x1<=x0||z1<=z0)continue
    k.grid('terrace',14,16,(s,t)=>{
      const x=x0+s*(x1-x0),z=z0+t*(z1-z0)
      const [u,,v]=at(x,z,0)
      const [q,d]=faces[2].back(u,v)
      const y=prague.walk(u,v)
      const g=q>-.34&&q<end&&d<7.181?Math.max(y,rim(q,d)):y
      const dist=Math.max(Math.abs(x)-X,Math.abs(z)-Z,
        (Math.abs(x)+Math.abs(z)-(X+Z-cut))/Math.SQRT2)
      const gain=(.931+.032*Math.cos(x*2.3+z*.56))*(.542+.458*clamp(Math.max(0,dist)*1.763))
      return [u,g+.048,v,...uv('pale',z/dz-j,x/dx-i,gain)]
    })
  }
}
export function finishTerrace(mesh){
  const g=mesh.geometry,vertices=g.getAttribute('position'),colors=g.getAttribute('color')
  const buffer=new Float32Array(vertices.count*4)
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),z=vertices.getZ(i)
    const [u,v]=local(x,z),[q,d]=faces[2].back(x,z)
    const [px,pz]=kingLocal(x,z)
    const gap=Math.max(Math.max(Math.abs(px),Math.abs(pz))-king.curb,
      (Math.abs(px)+Math.abs(pz)-king.curb-king.straight)/Math.SQRT2)
    const north=q<-.28?v+6.86:d-4.731+.0254*q
    const left=west+.125,right=east-.276
    const fade=Math.min((u-left)*8,(right-u)*.82,north*7,
      (south-v)*.66,(gap-.29)*1.478,(end-q)*3.7+Math.max(0,d-6.89))
    const a=clamp(fade)
    buffer.set([colors.getX(i),colors.getY(i),colors.getZ(i),a*a*(3-2*a)],4*i)
  }
  g.setAttribute('color',new T.BufferAttribute(buffer,4))
}
export function gardenGround(x,z){
  if(x<155||x>185||z<8||z>20)return null
  const [q,d]=faces[2].back(x,z)
  if(q>-.132&&q<end&&d>4.713-.0254*q&&d<6.953)return rim(q,d)+.036
  return null
}

export {at as promenade}

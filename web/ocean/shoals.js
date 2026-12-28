import * as T from 'three'
import {seeded} from './chart.js'
import {seafloor,moorings,channel} from './shelf.js'
import {reefSpecimen} from './reef.js'
import {finish} from './reef-geometry.js'

const {sin,cos,imul,floor,abs,min,max,sqrt,hypot}=Math
const {smoothstep:smooth}=T.MathUtils
const field=moorings.filter(m=>m.ground)
const cell=4
const hash=(i,j)=>imul(i,73856093)^imul(j,19349663)^0x15cc046d

// Each cell owns a patch of irregular limestone or volcanic rock. A single
// colony inherits the local bed normal, colour variation and ledge height.
// Re-visiting a cell will generate the same sockets, stones and neighbours.
function garden(i,j){
  const seed=hash(i,j)
  const random=seeded(seed)
  const x=(i+.19+.62*random())*cell,z=(j+.19+.62*random())*cell
  const y=seafloor(x,z)
  if(y>-.9)return null
  let near=Infinity
  for(const m of field){
    if(abs(x-m.x)>20||abs(z-m.z)>20)continue
    near=min(near,hypot(x-m.x,z-m.z))
  }
  if(near<6.3)return null
  const shallow=1-smooth(-y,33,105)
  const shelf=1-smooth(-y,75,185)
  const basin=smooth(-y,3540,4140)*(1-smooth(-y,5300,6190))
  const band=.5+.22*sin(.142*z+.113*x+sin(.61*x))+.27*cos(.29*x-.044*z+cos(.074*z))
  if(random()>.58+.25*shelf+.24*band-.37*basin)return null
  const flank=smooth(near,6.3,12)
  const density=.24+.76*flank
  const scale=(.35+1.72*band)*density
  // A scoured sand channel opens between the two banks off the house.
  // Low growth here keeps the first turn clear for the hull and camera.
  const gap=z<0&&z>-25?abs(x-channel(-z)):Infinity
  const scour=(1-smooth(gap,2.1,5.2))*smooth(-z,5,8)*(1-smooth(-z,18,24))
  const size=scale*min(1,-.43*y)*(.83+.5*random())*(1-.67*basin)*(1-.65*scour)
  const big=!shelf&&random()<.15
  const count=1+floor((.23+band)*random()*(shallow?7:4))
  const garden=[]
  const base=shallow?'stone':'basalt'
  const rock=(name,a,b,c,w,h,d,tone,roll=0)=>{
    const angle=6.283*random()
    const variant=random()<.5?0:1
    garden.push({name,variant,a,b,c,w,h,d,angle,roll,tone})
  }
  for(let k=0;k<count;k++){
    const angle=random()*6.283
    const dist=k?size*(.51+random()*1.45):0
    const a=x+dist*cos(angle),c=z+dist*sin(angle)
    const b=k?seafloor(a,c):y
    if(b>-.72)continue
    const w=min(3.42,size*(k?.18+.56*random():big?1.65:1))
    const h=min(-b*.64,4.35,w*(.35+.86*random())*(big?1.68:1))
    rock(base,a,b-.075*h,c,w,h,w*(.71+.33*random()),.81+.34*random())
    if(!shelf||-b<1.12||random()>shelf*(.29+.81*band))continue
    const type=random(),kind=-b>51?'leaf':type<.34?'branch':type<.66?'table':type<.92?'mound':'leaf'
    const width=w*(.42+.58*random())
    const n=kind==='branch'||kind==='leaf'?2+floor(4*random()):1+floor(random()*1.32)
    for(let u=0;u<n;u++){
      const radial=u?w*random()*.57:0,theta=u*2.39
      const m=width*(u?.35+.32*random():1)
      const tall=m*(kind==='branch'?.94:kind==='mound'?.76:.78+random()*.5)
      rock(kind,a+cos(theta)*radial,b+h*(.764-.3*radial/w),c+sin(theta)*radial,
        m,tall,m*(.61+.45*random()),.76+.53*random(),.33*random()-.165)
    }
  }
  return {x,y,z,garden,size}
}

// A bounded spatial cache; essential near a steep wall where a rapid dive
// can cross hundreds of metres of bathymetry in the time of a single frame.
export function shoals(scene,sea){
  const clock={value:0},groups={},pose=new T.Object3D(),tint=new T.Color()
  const root=new T.Group(),ring=[]
  root.name='沿岸礁带、坡脚与锰结核'
  scene.add(root)
  const random=seeded(81814)
  const key=(i,j)=>(i&31)+((j&31)<<5)
  function get(i,j){
    const k=key(i,j)
    let cached=ring[k]
    if(!cached||cached.i!==i||cached.j!==j){
      cached=ring[k]={i,j,site:garden(i,j)}
    }
    return cached.site
  }
  const rockForms=['stone','basalt','mound','branch','table','leaf']
  for(const name of rockForms){
    const copies=[]
    for(let i=0;i<2;i++){
      const geometry=reefSpecimen(name,random)
      const material=finish(name==='stone'||name==='basalt'?'stone':'living',clock)
      const mesh=new T.InstancedMesh(geometry,material,640)
      mesh.name=name
      mesh.frustumCulled=false
      mesh.count=0
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.setColorAt(0,tint)
      root.add(mesh)
      copies.push(mesh)
    }
    groups[name]=copies
  }
  sea.coat(root)
  const meshes=root.children
  const eye=new T.Vector3(1e6,0,0)
  function update(t,camera,speed){
    clock.value=t
    if(eye.distanceToSquared(camera.position)<1.9)return
    eye.copy(camera.position)
    const i=floor(eye.x/cell),j=floor(eye.z/cell)
    for(const mesh of meshes)mesh.count=0
    const quick=speed>64
    const span=quick?7:10
    for(let z=j-span;z<=j+span;z++)for(let x=i-span;x<=i+span;x++){
      const m=get(x,z)
      if(!m)continue
      const dist=(eye.x-m.x)**2+(eye.y-m.y)**2+(eye.z-m.z)**2
      if(dist>38*38)continue
      for(const p of m.garden){
        const mesh=groups[p.name][p.variant]
        if(mesh.count>=mesh.instanceMatrix.count)continue
        if(dist>21*21&&p.w<.65||dist>29*29&&p.w<1.4)continue
        const fade=1-smooth(dist,22*22,38*38)
        pose.position.set(p.a,p.b-p.h*(1-fade)*.54,p.c)
        pose.rotation.set(0,p.angle,p.roll)
        pose.scale.set(p.w,p.h*fade,p.d)
        pose.updateMatrix()
        mesh.setMatrixAt(mesh.count,pose.matrix)
        mesh.setColorAt(mesh.count++,tint.setScalar(p.tone))
      }
    }
    for(const mesh of meshes){
      mesh.visible=mesh.count>0
      mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
    }
  }
  // Use an ellipsoid envelope for free swimming, leaving passages between
  // adjacent stones. The much closer reference rocks have a triangle query.
  function top(x,z,y){
    const i=floor(x/cell),j=floor(z/cell)
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      const group=get(a,b)
      if(!group)continue
      for(const p of group.garden){
        if(p.b+p.h<=y)continue
        const r=((x-p.a)**2+(z-p.c)**2)/(p.w*p.w)
        if(r<1)y=max(y,p.b+p.h*sqrt(1-r))
      }
    }
    return y
  }
  function shade(x,z){
    // A soft contact patch under every cluster on the sand.
    const m=get(floor(x/cell),floor(z/cell))
    if(!m)return 1
    const q=((m.x-x)**2+(m.z-z)**2)/(m.size*m.size)
    return .43+.57*smooth(q,.09,2.18)
  }
  return {update,top,shade,root}
}


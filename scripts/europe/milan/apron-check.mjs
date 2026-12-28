// Independent walk and material checks for the Milano entrance.
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {steps,apronAt,apronBlocked,piazzaRise} from '../../../web/europe/milan/apron.js'
import {Stone,APRON,STAIR} from '../../../web/europe/milan/stone.js'
import data from '../../../web/europe/milan/apron.json' with {type:'json'}
import {paths} from '../../../web/europe/people/routes.js'

const terrain=(x,z)=>apronAt(x,z)??(piazzaRise(x,z)-1)
for(const [x,z,y] of Object.values(data.spots))assert(Math.abs(terrain(x,z)+1-y)<.003)
for(const [x,z,y] of data.outer)assert(Math.abs(piazzaRise(x,z)-y)<.023)
for(const [x,z] of [[-3.97,-7],[-3.95,7],[-2.5,-18.54],[-1.84,3.49],[-2.55,29],[-.6,0]])assert(apronBlocked(x,z))
for(const [x,z] of [[-4.4,9],[-4.34,-6.54],[-2.8,3.49],[-1.32,0],[-2,-13.75],[-1.5,23.1]])assert(!apronBlocked(x,z))

const vertical=new T.Vector3(0,-1,0)
const cast=new T.Raycaster()
let checks=0
for(const level of [0,1,2]){
  const b=new Stone(level)
  steps(b)
  const geometry=b.geometry()
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}))
  const m=geometry.attributes.milanUv
  const check=(x,z)=>{
    const h=apronAt(x,z)
    assert(!apronBlocked(x,z),'Obstruction at '+[x,z])
    cast.set(new T.Vector3(x,1.86,z),vertical)
    const p=cast.intersectObject(mesh,false)[0]
    if(h==null){assert(!p,'Unexpected surface at '+[x,z,p?.point.y]);return}
    assert(p&&Math.abs(h-p.point.y)<.00025,'Contact at '+[level,x,z,h,p?.point.y])
    assert([APRON,STAIR].includes(m.getZ(p.face.a)))
    const nd=geometry.attributes.normal.getY(p.face.a)
    assert(nd>.99,'Floor points downward '+[x,z,nd])
    checks++
  }
  // Walk across all five flights, including both mitred corners.
  for(let j=0;j<5;j++)for(const f of [.04,.25,.5,.75,.96]){
    const a=data.outer[j],b=data.outer[j+1]
    const dx=b[0]-a[0],dz=b[1]-a[1],span=Math.hypot(dx,dz)
    let last,rises=0
    for(let k=-13;k<79;k++){
      const dist=k*.025+.006
      const x=a[0]+f*dx+dist*dz/span,z=a[1]+f*dz-dist*dx/span
      check(x,z)
      const y=terrain(x,z)
      if(y-last>.085)rises++
      if(last!=null)assert(Math.abs(y-last)<.203)
      last=y
    }
    assert.equal(rises,5,'Risers at '+[j,f])
  }
  for(const side of [-1,1])for(const x of [-6.89,-5.62,-4.31]){
    let last=terrain(x,side*24)
    for(let i=0;i<=330;i++){
      const z=side*(24+.061*i)
      check(x,z)
      const y=terrain(x,z)
      assert(Math.abs(y-last)<.006,'Ramp continuity '+[x,z,y,last])
      last=y
    }
    assert(Math.abs(last+1)<1e-5)
  }
  for(let j=0;j<100;j++)for(const z of [-25,-13.7,0,13.7,24.66])check(-26.988+j*.23,z)
}
const milan={id:'milan',x:331,y:5.61,z:320}
let people=0
for(const {id,room,square,line,width} of paths([milan])){
  if(id!=='milan'||room||square.y>25)continue
  for(let d=0;d<line.total;d+=.05)for(const side of [-.5,0,.5]){
    const p=line.sample(d,side*width)
    assert(!apronBlocked(p.x-milan.x,p.z-milan.z),'Footpath through railing or pier '+[p.x-milan.x,p.z-milan.z])
    people++
  }
}
console.log(checks,'surface contacts, all five flights plus 2 ramps at 3 levels,',people,'crowd samples')

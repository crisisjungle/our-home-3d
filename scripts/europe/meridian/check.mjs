// Check the assembled first bay. The actual nave floor and sight-line
// code are exercised together to catch residual plates under the brass.
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import * as T from 'three'
import {workshop} from '../../../web/europe/inside/stone.js'
import {brassLine,meridian as m,installMeridian} from '../../../web/europe/inside/aisles/meridian.js'
import {axis,sunlight} from '../../../web/europe/inside/meridian/profile.js'
import atlas from '../../../web/europe/inside/meridian/blocks.json' with {type:'json'}
import {fileURLToPath} from 'node:url'

const near=(x,y,e=.000006)=>assert.ok(Math.abs(x-y)<=e,[x,y,e])
const entry=fileURLToPath(new URL('../../../web/europe/inside/inlay.js',import.meta.url))
const out=await build({entryPoints:[entry],bundle:true,write:false,format:'esm',target:'es2022'})
const {intarsia}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'))
const group=new T.Group(),mat=new T.MeshBasicMaterial({side:T.DoubleSide})
const kit=workshop(new Proxy({},{get:()=>mat}),'Dial')
intarsia(kit)
brassLine(kit)
kit.finish(group)
group.updateMatrixWorld(true)
let checks=0,area=0
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
for(const obj of group.children){
  const {attributes:{position:p,uv,color},index}=obj.geometry
  for(const attr of [p,uv,color])assert.ok(attr.array.every(Number.isFinite),obj.name)
  if(!/\/ (dialStone|naveNorth|floor|runner|alloy|iron)$/.test(obj.name))continue
  if(obj.name.endsWith('dialStone'))assert.ok(uv.array.every(q=>q>=0&&q<=1),'Dial UV')
  for(let i=0;i<index.count;i+=3){
    a.fromBufferAttribute(p,index.getX(i))
    if(a.x>10.61||a.x<2.19)continue
    b.fromBufferAttribute(p,index.getX(i+1))
    c.fromBufferAttribute(p,index.getX(i+2))
    const n=b.sub(a).cross(c.sub(a))
    assert.ok(n.lengthSq()>1e-23,'Collapsed face '+obj.name+' '+i+' '+a.toArray())
    if(a.y<.05&&a.x>=2.19&&a.x<=10.61&&!(obj.name.endsWith('runner')&&Math.abs(n.y)>100))area+=Math.abs(n.y)*.5
    checks++
  }
}
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0)
function trace(d,x){
  const [X,y,Z]=axis(d)
  ray.set(new T.Vector3(X+x,.05,Z),down)
  ray.far=.09
  const hits=ray.intersectObjects(group.children)
  assert.equal(hits.length,1,'Overlapping or missing paving '+d+' '+x+' '+hits.map(o=>o.object.name))
  near(hits[0].point.y,y,hits[0].object.name.endsWith('alloy')?.000202:3e-5)
  return hits[0]
}
let samples=0
for(let i=0;i<1841;i++){
  const d=-1.8+(m.north+1.8)*(i+.237)/1841
  for(const x of [-.49,-.1831,-.15431,-.06231,-.0079,.00261,.01713,.17847,.20385,.75431,1.7456]){
    const h=trace(d,x)
    if(d>.31&&d<m.north&&Math.abs(x)<.006){
      const [[p,q,w,t]]=atlas.brass
      assert.ok(h.uv.x>=p&&h.uv.x<=p+w&&h.uv.y>=q&&h.uv.y<=q+t,'Metal under ' +d)
    }
    samples++
  }
}
const [r,w,h]=m.tablet
for(const [d,first,second] of m.markers)for(const [key,side] of [[first,1],[second,-1]]){
  if(!key)continue
  const q=trace(d+side*.29*h,side*(r+.354*w))
  if(atlas[key]){
    const [[px,py,du,dv]]=atlas[key]
    near((q.uv.x-px)/du,side>0?.354:.646,.00003)
    near((q.uv.y-py)/dv,side>0?.29:.71,.00003)
  }else assert.ok(q.object.name.endsWith('naveNorth'),key)
}
for(const [d,dx,dy] of m.stations){
  const [x,y,z]=axis(d)
  near(x-m.x-d*Math.tan(7*Math.PI/(3600*180)),-dx*.001)
  near(y,.001*dy)
  near(m.z-z,d)
}
for(const d of [0,m.stationF]){
  const [x,y,z]=axis(d)
  ray.set(new T.Vector3(x+.00012,.05,z-.00018),down)
  const [q]=ray.intersectObjects(group.children)
  assert.ok(q.object.name.endsWith('iron'))
  near(q.point.y,y-.0018,.000003)
}
near(m.z-axis(m.stationF)[2],53.858)
near(m.hole[1],23.8188)
near(m.north,55.07)
near(m.diameter,.0252)
near(sunlight(0).offset,-.23223)
near(sunlight(0).d,11.11635)
near(sunlight(129.6).offset,0,.00002)
const speed=sunlight(1).x-sunlight(0).x
near(speed,.00005184*(23.43+11.11635+.0121),.000002)
const mats=Object.fromEntries(['naveNorth','dialStone','floor','runner','web'].map(k=>[k,new T.MeshBasicMaterial()]))
const solar=installMeridian(mats)
assert.equal(solar,installMeridian(mats))
const shader={uniforms:{},fragmentShader:'#include <opaque_fragment>'}
mats.dialStone.onBeforeCompile(shader)
solar(100,0)
solar(229.6,0)
near(shader.uniforms.dialCentre.value[0],axis(sunlight(129.6).d)[0],.00002)
solar(230,1)
near(shader.uniforms.dialSun.value,0)
solar.reset()
near(shader.uniforms.dialSun.value,0)
solar(239,0,new T.PerspectiveCamera())
const eye=new T.PerspectiveCamera()
eye.position.set(7.061,1.43,15.13)
solar(263,0,eye)
near(shader.uniforms.dialCentre.value[0],sunlight(0).x)
console.log('First bay:',checks,'faces,',samples,'single-hit ground rays, checked both bores and eleven tablets')
console.log('Projected area diagnostic',area.toFixed(3),'m². Rate',(1000*speed).toFixed(4),'mm/s. Disc crosses in 129.6 s.')

// Walk for several minutes, compare at repaint(6.73), resume the
// ordinary clock at t=571.25 without moving the camera at all.
solar(571,0,eye)
assert.ok(shader.uniforms.dialCentre.value[0]-sunlight(0).x>.52)
solar.reset()
near(shader.uniforms.dialCentre.value[0],sunlight(0).x)
solar(6.73,0,eye)
near(shader.uniforms.dialCentre.value[0],sunlight(0).x)
solar.reset()
solar(571.25,0,eye)
near(shader.uniforms.dialCentre.value[0],sunlight(0).x)
solar(700.85,0,eye)
near(shader.uniforms.dialCentre.value[0],sunlight(129.6).x)
console.log('Comparison reset: live, fixed exposure, resumed live.')

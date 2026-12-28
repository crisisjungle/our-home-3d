import assert from 'node:assert/strict'
import * as T from 'three'
import {offset,lowerView} from '../../../web/europe/milan/north-frame.js'
import plan from '../../../web/europe/milan/north-bay.json' with {type:'json'}
import measured from './lowerGallery.json' with {type:'json'}
import camera from './terrace-fit.json' with {type:'json'}
import {Stone} from '../../../web/europe/milan/stone.js'
import {flyer,balustrade,upperGallery} from '../../../web/europe/milan/terraces.js'

// Isolate one local bay at each detail level. A ray through a light
// checks a physical aperture on both faces, not an alpha cutout.
const material=new T.MeshBasicMaterial({side:T.DoubleSide})
function bay(level,name,fn){
  const b=new Stone(level)
  fn(b)
  const g=b.geometry(),count=g.attributes.position.count
  assert(count>0)
  for(const a of Object.values(g.attributes)){
    assert.equal(a.count,count)
    assert(a.array.every(Number.isFinite))
  }
  assert(g.index.array.every(i=>i>=0&&i<count))
  if(name==='lower'&&level===1)assert(g.index.count/3<=7250,'Medium lower gallery budget')
  if(name.startsWith('North')&&level===1){
    // The earlier single row had 23 foils. Keep its budget and allow
    // 170 triangles for each additional pierced light on the two runs.
    const extra=4+27
    assert(g.index.count/3<=7250+170*extra,'North twin-rail medium geometry budget')
  }
  console.log(level,name,count,'vertices',g.index.count/3,'triangles')
  const mesh=new T.Mesh(g,material)
  if(name==='front')for(const [key,eye] of measured.map(lowerView)){
    // Check that the near north cameras clear the physical coping even
    // without a camera near-plane override. One is only 14 mm ahead of it.
    const x=eye[0]-(key==='FMc'?64:44.8),y=eye[1]-33.251,z=-(eye[2]+19.339)
    const look=new T.Raycaster(new T.Vector3(-x,y,z),new T.Vector3(0,0,1),0,.5)
    assert.equal(look.intersectObject(mesh,false).length,0,key+' behind parapet')
  }
  return (x,y,solid=false,crest=0)=>{
    // Also test each row alone, so a closed lobe cannot be masked
    // by the thickness of the other side of the same cap.
    const dz=crest?crest*offset:0,range=crest?.371:1.458
    const ray=new T.Raycaster(new T.Vector3(x,y,dz+range),new T.Vector3(0,0,-1),0,range*2)
    const hits=ray.intersectObject(mesh,false)
    assert.equal(hits.length>0,solid,`${name} L${level} (${x},${y})`)
    return hits.length>1?hits[0].point.z-hits.at(-1).point.z:0
  }
}
for(let level=0;level<=2;level++){
  const check=bay(level,'lower',b=>flyer(b,11.95,7.793,false))
  const upper=bay(level,'upper',upperGallery)
  for(const h of [.815,1.815,2.567])for(const d of [-.49,0,.49]){
    check(2.64+d,h)
    upper(1.76+d*.90,h+.053)
  }
  if(!level)continue
  const front=bay(level,'front',b=>balustrade(b,0,0,0,9.6))
  for(let i=0;i<6;i++){
    const u=(i-2.5)*1.274
    front(u,.662,true)
    for(const dir of [-1,1]){
      front(u+dir*.295,.682)
      front(u+dir*.295,1.155,true)
      front(u+dir*.637,.662,true)
    }
  }
  check(2.64,2.918,true)
  check(7.69536,7.15,true)
  check(4.81,4.412)
  check(9.258,7.32)
  const a=Math.atan(.77033),s=Math.sin(a),c=Math.cos(a),t=Math.tan(a/2)
  const pitch=((11.711-3.71119)/c-.047*t)/(21+.461*t)
  const r=.461*pitch,h=r+.047
  for(let i=-4;i<21;i++){
    const d=(i+.5)*pitch
    const x=3.71119+(i<0?d-h*t:(d+h*t)*c-h*s)
    const y=7.05856+(i<0?h:(d+h*t)*s+h*c)
    check(x,y)
    for(const dir of [-1,1]){
      check(x+dir*.5*r,y)
      check(x,y+dir*.5*r)
    }
    check(x,y+r,true)
    // Keep the medium ring and lobe thick enough to read from the
    // neighbouring walkway, on both sides of the high-detail switch.
    assert(check(x,y+.8*r,true)>.045,'Flat lobe '+[level,i])
    assert(check(x+.95*r,y,true)>.057,'Flat rim '+[level,i])
  }
}
// Moser c. Independent rays through both new north galleries, before
// any decorative material or AO is applied. Start 1.458 m from the wall
// to traverse both the offset openwork and the rear of the moulding.
for(const face of [-1,1])for(const level of [0,1,2]){
  const check=bay(level,'North '+face,b=>flyer(b,11.95,7.793,false,face,true))
  for(const h of [.814,1.81,2.566])for(const d of [-.492,0,.492])check(2.64+d,h)
  if(!level)continue
  check(2.64,2.918,true)
  check(2.64,3.086,true)
  check(plan.mid,7.15,true)
  check(5.331,4.811)
  const a=Math.atan(plan.rise),s=Math.sin(a),c=Math.cos(a),t=Math.tan(a/2)
  const pitch=((11.711-plan.foot)/c-.047*t)/(plan.count+.461*t)
  const r=.461*pitch,h=r+.047
  assert.equal(plan.count,19)
  for(let i=-4;i<plan.count+4;i++){
    const d=(i+.5)*(pitch+(i<0?plan.adjust:0))
    const x=plan.foot+(i<0?d-h*t:(d+h*t)*c-h*s)
    const y=plan.cap+(i<0?h:(d+h*t)*s+h*c)
    check(x,y)
    for(const sign of [-1,1]){
      check(x+sign*.5*r,y)
      check(x,y+sign*.5*r)
    }
    for(const row of [-1,1]){
      assert(check(x,y+.8*r,true,row)>.045,'Northern lobe '+[level,face,i,row])
      assert(check(x+.95*r,y,true,row)>.057,'Northern rim '+[level,face,i,row])
    }
  }
}
console.log('North 4 level + 19 registered + 4 extended lights, 2 walls × 2 detailed levels, 540 clear rays across both rows')
// Verify the stored crop in the Three.js projection used by the viewer.
// These two rows of the south screen are excluded from the camera fit.
const view=new T.PerspectiveCamera(camera.fov,960/752,.15,4930)
view.position.fromArray(camera.eye)
view.up.fromArray(camera.up)
view.lookAt(...camera.target)
view.setViewOffset(960,752,0,376*camera.shift,960,752)
view.updateMatrixWorld()
let sum=0
for(const [h,z,xs,ys] of [
  [4.601,29.791,[181,328,473,614,765,914],[297,303,303,303,307,308]],
  [3.254,29.64,[192,331,473,615,758,899],[407,409,409,409,412,414]]
]){
  for(let j=0;j<6;j++){
    const v=new T.Vector3(35.2+(2.5-j)*1.274,25.835+h,z).project(view)
    sum+=(480*(1+v.x)-(xs[j]+1340)/4)**2+(376*(1-v.y)-(ys[j]+1570)/4)**2
  }
}
const rms=Math.sqrt(sum/12)
assert(rms<5,'South camera crop')
console.log('12 held relief positions, RMS',rms.toFixed(2),'px')

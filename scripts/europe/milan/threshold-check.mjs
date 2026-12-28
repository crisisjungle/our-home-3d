// CPU-only continuity test, with the same asymmetric frustum as city.js.
import assert from 'node:assert/strict'
import * as T from 'three'
import {frameOpening} from '../../../web/europe/milan/vestibule.js'
import {gates,portalNear,suggestGate,inOpening} from '../../../web/europe/milan/threshold.js'
import {apronBlocked} from '../../../web/europe/milan/apron.js'

const cam=new T.PerspectiveCamera()
let checks=0,paths=0,maxError=0
for(const g of gates){
  const z=g.axis
  assert.equal(portalNear(-3.72,z),g)
  assert.equal(portalNear(.819,z+.528),g)
  assert.equal(suggestGate(-4,z),g.approach)
  assert(!inOpening(.83,z)&&!inOpening(0,z-.55))
  for(const d of [-.52,-.26,0,.26,.52])for(let i=0;i<600;i++){
    const x=.82-.0125*i
    assert.equal(portalNear(x,z+d),g)
    assert(!apronBlocked(x,z+d))
    if(x> -1.214)assert(inOpening(x,z+d))
    paths++
  }
  for(const x of [-7.83,-5.12,-3.72,-1.82,-.21,.59,.819]){
    for(const y of [.56,1.63,1.8,2.2])for(const d of [-1.14,-.53,0,.47,1.06]){
      const eye=new T.Vector3(x,y,z+d),k=frameOpening(eye,cam,z)
      assert(k>.2&&k<1)
      // All corners and a dense grid of interior samples. The depth
      // transfer must leave every ray and pixel invariant.
      for(let i=0;i<=12;i++)for(let j=0;j<=24;j++){
        const u=i/6-1,v=j/12-1
        const sample=new T.Vector3(2.215,(v+1)*1.8735,z+.841*u)
        const screen=sample.clone().project(cam)
        const projected=eye.clone().lerp(sample,k)
        const back=new T.Vector3(u,v,-1).unproject(cam)
        const err=Math.max(Math.abs(projected.x-1.348),Math.abs(screen.x-u),
          Math.abs(screen.y-v),Math.abs(screen.z+1),sample.distanceTo(back))
        maxError=Math.max(maxError,err)
        checks++
      }
    }
  }
}
assert(maxError<1e-11)
for(const z of [-23.255,0,23.115]){
  assert.equal(portalNear(-3.72,z),null)
  assert(suggestGate(-3.72,z).guide)
  assert(apronBlocked(-.36,z))
}
console.log('Milan thresholds',paths,'steps,',checks,'rays, max transfer error',maxError)

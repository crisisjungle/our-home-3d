// Local diagnostic views for review.cjs. Only flight is photographed.
// The two adjacent centres are translations used to check the same
// construction in both neighbouring bays, not additional references.
import assert from 'node:assert/strict'
import * as T from 'three'
import {elements} from '../../../web/europe/milan/church.js'
import fit from './terrace-fit.json' with {type:'json'}

const {geometry,matrices}=elements(2).templates.get('下层飞扶壁 11.95')
geometry.computeBoundingSphere()
const zoom=Math.min(1,2*Math.tan(fit.fov*Math.PI/360))
const views=[]
for(const [key,shift] of [['flight',0],['west',-9.6],['east',9.6]]){
  const eye=new T.Vector3(...fit.eye),target=new T.Vector3(...fit.target)
  eye.x+=shift
  target.x+=shift
  const dir=target.clone().sub(eye).normalize()
  const view=(id,d)=>{
    const at=v=>v.clone().addScaledVector(dir,d).toArray()
    views.push([key+id,at(eye),at(target),fit.fov,0,fit.up,[0,fit.shift*.5]])
  }
  view('',0)
  for(const mat of matrices){
    const [x,,z]=mat.elements.slice(12,15)
    if(z<0||Math.abs(x-35.2-shift)>5)continue
    // Same high-model sphere and telephoto factor as milan/index.js.
    const bound=geometry.boundingSphere.clone().applyMatrix4(mat)
    const distance=d=>bound.distanceToPoint(eye.clone().addScaledVector(dir,d))*zoom
    const side=x>35.2+shift?'L':'R'
    let a=0,b=7
    assert(distance(a)>12&&distance(b)<12)
    for(let i=0;i<30;i++){
      const d=(a+b)*.5
      if(distance(d)>12)a=d
      else b=d
    }
    const left=a-.0005,right=a+.0005
    assert(distance(left)>12&&distance(right)<12)
    view(side+'0',left)
    view(side+'1',right)
  }
}
assert.equal(views.length,15)
console.log(JSON.stringify(views))

// Geometry checks at all three mesh densities. These are construction
// constraints. The image residuals are measured separately in pediment.py.
import assert from 'node:assert/strict'
import * as T from 'three'
import {Stone,PORTICO,DECOR} from '../../../web/europe/milan/stone.js'
import {mainPortal} from '../../../web/europe/milan/west-detail.js'
import source from '../../../web/europe/milan/creation.json' with {type:'json'}
import fix from '../../../web/europe/milan/pediment.json' with {type:'json'}

const original=Buffer.from(source.grid,'base64')
assert.equal(original.length,source.cols*source.rows)
let end=0,changed=0
for(const [start,data] of fix.runs){
  const values=Buffer.from(data,'base64')
  assert(start>=end&&start+values.length<=original.length&&values.length>0)
  end=start+values.length
  for(let i=0;i<values.length;i++)if(original[start+i]!==values[i])changed++
}
assert.equal(changed,fix.changed)
assert.equal(changed,6123)

for(const level of [0,1,2]){
  const b=new Stone(level)
  mainPortal(b)
  const g=b.geometry(),mat=new T.MeshBasicMaterial({side:T.DoubleSide})
  const mesh=new T.Mesh(g,mat)
  let count=0
  function cast(origin,direction,type,expected,tol=.002){
    const ray=new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...direction).normalize())
    const [hit]=ray.intersectObject(mesh,false)
    assert(hit,'Uncovered at '+origin)
    assert.equal(g.attributes.milanUv.getZ(hit.face.a),type,'Surface at '+origin)
    assert(Math.abs(expected-hit.point.z)<tol,'Depth at '+origin+' is '+hit.point.z)
    count++
  }
  // The breaks in the upper and lower moulding occur at different x.
  const front=(x,y,d,tol)=>cast([x,y,6],[0,0,-1],PORTICO,d,tol)
  for(const sign of [-1,1]){
    for(const x of [.08,1.58,1.82,2.108,2.416]){
      front(sign*x,10.743,x<2.015?2.061:2.267)
      front(sign*x,11.185,x<1.612?2.341:2.559)
    }
    for(const y of [11.42,11.75,12.121,12.78])front(sign*2.44,y,2.531)
  }
  // Sightlines through the 2650-wide Dall'Orto photograph. The roll
  // tips flank a gap through which the back course must remain visible.
  for(const [u,v,type,d] of [
    [1150,225,DECOR,2.714],[1395,225,DECOR,2.72],[1280,225,PORTICO,2.536],
    [1060,330,DECOR,2.475],[1495,330,DECOR,2.47],[1260,448,DECOR,2.38],
    [1202,623,DECOR,1.752],[1334,623,DECOR,1.755]]){
    const x=u*2048/2650-961.53,y=637.946-v*2048/2650,f=4684.556
    const dir=[.99915*x-.030779*y+.027435*f,.004736*x+.74666*y+.665189*f,
      .040959*x+.664493*y-.746171*f]
    cast([-.5236754,2.068224,14.097888],dir,type,d,.025)
  }
  console.log('Portal',level,g.index.count/3,'triangles,',count,'first hits')
  mat.dispose()
  g.dispose()
}

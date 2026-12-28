// Direct walk/flight regression. Test both rendering tiers, with the real
// door transforms, independently of the collision function used by the pilot.
import assert from 'node:assert/strict'
import * as T from 'three'
import {build} from '../../../web/europe/galleria/model.js'
import {navigation} from '../../../web/europe/galleria/navigation.js'
import {hallPoint,hallApproach} from '../../../web/europe/galleria/passage.js'
import survey from '../../../web/europe/galleria/via.json' with {type:'json'}
import {fingerprint} from '../../../web/europe/milan/fingerprint.js'
import facade from '../../../web/europe/galleria/raffaele-ao.json' with {type:'json'}
import hall from '../../../web/europe/galleria/sanctuary-ao.json' with {type:'json'}

import visits from '../../../web/europe/galleria/visits.json' with {type:'json'}

// The pilot selects an index in the sky table. Partial mixes belong to
// shader uniforms only, a fractional index would crash on a hard cut.
for(const {label,sky=0} of visits){
  assert.ok([0,1,2].includes(sky),label+' · invalid sky '+sky)
  if(label.startsWith('夜晚'))assert.equal(sky,2,label)
}
const baked=new Set()
import poses from './raffaele/cameras.json' with {type:'json'}
const grid=navigation(),sets=[[],[]],mat=new T.MeshBasicMaterial({side:T.DoubleSide})
for(const {geometry:g,name,kind,tier,hinge,sign} of build()){
  grid.register(g,kind,tier,hinge)
  if((kind==='carving'&&!hinge)||kind==='hall'){
    const id=fingerprint(g),table=kind==='hall'?hall:facade
    assert.ok(table[id],name+' · bake missing for '+id)
    assert.equal(Buffer.from(table[id],'base64').length,Math.ceil(g.attributes.color.count/2))
    baked.add(id)
  }
  const m=new T.Mesh(g,mat)
  m.name=name
  if(hinge){
    m.position.fromArray(hinge)
    m.rotation.y=-sign*1.549
    m.updateMatrixWorld()
  }
  for(const j of [0,1])if(tier<0||tier===j)sets[j].push(m)
}

assert.equal(baked.size,3)
assert.equal(baked.size,Object.keys(facade).length+Object.keys(hall).length)
const H=hallPoint
for(const [s,l]of [[-.934,0],[-.758,.146],[-.538,.292],[-.181,.438],[4.763,.438],
  ...Array.from({length:5},(_,i)=>[19.364+i*.29,.438+(1+i)*.162])]){
  const y=hallApproach(...H(0,s))
  assert.ok(y!==null&&Math.abs(y-l)<.00001,'stair at '+s)
}
for(const [x,d]of [[.93,.38],[1,6.71],[2.2,11.2],[3.46,5.721],[4,19.4],[.18,21.53],[.2,24.7]]){
  for(const s of [-1,1])assert.equal(hallApproach(...H(s*x,d)),null)
}
const routes={
 'north':[[58.39,-64.1],[58.253,-80.7],[50.36,-152.411],[47.65,-180.906]],
 'eastPortico':[[44,-70.29],[68.21,-70.29]],
 'passing':[...survey.ciro],
 'branch':[...survey.ciroSouth],
 'branch2':[...survey.ciroMiddle],
 'gallery':[[4.62,-158.411],[50.357,-158.414]],
 'threshold':[H(0,-3.952),H(0,.061),H(0,2.866)],
 'nave':[H(0,2.8),H(0,19.171)],
 'sanctuary':[H(0,19.171),H(0,20.978)],
 'left':[H(0,3.217),H(-4.149,3.217),H(-4.149,17.99)],
 'right':[H(0,3.229),H(4.149,3.229),H(4.149,17.99)]
}

const cast=new T.Raycaster()
let rays=0,steps=0
function level(x,z){
  const f=hallApproach(x,z)
  if(f!==undefined)return f
  const h=grid.approach(x,z)
  return h??(grid.height(x,z)<.24?0:null)
}
const errors=[]
for(const [label,pts] of Object.entries(routes)){
  for(let i=0;i+1<pts.length;i++){
    const [x,z]=pts[i],[u,v]=pts[i+1]
    const span=Math.hypot(u-x,v-z),n=Math.ceil(span/.047)
    let prev=null,fails=0
    for(let k=0;k<=n;k++){
      const a=x+(u-x)*k/n,b=z+(v-z)*k/n
      const y=level(a,b)
      if(y==null||prev!==null&&Math.abs(prev-y)>.178){
        if(!fails++)errors.push([label,i,'step',a.toFixed(2),b.toFixed(2),y])
      }
      prev=y
      steps++
    }
    for(const ms of sets)for(const h of [.431,1.07,1.71]){
      const p0=new T.Vector3(x,(level(x,z)??0)+h,z)
      const p1=new T.Vector3(u,(level(u,v)??0)+h,v)
      cast.far=p0.distanceTo(p1)
      cast.set(p0,p1.sub(p0).normalize())
      const [hit]=cast.intersectObjects(ms,false)
      if(hit)errors.push([label,i,'cast',h,hit.object.name,hit.point.toArray().map(q=>q.toFixed(2))])
      rays++
    }
  }
}
// A party wall used to pass the walk test but hide the upper left
// painting when viewed at an angle. Check the first visible surface.
let art=0
for(const ms of sets){
  for(const [id,u,v,surface]of [['I6',.39,.486,19],['I6',.357,.482,19],['I2',.82,.398,0],
    // The relocated cornice must leave the lunettes open to the nave.
    ['I2',431/1540,65/2320,20],['I2',669/1540,372/2320,20],
    ['I0',125/1540,336/2320,20],['I0',420/1540,602/2320,20]]){
    const {eye,target,fov,up,hShift,shift}=poses[id]
    const c=new T.PerspectiveCamera(fov,770/1160,.1,100)
    c.position.fromArray(eye);c.position.y+=1
    c.up.fromArray(up)
    c.lookAt(target[0],target[1]+1,target[2])
    c.setViewOffset(770,1160,hShift*385,shift*580,770,1160)
    c.updateMatrixWorld()
    cast.setFromCamera(new T.Vector2(u*2-1,1-2*v),c)
    cast.far=63
    const [hit]=cast.intersectObjects(ms,false)
    assert.equal(hit.object.name,'San Raffaele · interno')
    assert.equal(hit.object.geometry.attributes.surface.array[hit.face.a],surface)
    assert.ok(hit.distance>7,'camera behind an unexpected column')
    art++
  }
}
console.log({routes:Object.keys(routes).length,rays,steps,art})
assert.deepEqual([...new Set(errors.map(e=>JSON.stringify(e)))],[])

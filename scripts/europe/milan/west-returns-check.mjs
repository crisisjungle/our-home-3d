// Local volumes and the actual assembled west face are both required.
// A correct silhouette can still conceal a broken join or a double image.
import {wingDrop} from '../../../web/europe/milan/west-wings.js'
import assert from 'node:assert/strict'
import {Vector3,Raycaster} from 'three'
import {Stone} from '../../../web/europe/milan/stone.js'
import {edgeSurface,pierFigure} from '../../../web/europe/milan/west-returns.js'
import atlas from '../../../web/europe/milan/west-returns.json' with {type:'json'}
import {volumeOf,connected} from './west-contacts.mjs'

const axes=[-9.267,-6.19,6.19,9.267,-9.175,-6.125,6.125,9.175,-18.66,18.66]
function statue(i,x,level){
  const parts=atlas.figures[i][1].map((section,k)=>{
    const b=new Stone(level)
    pierFigure(b,i,x,[section])
    return volumeOf(b,level,i+' '+section[0]+' '+k)
  })
  const attached=new Set([parts[0]])
  for(const a of attached)for(const b of parts)
    if(!attached.has(b)&&connected(a,b))attached.add(b)
  const loose=parts.filter(p=>!attached.has(p)).map(p=>p.name)
  assert.equal(loose.length,0,'Detached '+loose.join(','))
  const rise=i<4?37.538:26.961
  assert(Math.abs(parts[0].bounds.min.y-rise)<1e-6)
  const height=parts[0].bounds.max.y-rise
  assert(height>1.924&&height<2.101)
  for(const {bounds} of parts){
    assert(bounds.min.z>(i<4?2.18:2.865))
    assert(bounds.max.z<(i<4?2.937:3.49))
    assert(bounds.min.y>=rise-.0001)
  }
  return parts.length
}

function checkUV(g,level){
  const uv=g.attributes.milanUv,[width,height]=atlas.size
  const seen=new Set(),indices=g.index.array
  const {position,normal}=g.attributes
  const a=new Vector3(),b=new Vector3(),c=new Vector3()
  const tiles=[...atlas.support,...atlas.wall,...atlas.corner,...atlas.turn,...atlas.gable,...atlas.figures.map(f=>f[3])]
  for(let k=0;k<indices.length;k+=3){
    a.fromBufferAttribute(position,indices[k])
    b.fromBufferAttribute(position,indices[k+1]).sub(a)
    c.fromBufferAttribute(position,indices[k+2]).sub(a)
    assert(c.cross(b).lengthSq()>=1e-15,'Collapsed pier triangle '+k/3)
    if(uv.getZ(indices[k])!==edgeSurface)continue
    const tri=indices.subarray(k,k+3)
    assert(tri.every(i=>normal.getZ(i)>=0),'Reversed stone would darken half of a relief')
    const id=tiles.findIndex(([x,y,w,h])=>tri.every(i=>{
      const u=uv.getX(i)*width,v=(1-uv.getY(i))*height
      return uv.getZ(i)===edgeSurface&&u>x&&u<x+w&&v>y&&v<y+h
    }))
    assert(id>=0,'Return UV crosses a tile '+Array.from(tri,i=>[uv.getX(i)*width,(1-uv.getY(i))*height]))
    seen.add(id)
  }
  assert.equal(seen.size,level?tiles.length:0)
  return seen.size
}

export function checkReturns(templates,level,meshes){
  const key='西面山花侧垛'
  const {geometry,matrices}=templates.get(key)
  assert.equal(matrices.length,1)
  const triangles=geometry.index.count/3
  // Budgeted separately from the ten figures and four piers. The
  // additional faces cover solid tympana, drip moulds and the north turn.
  const old=[3558,25186,74066],extra=[1310,6300,15260]
  assert(triangles<=old[level]+extra[level])
  const tiles=checkUV(geometry,level)
  geometry.computeBoundingBox()
  // Nothing new reaches the rear door face at X = 0.317 m.
  assert(geometry.boundingBox.min.z>.34)
  const targets=meshes.filter(m=>m.name===key||m.name==='西立面')
  const beam=new Raycaster(new Vector3(),new Vector3(1,0,0),0,3)
  const depth=(x,y)=>{
    beam.ray.origin.set(-4,y,x)
    const hit=beam.intersectObjects(targets,false)[0]
    assert(hit,'Missing stone '+[x,y])
    return -hit.point.x
  }
  const vertical=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.126)
  let contacts=0,components=0
  for(const [i,x] of axes.entries()){
    const high=i<4
    const rise=(high?37.538:26.961)-(i>=8?wingDrop:0)
    if(high){
      assert(depth(x,rise+2.26)<2.2,'Niche blocked')
      assert(depth(x,rise+3.215)>2.78,'Unclosed hood')
    }
    if(level)components+=statue(i,x,level)
    // Test the ledge outside the footprint of the robe.
    vertical.ray.origin.set(high?-2.817:-3.351,rise+.08,x+.266)
    const deck=vertical.intersectObjects(targets,false)[0]
    assert(Math.abs(deck?.point.y-rise)<.0001,JSON.stringify({i,point:deck?.point}))
    contacts++
    const d=depth(x,rise+.912)
    assert(high?d>2.61&&d<2.935:d>3.14&&d<3.482,'Old pillar through '+[i,d])
  }
  for(const side of [-1,1]){
    for(const y of [28.388,36.544,40.155,42.58])assert(depth(side*7.649,y)<2.27,'Recess')
    assert(depth(side*7.649,33.307)>3.08,'Unbacked gable')
    if(level)for(const x of [5.328,6.92,8.37,9.959,18.018,19.434])
      assert(depth(side*x,27.15)>3.055,'Missing uprights')
  }
  if(level){
    // The photographed north edge returns behind the main plane and in
    // front of the body. Check a fillet on either side of the UV join.
    for(const y of [24.13,26,28.716,30.272])assert(Math.abs(depth(-16.901,y-wingDrop)-2.208)<.026)
    assert(Math.abs(depth(-16.963,32.141-wingDrop)-2.342)<.06)
    for(const sign of [-1,1])for(const x of [6.125,7.649,9.175]){
      assert(depth(sign*x,34.876)>=3.1,'Missing solid tympanum')
      assert(depth(sign*x,49.1)>=2.96,'Missing upper crest')
    }
  }
  console.log({level,westPierTriangles:triangles,tiles,contacts,components})
}


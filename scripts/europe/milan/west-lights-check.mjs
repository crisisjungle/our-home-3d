// Meter-space construction checks. Compare the photographs separately
// with west-lights-fit.py. No rendering or AO cache is needed here.
import {wingSillDrop} from '../../../web/europe/milan/west-wings.js'
import assert from 'node:assert/strict'
import * as T from 'three'
import {checkReturns} from './west-returns-check.mjs'
import {checkArcade} from './west-arcade-check.mjs'
import {elements} from '../../../web/europe/milan/church.js'
import {arch,GLASS,FRONT,METAL} from '../../../web/europe/milan/stone.js'
import {lights,stencil,perforations} from '../../../web/europe/milan/west-apertures.js'
import {workshop} from '../../../web/europe/inside/stone.js'
import {west} from '../../../web/europe/inside/west.js'
import glass from '../../../web/europe/inside/glassWest.json' with {type:'json'}
import atlas from '../../../web/europe/milan/west-lights.json' with {type:'json'}

// Pick rays inside the real projected void, never a centroid outside a
// concave lobe. A small set of alternative points avoids the thin iron ties.
function interior(raw){
  const pts=[]
  for(let i=0;i<raw.length;i+=2)pts.push(new T.Vector2(raw[i],raw[i+1]))
  const bounds=new T.Box2().setFromPoints(pts)
  const options=[]
  for(let i=1;i<12;i++)for(let j=1;j<12;j++){
    const p=new T.Vector2().lerpVectors(bounds.min,bounds.max,i/12)
    p.y=bounds.min.y+(bounds.max.y-bounds.min.y)*j/12
    let inside=false,gap=Infinity
    for(let k=0;k<pts.length;k++){
      const a=pts[k],c=pts[(k+1)%pts.length]
      if((a.y>p.y)!==(c.y>p.y)&&p.x<a.x+(c.x-a.x)*(p.y-a.y)/(c.y-a.y))inside=!inside
      const u=c.clone().sub(a),v=p.clone().sub(a)
      const t=Math.max(0,Math.min(1,v.dot(u)/u.lengthSq()))
      gap=Math.min(gap,v.addScaledVector(u,-t).length())
    }
    if(inside&&gap>.64)options.push([p.x,p.y,gap])
  }
  return options.sort((a,b)=>b[2]-a[2])
}
const samples=atlas.traces.map(({holes})=>holes.map(interior))
assert.deepEqual(samples.map(row=>row.length),[50,48])
const material=new T.MeshBasicMaterial({side:T.DoubleSide})
// Shoot matching rays in the opposite direction into the actual nave
// assembly (incl. projecting cornices). A flat wall in front of the lights,
// an opaque spandrel or detached interior glass is a failure.
const group=new T.Group()
const kit=workshop(new Proxy({},{get:()=>material}),'counterfacade')
west(kit)
kit.finish(group)
group.updateMatrixWorld()
let triangles=0
for(const {geometry:g} of group.children){
  for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite))
  assert(g.index.array.every(i=>i<g.attributes.position.count))
  triangles+=g.index.count/3
}
// The two exposures of the north lancets occupy separate regions of
// the atlas. No face (including a lit stone bevel) may cross its tile.
function tiles(material,expected){
  const plate=group.children.find(o=>o.name.endsWith(' / '+material)).geometry
  const uv=plate.attributes.uv,used=new Set()
  for(let i=0;i<plate.index.count;i+=3){
    const indices=plate.index.array.subarray(i,i+3)
    const key=Object.keys(glass).find(key=>{
      if(key==='aspect')return false
      const [u,v,w,h]=glass[key]
      return indices.every(j=>uv.getX(j)>=u-1e-6&&uv.getX(j)<=u+w+1e-6&&
        uv.getY(j)>=v-1e-6&&uv.getY(j)<=v+h+1e-6)
    })
    assert(key,'UV leak on '+material+' at triangle '+i/3)
    used.add(key)
  }
  assert.equal(used.size,expected)
  return plate.index.count/3
}
const glassTriangles=tiles('glassWest',9),litStone=tiles('westScatter',3)
const area=path=>Math.abs(path.reduce((s,[z,y],i)=>{
  const [c,d]=path[(i+1)%path.length]
  return s+z*d-y*c
},0))*.5
const towardWest=new T.Raycaster(new T.Vector3(),new T.Vector3(-1,0,0),0,5)
const fromNave=(z,y,origin=4.5)=>{
  towardWest.ray.origin.set(origin,y,z)
  const h=towardWest.intersectObjects(group.children,false)[0]
  assert(h,'Unclosed west wall at '+[z,y])
  return {key:h.object.name.split(' / ')[1],x:h.point.x}
}
assert(triangles<70000&&group.children.length<=8)
console.log({triangles,draws:group.children.length,glassTriangles,litStone})
for(const level of [0,1,2]){
  const {templates,chunks}=elements(level)
  for(const [name,geometry] of chunks)templates.set(name,{geometry,matrices:[new T.Matrix4()]})
  const meshes=[]
  for(const [name,{geometry:g,matrices}] of templates){
    g.computeBoundingBox()
    for(const m of matrices){
      const a=g.boundingBox.clone().applyMatrix4(m)
      if(a.min.x>2||a.max.x< -4||a.max.y<12||a.min.y>45)continue
      const mesh=new T.Mesh(g,material)
      mesh.name=name
      mesh.applyMatrix4(m)
      mesh.updateMatrixWorld()
      meshes.push(mesh)
    }
  }
  checkArcade(templates,level,meshes)
  checkReturns(templates,level,meshes)
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(1,0,0),0,6.1)
  const hit=(z,y)=>{
    ray.ray.origin.set(-4,y,z)
    const h=ray.intersectObjects(meshes,false)[0]
    assert(h,'Open back at '+[z,y])
    const k=h.object.geometry.attributes.milanUv.getZ(h.face.a)
    return {name:h.object.name,x:h.point.x,k}
  }
  let open=0,retry=0,grids=0,round=0,paired=0
  for(const [i,group] of Object.values(lights).entries()){
    const [panel,high]=group
    const centre=i===0
    const {sill,axis,r,apex}=panel
    const cols=centre?5:3,n=centre?5:3,delta=centre?.968:1.328
    for(let j=0;j<n;j++)for(let col=0;col<cols;col++){
      const z=axis+r*(2*(col+.35)/cols-1),y=apex-r-(j+.324)*delta
      assert(y>sill)
      const pane=hit(z,y)
      assert(Math.abs(pane.x-(centre?.636:1.667))<.001&&pane.k===GLASS+.25,JSON.stringify({panel,z,y,pane}))
      if(centre){
        // The third interior upright is on the path through the fourth
        // exterior cell. Accept the designed bar and sample its neighbour.
        const check=fromNave(z,y,1.599)
        const point=check.key==='iron'?z+.032:z
        const inner=fromNave(point,y,1.599)
        const same=hit(point,y)
        assert(inner.key==='glassWest'&&same.k===GLASS+.25&&Math.abs(inner.x-same.x)<.0001,
          JSON.stringify({inner,same,point,y}))
      }
      round++
      const bar=hit(z,apex-r-j*delta)
      assert(bar.k===METAL&&bar.x<.5,JSON.stringify({panel,z,y,bar}))
      grids++
    }
    if(!high)continue
    const q=stencil(high)
    const {radius,spring,cap}=q
    const edge=[[-radius,high.sill],...arch(0,spring,radius*2,cap-spring,[6,13,27][level]),[radius,high.sill]]
    const cut=perforations(q,edge,level)
    const expected=area(edge)-cut.paths.reduce((s,p)=>s+area(p),0)
    const measured=cut.faces.reduce((s,f)=>s+area(f.map(j=>cut.points[j])),0)
    assert(Math.abs(measured-expected)<1e-6,'Overlapping or incomplete web: '+high.id)
    assert(Math.abs(q.pane-(centre?.636:1.011))<.0001)
    assert(Math.abs(q.Y(centre?169:103)-(centre?40.004:high.axis<0?26.974:26.92))<.001)
    for(const [i,choices] of samples[centre?0:1].entries()){
      const errors=[]
      for(const [u,v] of choices){
        const z=high.axis+q.X(u),y=q.Y(v)
        const result=hit(z,y)
        if(result.k>=3.2&&result.k<3.5&&Math.abs(result.x-q.pane)<.001){
          const pane=fromNave(z,y)
          if(pane.key!=='glassWest'||Math.abs(pane.x-result.x)>.0001){
            errors.push(pane)
            if(errors.length>=10)break
            continue
          }
          paired++
          open++
          if(errors.length)retry++
          break
        }
        errors.push(result)
        if(errors.length>=10)break
      }
      assert(choices.length&&errors.length<Math.min(10,choices.length),
        JSON.stringify([level,high.id,i,choices[0],errors[0]]))
    }
    // First hit on a full-height stone mullion must precede the plate.
    for(const s of [-1,1]){
      const z=high.axis+q.mullion(s),y=high.sill+.85
      const rib=hit(z,y)
      assert(rib.x< -q.front+.005&&rib.x> -q.front-.10&&[7,FRONT+.25].includes(rib.k),JSON.stringify(rib))
      const moulding=fromNave(z,y)
      assert(moulding.key==='stone'&&moulding.x>q.inner+.035,JSON.stringify(moulding))
      // The front wall continues above, beside and below the recess.
      for(const [Z,H] of [[high.axis+s*(q.radius+.68),q.spring],[high.axis,q.cap+.68],[high.axis,high.sill-1.24]])
        assert.equal(fromNave(Z,H,1.603).key,'stone')
    }
  }
  for(const [u,y] of [[-2.62,31.146],[-1.855,31.146],[1.855,31.146],[2.62,31.146],
    [-13.819-1.964,21.36-wingSillDrop],[-13.819+1.964,21.36-wingSillDrop]]){
    const head=hit(u,y)
    assert(head.k===FRONT+.25&&head.x<-.074,JSON.stringify(head))
  }
  for(const side of [-1,1]){
    for(const y of [20.601,21.47,22.236]){
      const body=hit(3.327*side,y)
      assert(body.k===FRONT+.25&&body.x<-.667,JSON.stringify(body))
    }
  }
  for(let j=0;j<14;j++){
    const z=(j-6.5)*.242
    const post=hit(z,19.66)
    assert(post.x<-.89&&post.k===METAL,JSON.stringify(post))
    if(j===13)break
    const gap=hit(z+.121,19.66)
    assert(gap.x>-.16,JSON.stringify(gap))
  }
  assert.equal(open,146)
  assert.equal(paired,146)
  assert.equal(round,61)
  assert.equal(grids,61)
  console.log({level,open,paired,retry,round,grids,heads:6,robeAndFace:6,posts:14,gaps:13})
}

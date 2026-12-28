// G61 and G62. Covers stone-to-stone contacts and the visible silhouettes
// through Zairon's fixed camera. The two iron tie ends meet stone, while
// successive links turn through 90 degrees and must remain separate.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {Stone,METAL} from '../../../web/europe/milan/stone.js'
import {locations,spires} from '../../../web/europe/milan/spires.js'
import {bearing,angle,seat,reach,kiosk,distanceAt,support} from '../../../web/europe/milan/terrace-needles.js'
import {bracketFigure,innerFigure} from '../../../web/europe/milan/terrace-figures.js'
import {fingerprint} from '../../../web/europe/milan/fingerprint.js'
import {volumeOf,connected} from './west-contacts.mjs'

const photo=JSON.parse(readFileSync(new URL('./terrace-fit.json',import.meta.url)))
const ao=JSON.parse(readFileSync(new URL('../../../web/europe/milan/occlusion.json',import.meta.url)))
const camera=new T.PerspectiveCamera(photo.fov,3840/3008,.08,200)
camera.position.fromArray(photo.eye)
camera.up.fromArray(photo.up)
camera.lookAt(...photo.target)
camera.setViewOffset(3840,3008,0,1504*photo.shift,3840,3008)
camera.updateMatrixWorld()
const material=new T.MeshBasicMaterial({side:T.DoubleSide})
const mesh=g=>new T.Mesh(g,material)
const ray=new T.Raycaster()
const point=(a,y,d,x=0)=>new T.Vector3(d*Math.sin(a)+x*Math.cos(a),y,d*Math.cos(a)-x*Math.sin(a))
const oct=Math.PI/4,sides=[-1,1]
const sites=locations().filter(p=>p.id>=61&&p.id<=63)

// Weld the duplicate vertices of stone arrises before grouping triangles.
// Figure elements are additionally checked for positive volume and closed,
// oppositely oriented edge pairs, including soles and the ends of sleeves.
function parts(g,strict=false){
  const {position:p,milanUv}=g.attributes,index=g.index.array
  const parent=new Map(),ids=new Map(),tris=[],bins=new Map()
  function root(i){
    const a=parent.get(i)
    if(a===undefined||a===i)return i
    const k=root(a)
    parent.set(i,k)
    return k
  }
  function weld(i){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e6)).join('/')
    if(!ids.has(key))ids.set(key,i)
    return root(ids.get(key))
  }
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2]
    if(!strict&&Math.max(p.getY(a),p.getY(b),p.getY(c))<40.36)continue
    const seed=weld(a)
    parent.set(weld(b),seed)
    parent.set(weld(c),root(seed))
    tris.push([seed,a,b,c])
  }
  for(const [k,a,b,c] of tris){
    const id=root(k)
    if(!bins.has(id))bins.set(id,[])
    bins.get(id).push(a,b,c)
  }
  return Array.from(bins.values(),tri=>{
    const xyz=tri.flatMap(i=>[p.getX(i),p.getY(i),p.getZ(i)])
    const metal=tri.every(i=>milanUv.getZ(i)===METAL)
    return volumeOf({p:xyz,i:tri.map((_,k)=>k)},strict,metal?'iron':'stone')
  })
}

function contacts(pieces){
  const stone=pieces.filter(p=>p.name==='stone')
  const group=[stone.shift()]
  for(const item of group)for(let j=stone.length-1;j>=0;j--){
    if(connected(item,stone[j]))group.push(...stone.splice(j,1))
  }
  assert.equal(stone.length,0,'Carving detached from its support')
  return group
}
// A pin may be completely embedded. Against a closed figure element the
// sampled centre must then have an odd count of forward crossings.
function buried(pin,piece){
  if(!piece.bounds.containsBox(pin.bounds))return false
  const p=pin.bounds.getCenter(new T.Vector3())
  const beam=new T.Ray(p,new T.Vector3(.937,.427,.119).normalize())
  const intersections=[]
  for(const {points} of piece.faces){
    const hit=beam.intersectTriangle(...points,false,new T.Vector3())
    if(hit&&!intersections.some(q=>hit.distanceTo(q)<1e-6))intersections.push(hit)
  }
  return intersections.length%2===1
}
function links(pieces,stone,n){
  const metal=pieces.filter(p=>p.name==='iron')
  assert.equal(metal.length,8*n)
  const centers=new Map()
  const ends=metal.filter(p=>p.faces.length!==96)
  assert.equal(ends.length,2*n)
  for(const end of ends)assert(stone.some(s=>connected(end,s)||buried(end,s)),'Tie end detached')
  for(const link of metal.filter(p=>!ends.includes(p))){
    const pos=link.bounds.getCenter(new T.Vector3())
    const key=Math.round(pos.y*1000)
    if(!centers.has(key))centers.set(key,[])
    centers.get(key).push({...link,pos})
  }
  assert.equal(centers.size,n)
  for(const chain of centers.values()){
    chain.sort((a,b)=>a.pos.lengthSq()-b.pos.lengthSq())
    assert.equal(chain.length,6)
    for(const i of [0,5])assert(ends.some(e=>connected(e,chain[i])))
    for(let i=1;i<6;i++){
      const a=chain[i-1],b=chain[i]
      const d=a.pos.distanceTo(b.pos)
      // The midpoint step is shorter than the two semi-major axes,
      // while both end caps and the orthogonal bores stay clear.
      assert(d>.035&&d<.049&&!connected(a,b))
      assert.notEqual(a.bounds.getSize(new T.Vector3()).y>.012,b.bounds.getSize(new T.Vector3()).y>.012)
    }
  }
}
function look(g,from,to){
  ray.set(from,to.clone().sub(from).normalize())
  return ray.intersectObject(g,false)[0]?.distance??Infinity
}
function testFigure(thick,id,side,lod){
  const a=bearing(id)+side*oct/2,base=point(a,seat,reach)
  const v=new Stone(lod)
  bracketFigure(v,id,side)
  const g=v.geometry()
  const stone=contacts(parts(g,true))
  const matrix=new T.Matrix4().makeRotationY(a).setPosition(base)
  for(const s of sides){
    // Both feet intersect the horizontal bed rather than floating above
    // it. Check the actual intersections, not a nominal ankle height.
    const foot=stone.find(f=>f.bounds.min.y<=0&&f.bounds.max.y>0&&s*f.bounds.getCenter(new T.Vector3()).x>0)
    assert(foot)
    const p=foot.bounds.getCenter(new T.Vector3())
    assert(Math.abs(p.x)<.107&&Math.abs(p.z)<.109)
  }
  const body=mesh(g.applyMatrix4(matrix))
  const torso=point(a,seat+(id===62&&side===1?.49:.399),reach)
  for(const azimuth of [-30,0,33]){
    const from=point(a+azimuth*Math.PI/180,seat+.57,3.07)
    const d=look(body,from,torso)
    assert(Number.isFinite(d)&&Math.abs(look(thick,from,torso)-d)<.0002,'Blocked sculpture '+[id,side,azimuth,lod])
  }
  return body
}
function testKiosk(thick,id,j,lod){
  const {bed,spring,radius}=kiosk,a=angle(id)+j*oct,distance=distanceAt(id,j)
  const b=new Stone(lod)
  innerFigure(b,id,j)
  const g=b.geometry()
  contacts(parts(g,true))
  const q=new T.Matrix4().makeRotationY(a).setPosition(point(a,bed,distance))
  const drapery=mesh(g.applyMatrix4(q))
  const y=bed+.421
  const at=x=>point(a,y,distance,x)
  const from=point(a,y,distance+.34)
  const distanceToFold=look(drapery,from,at(0))
  assert(Number.isFinite(distanceToFold)&&Math.abs(look(thick,from,at(0))-distanceToFold)<.0002)
  // Across the same opening, the front posts must occlude the inner stone.
  const r=lod===2?radius*Math.sin(Math.PI/8):.166
  for(const s of sides){
    const eye=point(a,y,distance+.34,s*r)
    assert(look(thick,eye,at(s*r))<.152)
  }
  assert(spring>bed+.79&&distanceToFold>.18)
}
function testSupports(thick,id){
  const a=Math.PI+support[id]*Math.PI/180
  for(const y of [40.65,41.44,42.59]){
    const depth=x=>2-look(thick,point(a,y,2,x),point(a,y,0,x))
    for(const sign of sides){
      const front=depth(sign*support.half)
      assert(Math.abs(front-support.reach-.046)<.003,'Missing return post')
      assert(depth(0)<front-.115,'Blocked underside')
    }
  }
}
function envelope(low,g){
  // The skyline grid uses LOD0. The conservative octagon must contain
  // the actual new posts, folds and leaves in both other tiers.
  const p=low.attributes.position,q=g.attributes.position
  let limit=0,top=-Infinity
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i)
    if(z>limit)limit=z
  }
  for(let i=0;i<p.count;i++)if(p.getZ(i)===limit)top=Math.max(top,p.getY(i))
  assert(top>=45.75)
  for(let i=0;i<q.count;i++){
    const y=q.getY(i)
    if(y<40.38||y>45.75)continue
    const x=Math.abs(q.getX(i)),z=Math.abs(q.getZ(i))
    assert(Math.max(x,z,(x+z)/Math.SQRT2)<=limit,'Outside flight envelope')
  }
}

// Left and right outline marks read separately after reconstructing the
// plinths, joints and garments. X values are in the 744-pixel edge crop,
// Y is relative to row 625. Only the two fully framed bodies are scored.
const outlines={
  61:[[488,394,421],[503,374,427],[524,354,469],[541,339,474],[558,337,470],
    [571,339,442],[585,344,414],[601,339,401],[619,345,390],[631,344,382]],
  62:[[424,301,325],[438,298,343],[454,288,352],[470,291,367],[490,293,367],
    [508,301,369],[529,316,373],[550,326,377],[575,329,379],[593,330,383],
    [608,331,390],[621,330,389]]
}
function outline(id,full,body,previous,origin){
  const x0=id===61?3096:0
  const rows=[]
  let area=0,old=0,covered=0
  for(const [y,l,r] of outlines[id]){
    const points=[]
    for(let x=l-52;x<=r+52;x++){
      ray.setFromCamera(new T.Vector2((x0+x)/1920-1,1-(625+y)/1504),camera)
      ray.ray.origin.sub(origin)
      const nearest=which=>ray.intersectObject(which,false)[0]?.distance??Infinity
      const near=nearest(body)
      if(!Number.isFinite(near))continue
      if(nearest(full)<near-.0002){covered++;continue}
      points.push(x)
      if(x>=l&&x<=r){
        area++
        const prior=nearest(previous)
        if(prior<=near+.12)old++
      }
    }
    assert(points.length,'No visible silhouette at '+[id,y])
    rows.push([y,l,r,points.at(0),points.at(-1)])
  }
  const error=rows.flatMap(([,l,r,u,v])=>[u-l,v-r])
  const rms=Math.sqrt(error.reduce((sum,x)=>sum+x*x,0)/error.length)
  assert(area>600&&old===0&&covered===0)
  assert(rms<10.5&&error.every(x=>Math.abs(x)<=24))
  return {rows,area,old,covered,rms}
}
const result={seat,reach,kiosk,support,sites:{},levels:[]}
const low=new Map()
for(const lod of [0,1,2]){
  const table=new Map()
  spires(new Stone(lod,table),sites)
  const standard=table.get('尖塔')
  assert.equal(standard.matrices.length,1)
  const template=standard.matrices[0].clone().setPosition(0,sites[2].base,0)
  const previous=mesh(standard.geometry.clone().applyMatrix4(template))
  for(const {id,x,z,a} of sites.slice(0,2)){
    const {geometry:g,matrices}=table.get('南露台 '+id+' 尖塔')
    assert.equal(matrices.length,1)
    assert(a===0&&matrices[0].equals(new T.Matrix4().makeTranslation(x,0,z)))
    for(const v of Object.values(g.attributes))assert(v.array.every(Number.isFinite))
    assert(g.index.array.every(i=>i<g.attributes.position.count))
    assert(g.index.count/3<[200,8000,45000][lod])
    if(!lod){
      low.set(id,g)
      continue
    }
    envelope(low.get(id),g)
    assert(fingerprint(g) in ao.map,'Rebake Milan AO')
    const partsList=parts(g),stone=contacts(partsList)
    links(partsList,stone,lod===1?0:id===61?1:2)
    const full=mesh(g),origin=new T.Vector3(x,0,z)
    testSupports(full,id)
    const figures=sides.map(side=>testFigure(full,id,side,lod))
    for(const j of [0,id===61?-1:1])testKiosk(full,id,j,lod)
    const summary={lod,id,triangles:g.index.count/3,connected:stone.length}
    result.levels.push(summary)
    if(lod===2){
      const body=figures[id===61?0:1]
      const marks=outline(id,full,body,previous,origin)
      result.sites[id]={x,z,phase:bearing(id),angle:angle(id),...marks}
    }
  }
}
if(process.argv.includes('--json'))console.log(JSON.stringify(result))
else{
  for(const r of result.levels)console.log(r)
  for(const [id,v] of Object.entries(result.sites))
    console.log('G'+id,v.rows.length,'rows, RMS',v.rms.toFixed(2),'px, visible samples',v.area)
}

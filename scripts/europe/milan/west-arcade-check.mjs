// Construction checks on the actual western screen, before visual scoring.
// Called by west-lights-check.mjs so that both tests see the same LOD.
import {sideStep,sideAxis,sideWaist,wingDrop} from '../../../web/europe/milan/west-wings.js'
import assert from 'node:assert/strict'
import {Mesh,Ray,Raycaster,Vector3} from 'three'
import {FRONT,METAL} from '../../../web/europe/milan/stone.js'
import {screenWaist,screenAxis,screenPitch} from '../../../web/europe/milan/west-ridge.js'
import {cornices} from '../../../web/europe/milan/west-arcade.js'
import atlas from '../../../web/europe/milan/west-arcade.json' with {type:'json'}

// Cache triangles by projected 50 cm squares. Both surfaces of this
// screen and all the metalwork are in one mesh facing local +Z.
function picker(g){
  const {position,milanUv}=g.attributes
  const grid=new Map(),indices=g.index.array
  const key=(i,j)=>i*512+j
  for(let k=0;k<indices.length;k+=3){
    const a=[indices[k],indices[k+1],indices[k+2]]
    const p=new Vector3().fromBufferAttribute(position,a[0])
    const q=new Vector3().fromBufferAttribute(position,a[1]).sub(p)
    const r=new Vector3().fromBufferAttribute(position,a[2]).sub(p)
    assert(r.cross(q).lengthSq()>=1e-15,'Collapsed screen triangle '+k/3)
    const u=a.map(i=>Math.floor(position.getX(i)*2)),v=a.map(i=>Math.floor(position.getY(i)*2))
    for(let i=Math.min(...u);i<=Math.max(...u);i++)for(let j=Math.min(...v);j<=Math.max(...v);j++){
      const id=key(i,j)
      if(!grid.has(id))grid.set(id,[])
      grid.get(id).push(k)
    }
  }
  const p=new Vector3(),q=new Vector3(),r=new Vector3(),target=new Vector3()
  const ray=new Ray(new Vector3(),new Vector3(0,0,-1))
  return (x,y,fromBack=false)=>{
    ray.origin.set(x,y,fromBack?-2:2)
    ray.direction.set(0,0,fromBack?1:-1)
    const hits=[]
    for(const k of grid.get(key(Math.floor(x*2),Math.floor(y*2)))||[]){
      p.fromBufferAttribute(position,indices[k])
      q.fromBufferAttribute(position,indices[k+1])
      r.fromBufferAttribute(position,indices[k+2])
      if(ray.intersectTriangle(p,q,r,false,target)){
        hits.push({depth:target.z,surface:milanUv.getZ(indices[k])})
      }
    }
    return hits.sort((a,b)=>b.depth-a.depth)
  }
}

export function checkArcade(templates,level,meshes){
  // Also test in the assembled façade. A separate piece of the stair
  // or an old front wall could otherwise fill a locally clear aperture.
  const beam=new Raycaster(new Vector3(),new Vector3(1,0,0),0,3.991)
  const {geometry:g,matrices}=templates.get('西面山花')
  assert.equal(matrices.length,1)
  const triangles=g.index.count/3
  // Original horizontal courses plus the separate upper screen allowance.
  const old=[2272,41794,93940],extra=[4310,9330,26180]
  assert(triangles<=old[level]+extra[level])
  assert.deepEqual(cornices.map(c=>c.n),[9,6,6])
  const pick=picker(g)
  const uv=g.attributes.milanUv,[width,height]=atlas.size
  const tiles=[...atlas.heads.map(t=>t[0]),...atlas.leaves,...atlas.frieze]
  // The six north wall pieces are copied into the main plate, never
  // addressed by the corbel or lip UVs. Preserve every four-pixel rim.
  assert.equal(atlas.ashlar.length,6)
  const occupied=[...tiles]
  for(const [box,[u,v,a,b],rotated] of atlas.ashlar){
    const [x,y,w,h]=box
    assert(x>=4&&x+w+4<=width&&y>=4&&y+h+4<=height)
    assert(occupied.every(([l,t,c,d])=>x>=l+c+8||x+w+8<=l||y>=t+d+8||y+h+8<=t))
    assert(u>=543&&u+a<=822&&v>=605&&v+b<=956)
    assert(rotated?b>=a:a<=112&&b===124)
    occupied.push(box)
  }
  const photographed=new Set()
  for(let i=0;i<uv.count;i++){
    if(uv.getZ(i)!==FRONT+.375)continue
    const u=uv.getX(i)*width,v=(1-uv.getY(i))*height
    const tile=tiles.findIndex(([x,y,w,h])=>u>x&&u<x+w&&v>y&&v<y+h)
    assert(tile>=0,'Outside cornice UV '+[u,v])
    photographed.add(tile)
  }
  assert.equal(photographed.size,level?24:0)
  let corbels=0,clear=0,foils=0,iron=0
  for(const {x,y,n,step} of cornices){
    for(let j=0;j<n-1;j++){
      const cx=x+step*(j-(n-2)/2)
      const brow=pick(cx,y-.26)[0]
      assert(brow?.depth>.564,JSON.stringify({level,cx,y,brow}))
      if(level)assert.equal(brow.surface,FRONT+.375)
      assert(pick(cx,y+1.51)[0].depth>.39)
      corbels++
    }
    // Fifteen complete flowers, two vertical openings apiece. Check
    // four heights per opening against the carved rail only. The recessed
    // staircase, return wall and ironwork behind are allowed to be seen.
    for(let j=1;j<n-1;j++){
      const cx=x+step*(j-(n-1)/2)
      assert(pick(cx,y+1.453)[0].depth>.387)
      assert(pick(cx+.338,y+1.932)[0].depth>.312)
      for(const sign of [-1,1])for(const h of [1.163,1.361,1.534,1.695]){
        const hits=pick(cx+.352*sign,y+h)
        assert(!hits.some(q=>q.depth>.213),JSON.stringify({level,cx,y,h,sign,hits}))
        if(h===1.361){
          beam.ray.origin.set(-4,y+h,cx+.352*sign)
          const other=beam.intersectObjects(meshes,false).find(v=>v.object.name!=='西面山花')
          assert(!other,JSON.stringify({level,cx,y,h,sign,obstruction:other?.object.name}))
        }
        clear++
      }
    }
  }
  assert.equal(corbels,18)
  assert.equal(clear,120)
  if(level){
    // The four central and eight full side quatrefoils are open at
    // their centres and inside all four lobes, with solid circular rims.
    for(const sign of [-1,1]){
      const sample=(x,y)=>{
        const stone=(dx,dy)=>pick(x+dx,y+dy).filter(h=>h.depth>-.245&&h.surface!==METAL)
        for(const [u,v] of [[0,0],[.239,0],[-.239,0],[0,.239],[0,-.239]]){
          const hits=stone(u,v)
          assert(!hits.length,JSON.stringify({level,x,y,u,v,hits}))
        }
        assert(stone(.447,0).length)
        if(pick(x,y).some(h=>h.surface===METAL))iron++
        foils++
      }
      for(let k=1;k<=2;k++)sample(screenAxis+sign*screenPitch*k,screenWaist(k))
      for(let k=1;k<=4;k++)sample(sign*(sideAxis+sideStep*(2.5-k)),sideWaist(k))
      // Full-depth wall and the one deeper recess behind the flower
      // rail. The closest rear surface must leave the stair uninhibited.
      const back=x=>pick(sign*x,33.788-wingDrop).filter(h=>h.depth<0)[0]?.depth
      assert(Math.abs(back(14.45)+.164)<.002)
      assert(Math.abs(back(13.10)+.473)<.003)
      assert(Math.abs(back(14.4942)+.164)<.002)
      assert(Math.abs(back(13.1378)+.473)<.003)
      for(let j=0;j<g.attributes.position.count;j++){
        const p=g.attributes.position
        if(sign*p.getX(j)>10.3&&p.getY(j)>34.9)assert(p.getZ(j)>-.559)
      }
    }
    assert.equal(foils,12)
    if(level===2)assert(iron>=8)
    // No thirteenth clover over the central grille.
    assert(!pick(screenAxis,screenWaist(0)).some(h=>h.surface!==METAL))
  }
  const {through,assembled}=checkGables(pick,level,meshes,templates)
  console.log({level,westArcadeTriangles:triangles,corbels,clear,foils,through,assembled,tiles:photographed.size})
}

// Three independent upper perforations, between the pointed arch and
// the cap of each of the 21 bays. The ends tuck behind piers, so test
// the front and rear clearance there locally. A separate assembly pass
// excludes only those six end bays, with no other clipping.
function checkGables(pick,level,meshes,templates){
  let through=0,assembled=0
  // The caller's original window check stops at y=45. Include any
  // higher pinnacles, returns and stairs too, from all template instances.
  const targets=[]
  for(const [name,{geometry,matrices}] of templates){
    if(name==='西面山花')continue
    if(!geometry.boundingBox)geometry.computeBoundingBox()
    for(const m of matrices){
      const a=geometry.boundingBox.clone().applyMatrix4(m)
      if(a.min.x>1.95||a.max.x< -4||a.max.y<35||a.min.y>56||a.min.z>18||a.max.z< -18)continue
      const obj=new Mesh(geometry,meshes[0].material)
      obj.matrixWorld.copy(m)
      obj.name=name
      targets.push(obj)
    }
  }
  const ray=new Raycaster(new Vector3(),new Vector3(1,0,0),0,5.95)
  for(const sign of [-1,0,1]){
    const n=sign?6:9
    for(let i=0;i<n;i++){
      const x=sign?sign*(sideAxis+sideStep*(2.5-i)):screenAxis+(i-4)*screenPitch
      const y=sign?sideWaist(i):screenWaist(Math.abs(i-4))
      const [tip,branch]=sign?[2.86,2.084]:[2.399,1.677]
      for(const [du,dv] of [[0,tip],[.211,branch],[-.211,branch]]){
        for(const reverse of [false,true]){
          const hits=pick(x+du,y+dv,reverse).filter(h=>h.surface!==METAL)
          assert(!hits.length,JSON.stringify({x,y,du,dv,reverse,level,hits}))
          through++
          if(i===0||i===n-1)continue
          ray.ray.origin.set(reverse?1.95:-4,y+dv,x+du)
          ray.ray.direction.set(reverse?-1:1,0,0)
          const hit=ray.intersectObjects(targets,false)[0]
          assert(!hit,JSON.stringify({x,y,du,dv,reverse,level,blocked:hit?.object.name}))
          assembled++
        }
      }
      // Solid web and its thickness between the three new openings.
      for(const [du,dv] of sign?[[0,2.409],[0,2.117]]:[[0,1.959],[0,1.663]]){
        const stone=pick(x+du,y+dv)
        for(const d of [.042,-.268]){
          assert(stone.some(p=>Math.abs(p.depth-d)<1e-4),JSON.stringify({x,y,du,dv,level,stone}))
        }
      }
    }
  }
  assert.equal(through,126)
  assert.equal(assembled,90)
  return {through,assembled}
}

// Recheck directly from the scene buffers with no network or live GPU.
const T=require('three')
const {buildSync}=require('esbuild')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'../../../..')
const data=path.join(root,'web/europe/prague')
const {outputFiles:[compiled]}=buildSync({stdin:{resolveDir:data,contents:`
  export {decode,survey} from './survey.js'
  export {professed,door,doorXY,grille,entryLevel,removeFacade,entryWalk,entryBlocked} from './cupola/professed.js'
  export {winterObstacle,january,januaryGroup} from './cupola/winter.js'
  export {terraceTop,terracePatrons,veranda} from './cupola/veranda.js'
  export {precinct,removePrecinct,precinctBlocked,inPortico} from './cupola/precinct.js'
  export {cutCourts,courtWalk,courtBlocked,S,N} from './cupola/courts.js'
  export {palaceFront} from './cupola/palace.js'
  export {trinity,squareLights,trinityBlocked} from './cupola/trinity.js'
  export {laneMesh,streetLevels} from './cupola/lanes.js'
  export {plate} from './cupola/horizon.js'
  export {bollards} from './cupola/passage.js'
  export {cupola} from './cupola/index.js'
  export {relief} from '../fabric/relief.js'
  export {ridgeCaps} from '../fabric/ridges.js'
  export {quadRoof} from './cupola/quad.js'
`},platform:'node',target:'es2022',format:'cjs',bundle:true,write:false,
  external:['three'],loader:{'.webp':'empty','.bin':'binary'}})
const mod={exports:{}}
Function('module','exports','require',compiled.text)(mod,mod.exports,require)
const {winterObstacle,january,januaryGroup,terraceTop,terracePatrons,veranda,cutCourts,courtWalk,courtBlocked,S,N,decode,survey,cupola,precinct,removePrecinct,precinctBlocked,inPortico,palaceFront,trinity,squareLights,trinityBlocked,streetLevels,laneMesh,plate,bollards,professed,door,doorXY,grille,entryLevel,removeFacade,entryWalk,entryBlocked,relief,ridgeCaps,quadRoof}=mod.exports
const {meshes,header}=decode(fs.readFileSync(path.join(data,'data/city.bin')))
meshes.surveyRelief=relief(header)
meshes.clayRidge=ridgeCaps(meshes.roofs,header)
const owner=header.features.findIndex(f=>f[0]==='75652')
assert(owner>=0)
streetLevels(meshes)
const cutsMade=cutCourts(meshes,header)
const cap=cupola(meshes,header)
const quad=quadRoof(meshes,header)

const streetRemoved=removePrecinct(meshes,header)
const upper=precinct(streetRemoved)
const removed=removeFacade(meshes,header)
const q=survey({...meshes,professedRoof:quad.survey,nicholasCrown:cap.survey},header,[],{pavingMask:false})
const house=professed(removed,q.walk)
const at=(u,d)=>door(u,0,d).filter((v,i)=>i!==1)
const {group}=house
const summary=group.userData.professed
assert.equal(summary.removed,11)
assert.equal(summary.westWindows,31)
assert.equal(summary.northWindows,65)
assert.equal(summary.eastWindows,39)
assert.equal(group.children.length,3)
for(const m of group.children){
  const g=m.geometry,p=g.attributes.position
  for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite))
  const V=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
  for(let i=0;i<g.index.array.length;i+=3){
    const [o,u,v]=V.map((q,j)=>q.fromBufferAttribute(p,g.index.array[i+j]))
    assert(u.sub(o).cross(v.sub(o)).lengthSq()>1e-14,'Degenerate triangle in '+m.name+' / '+i/3)
  }
}
group.updateMatrixWorld()
function ray(p,to,len){
  const aim=new T.Vector3(...to).sub(new T.Vector3(...p)).normalize()
  const hit=new T.Raycaster(new T.Vector3(...p),aim,.001,len)
  return hit.intersectObjects(group.children,true)[0]
}
let samples=0,ceiling=Infinity,covered=0
const land=(x,z)=>{
  if(entryBlocked(x,z))return null
  const level=entryWalk(x,z,q.walk)
  if(level!=null)return level
  if(q.lookup(x,z).y-q.walk(x,z)>1.09)return null
  return q.walk(x,z)
}
for(const original of [false,true]){
  q.setOriginal(original)
  for(let l=-9;l<=9;l++){
    const u=l/10
    let prev
    for(let i=0;i<=1240;i++){
      const d=8.4-i/65,[x,z]=at(u,d)
      const y=land(x,z),p=doorXY(x,z)
      assert(y!=null,'Blocked entrance '+[u,d])
      assert(Math.hypot(p[0]-u,p[1]-d)<.0000001)
      if(prev!=null)assert(Math.abs(y-prev)<.0176,'Step '+[u,d,y,prev])
      prev=y
      if(i%65===0&&l%3===0&&d<0){
        assert(q.lookup(x,z).id==='75652')
        assert(q.height(x,z)>38.93,'Roof missing over passage')
        covered++
      }
      samples++
    }
    assert.equal(land(...at(u,grille)),null)
  }
  for(const [u,d]of bollards){
    assert.equal(land(...at(u,d)),null)
  }
  for(const sign of [-1,1])for(const [u,d]of [[1.212,-3.26],[2.422,1.277],[1.643,1.474]]){
    assert.equal(land(...at(u*sign,d)),null)
  }
}
let error=0,rays=0
for(const u of [-.851,0,.851]){
  for(let i=0;i<28;i++){
    const d=-10.745+.389*i
    const a=door(u,entryLevel(d)+1.63,d)
    const floor=ray(a,door(u,0,d),2)
    const vault=ray(a,door(u,24,d),4)
    assert(floor&&vault,'Broken passage at '+[u,d])
    ceiling=Math.min(ceiling,vault.distance+1.63)
    error=Math.max(error,Math.abs(1.63-floor.distance))
    rays+=2
  }
  const a=door(u,14.716,2.5)
  const through=ray(a,door(u,15.244,-9.),12.7)
  assert(!through,'Unexpected obstruction '+through?.object.name)
}
assert(ceiling>2.65&&error<.032)
console.log({...summary,samples,rays,covered,ceiling,error})

// Registered 2023 IPR sectors. The atlas is guarded on all sides.
// A narrow fringe goes beyond the atlas and is clipped on the GPU.
{
  const {header,meshes}=decode(fs.readFileSync(path.join(data,'cupola/sightlines.bin')))
  let farFaces=0
  for(const [name,count] of [['eastline',107850],['southline',162526]]){
    const m=meshes[name],f=header.frusta[name]
    const p=plate(f),v=new T.Vector3()
    let fringe=0
    assert.equal(m.indices.length,count*3)
    assert(m.indices.every(i=>i>=0&&i<m.position.length/3))
    for(let i=0;i<m.position.length;i+=3){
      v.fromArray(m.position,i).applyMatrix4(p)
      assert(v.z>0&&Number.isFinite(v.x+v.y+v.z))
      if(Math.abs(v.x/v.z-.5)>.5||Math.abs(v.y/v.z-.5)>.5)fringe++
    }
    assert(fringe<m.position.length*.004)
    farFaces+=count
  }
  let paving=0,area=0
  for(const {geo} of laneMesh()){
    const p=geo.attributes.position.array
    assert(p.every(Number.isFinite))
    assert(geo.attributes.uv.array.every(Number.isFinite))
    for(let i=0;i<p.length;i+=9){
      area+=Math.abs((p[i+3]-p[i])*(p[i+8]-p[i+2])-(p[i+6]-p[i])*(p[i+5]-p[i+2]))*.5
    }
    paving+=p.length/9
  }
  assert(area>7970&&area<7973)
  console.log({farFaces,paving,area})
}
// Sample the six chains, walk in a complete circle on both ground modes,
// test all column materials and compare flight clearance to fresh raycasts.
{
  const col=trinity(q.walk)
  const meta=col.group.userData.trinity
  assert.equal(meta.ring,33)
  assert.equal(meta.chains,6)
  assert.equal(meta.figures,10)
  assert(meta.faces>160000)
  assert(meta.occlusion.applied>98000&&!meta.occlusion.missing.length)
  col.group.updateMatrixWorld(true)
  for(const {geometry:g} of col.group.children){
    for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite))
    assert(g.index.array.every(i=>i>=0&&i<g.attributes.position.count))
    const points=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
    for(let i=0;i<g.index.array.length;i+=3){
      const [o,u,v]=points.map((p,j)=>p.fromBufferAttribute(g.attributes.position,g.index.array[i+j]))
      assert(u.sub(o).cross(v.sub(o)).lengthSq()>1e-14,'Degenerate column triangle '+i/3)
    }
  }
  const pins=[[-2.357,5.192],[2.006,5.358],[4.882,.248],[2.595,-4.552],[-2.221,-4.77],[-4.911,-.134]]
  const x0=-647.16,z0=-199.91
  let steps=0,links=0,down=0,worst=0
  for(const original of [false,true]){
    q.setOriginal(original)
    for(let j=0;j<6;j++){
      const [u,v]=pins[j],[a,b]=pins[(j+1)%6]
      for(let i=0;i<101;i++){
        const x=x0+u+(a-u)*i/100,z=z0+v+(b-v)*i/100
        assert(trinityBlocked(x,z),'Unprotected chain section')
        links++
      }
    }
    for(const [x,z,h]of squareLights){
      assert(trinityBlocked(x,z))
      assert(!trinityBlocked(x+.66,z))
      assert(Math.abs(col.height(x,z)-q.walk(x,z)-h)<.0005)
    }
    for(let i=0;i<720;i++){
      const a=Math.PI*i/360
      for(const r of [1.9,4.08,6.37,6.98,7.57]){
        const x=x0+r*Math.cos(a),z=z0+r*Math.sin(a)
        if(r<5)assert(trinityBlocked(x,z))
        else {
          assert(!trinityBlocked(x,z)&&!entryBlocked(x,z))
          assert(q.lookup(x,z).y-q.walk(x,z)<1.09)
          assert(!Number.isFinite(col.height(x,z)))
        }
        steps++
      }
    }
  }
  function sample(x,z){
    const ray=new T.Raycaster(new T.Vector3(x,43,z),new T.Vector3(0,-1,0),0,29)
    const hit=ray.intersectObjects(col.group.children,true)[0]
    const y=col.height(x,z)
    assert.equal(!!hit,Number.isFinite(y),'Vertical coverage '+[x,z,y])
    if(hit)worst=Math.max(worst,Math.abs(hit.point.y-y))
    down++
  }
  for(let i=0;i<143;i++){
    const r=(.5+(i*59)%143)/143*4.15
    sample(x0+r*Math.cos(i*2.4),z0+r*Math.sin(i*2.4))
  }
  for(const [x,z] of squareLights)for(const d of [0,.04,.105,.17,.36,.51,.713])sample(x+d,z-.0152)
  assert(worst<.00051,'Vertical disagreement '+worst)
  console.log({...meta,links,steps,down,worst})
}

// 258/13 east front. The three arches stop at the measured rear wall.
{
  const house=upper.group,meta=house.userData.precinct
  assert.equal(meta.removed.eastRoof,23)
  assert.equal(meta.main.arcades,3)
  assert.deepEqual(meta.main.axes,[4,8,5,8,4])
  assert.deepEqual(meta.main.openings,[12,24,10,24,11])
  assert.equal(meta.main.roof.eyebrows,8)
  assert.equal(meta.main.roof.lights,11)
  assert.equal(meta.main.roof.stacks,4)
  assert(meta.occlusion.applied>140000&&!meta.occlusion.missing.length)
  house.updateMatrixWorld(true)
  for(const m of house.children){
    const g=m.geometry,position=g.attributes.position
    for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite))
    const V=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
    for(let i=0;i<g.index.array.length;i+=3){
      const [o,u,v]=V.map((q,j)=>q.fromBufferAttribute(position,g.index.array[i+j]))
      const a=u.sub(o).cross(v.sub(o)).lengthSq()
      assert(a>1e-14,'Degenerate triangle in '+m.name+' / '+i/3+' '+o.toArray())
    }
  }
  const hit=(x,y,z,d)=>new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(0,d,0),0,41)
    .intersectObjects(house.children,true)[0]
  let up=0,down=0,worst=0,steps=0,minimum=999
  for(const original of [false,true]){
    q.setOriginal(original)
    for(const u of [37.791,42.013,46.175]){
      for(let i=-8;i<=8;i++){
        let last=null,kerbs=0
        for(let j=0;j<=140;j++){
          const [x,,z]=palaceFront(u+.119*i,0,3.241-j*.029)
          const y=q.walk(x,z)
          assert(!precinctBlocked(x,z)&&!entryBlocked(x,z),'Arch blocked '+[u,i,j,x,z])
          assert(inPortico(x,z)||Math.max(q.lookup(x,z).y,upper.height(x,z))-y<1.09,'Approach '+[u,i,j])
          if(last!==null&&Math.abs(y-last)>=.041){
            // The continuous kerb crossed before reaching the stripe.
            assert(j>9&&j<31&&y-last>.167&&y-last<.176,'Unexpected paving step '+[i,j,y-last])
            kerbs++
          }
          if(!original&&i%4===0&&j%8===4&&j>=108){
            const p=hit(x,y+.419,z,1)
            assert(p&&p.point.y>y+2.027&&p.point.y<24.95,'Arch intrados '+[x,y,z,p?.point.y])
            minimum=Math.min(minimum,p.point.y-y)
            up++
          }
          last=y;steps++
        }
        assert.equal(kerbs,1)
        const [x,,z]=palaceFront(u+.119*i,0,-1.326)
        assert(precinctBlocked(x,z),'Rear door '+[u,i])
      }
    }
  }
  for(const u of [35.461,39.968,44.194,48.351]){
    const [x,,z]=palaceFront(u,0,.115)
    assert(precinctBlocked(x,z)&&!inPortico(x,z),'Pier '+[x,z])
  }
  for(let i=0;i<221;i++){
    const [x,,z]=palaceFront(.37+86.674*((i*53)%221)/221,0,.724-((i*31)%221)*.058)
    const p=hit(x,52,z,-1),h=upper.height(x,z)
    assert.equal(Boolean(p),Number.isFinite(h))
    if(p)worst=Math.max(worst,Math.abs(h-p.point.y))
    down++
  }
  assert(worst<.0005,'Palace flight height '+worst)
  console.log({...meta,up,down,steps,minimum,worst})
}

// The other three properties must retain their own survey feature ID
// even if the added roof or reveal wins over the previous surface.
for(const [f,u,d,id]of [[N,23.1,-.4,'74524'],[N,17.3,-.25,'74524'],[N,22.7,-10,'74524'],
    [S,33.639,-.62,'77121'],[S,14,-.61,'77194'],[S,9.67,-.5,'77194'],[S,24.2,-.78,'77121'],
    [palaceFront,39,-1,'75514']]){
  const [x,,z]=f(u,0,d),p={}
  assert(Number.isFinite(upper.height(x,z,p)))
  assert.equal(p.id,id)
}
// Both feet and the contact plane of the seated scans must be on
// timber. The winter cameras see the whole empty street instead.
{
  const patrons=terracePatrons(),open=veranda()
  open.group.updateMatrixWorld(true)
  assert.equal(patrons.length,10)
  const ray=new T.Raycaster()
  let count=0
  for(const a of patrons){
    const {x,z,y,yaw}=a
    for(const offset of [-.079,.079]){
      const px=x+.366*Math.sin(yaw)+offset*Math.cos(yaw),pz=z+.366*Math.cos(yaw)-offset*Math.sin(yaw)
      ray.set(new T.Vector3(px,y+.096,pz),new T.Vector3(0,-1,0))
      const hit=ray.intersectObjects(open.group.children,true)[0]
      assert(hit&&Math.abs(hit.point.y-y)<.001,'Foot missed the actual deck')
      count++
    }
    assert(terraceTop(x,z,'guest112')>y+2.16)
    for(const ref of ['trinity133','precinct132','guest134']){
      open.update({userData:{ridge:ref}})
      assert.equal(open.group.visible,false)
      assert(!Number.isFinite(terraceTop(x,z,ref)))
    }
    open.update({userData:{ridge:'guest111'}})
    assert(open.group.visible)
  }
  console.log({deckContacts:count,...open.group.userData.terrace})
}

// Test the exact triangles sent to the browser, including the diagonal.
// Each point must have the measured image coordinates of its own patch
// and a live height with the same registry owner.
{
  const {data,profiles,boxes}=require(path.join(root,'web/europe/prague/cupola/wing.json'))
  const p=upper.group.userData.precinct
  assert.deepEqual(p.removed.folds,[4,32,42,10,4,26,6,40,13,40])
  assert.deepEqual([p.facades.gables,p.facades.curved,p.facades.dormers],[3,2,4])
  assert.equal(boxes.length,7)
  const layer=upper.group.children.find(m=>m.name.endsWith(' · wing'))
  assert(layer)
  const {uv,position}=layer.geometry.attributes
  let vertices=0,hits=0,skipped=0,error=0,tex=0
  const chart=new Map()
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i)
    chart.set([x,position.getY(i),z].join('/'),i)
  }
  for(const [id,frame] of [['77194',S],['77121',S],['74524',N]]){
    let covered=0
    for(const row of data[id]){
      for(const [a,b,c] of row){
        const u=a*.001,d=c*.001,y=b*.001,[x,,z]=frame(u,y,d)
        const i=chart.get([x,y,z].map(Math.fround).join('/'))
        assert(i!==undefined,'Missing surveyed knot in '+id+' '+[u,y,d])
        const U=(u-(frame===S?3:9.5))*36+.5,V=(d+(frame===S?15.5:14.5))*36+(frame===S?16.5:626.5)
        tex=Math.max(tex,Math.abs(uv.getX(i)*1584-U),Math.abs(uv.getY(i)*1200-V))
        vertices++
      }
    }
    const grid=data[id]
    for(let i=1;i<grid.length;i++)for(let j=1;j<grid[i].length;j++){
      const a=grid[i-1][j-1],b=grid[i][j]
      for(const c of [grid[i][j-1],grid[i-1][j]]){
        const [u,y,d]=a.map((v,k)=>(v+b[k]+c[k])/3000)
        const [x,,z]=frame(u,y,d)
        const info={}
        const h=upper.height(x,z,info)
        if(!Number.isFinite(h)||info.id!==id)throw Error('Lost face '+[id,u,d,h,info.id])
        if(h-y>.001){skipped++;continue} // measured apertures, flues, rims
        hits++;covered++
        error=Math.max(error,Math.abs(y-h))
      }
    }
    assert(covered>data[id].length*data[id][0].length)
    for(const [u,d,y]of profiles[id]){
      const [x,,z]=frame(u,y,d-.109)
      const q=upper.height(x,z)
      assert(q>=y-.16&&q<=y+.271,'Missing hood or sill at '+[id,u,d,y,q])
    }
  }
  assert(hits>2600&&vertices>1600)
  assert(error<.000139&&tex<.000166)
  console.log({vertices,hits,skipped,error,tex})
}

// Ground and incident shadow remain unchanged on ordinary days. The
// 2010 roadside posts, both planters and six ploughed banks are physical
// for the three January views. Verify the flight and landing data too.
{
  const ice=januaryGroup(q.walk,null),samples=require(path.join(root,'web/europe/prague/cupola/winter.json'))
  assert(!ice.group.visible)
  ice.group.updateMatrixWorld(true)
  const count={}
  for(const m of ice.group.children){
    const g=m.geometry,p=g.attributes.position,I=g.index.array
    count[m.name]=I.length/3
    assert(p.array.every(Number.isFinite))
    const V=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
    for(let i=0;i<I.length;i+=3){
      const [a,b,c]=V.map((v,j)=>v.fromBufferAttribute(p,I[i+j]))
      assert(b.sub(a).cross(c.sub(a)).lengthSq()>1e-14)
    }
  }
  const probes=[[-631.879,-184.53],[-627.851,-179.56],[-631.88,-190.06],[-644.38,-225.37],
    [-643.85,-217.34],[-641.23,-209.169],[-633.643,-183.752],[-632.055,-180.71],
    ...samples.map(([x,y,z])=>[x,z])]
  let worst=0
  for(const [i,[x,z]]of probes.entries()){
    const ray=new T.Raycaster(new T.Vector3(x,51,z),new T.Vector3(0,-1,0))
    const first=ray.intersectObjects(ice.group.children,true)[0]?.point.y
    assert(first>q.walk(x,z)+.187,'No raised bank or pole '+[i,first])
    for(const k of ['trinity133','guest134','precinct132']){
      assert(january(k))
      assert(winterObstacle(x,z,k,.147,q.walk)>0)
      const target=winterObstacle(x,z,k,0,q.walk)
      if(i<6)worst=Math.max(worst,Math.abs(target-first))
    }
    for(const ref of ['guest111','prof1','guest112','trinity149',undefined]){
      assert(!january(ref)&&winterObstacle(x,z,ref,.147,q.walk)===-Infinity)
    }
  }
  assert(worst<.044)
  console.log({count,clumps:probes.length,worst})
}

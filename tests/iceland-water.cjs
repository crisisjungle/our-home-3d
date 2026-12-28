/* Offline checks of the actual river, waterfall and basalt meshes. These
 * cover the geometry before GPU wave displacement, not a rendered image.
 * Run from the project root with node tests/iceland-water.cjs. */
const {buildSync}=require('esbuild')
const path=require('node:path')
const assert=require('node:assert/strict')
const entry=`
  export {createGround} from './ground.js'
  export {makeFalls,riverHeight} from './falls.js'
  export {spillFace} from './falls-rock.js'
  export {Scene,Raycaster,Vector3,BufferGeometry,Mesh} from 'three'
`
const bundle=buildSync({stdin:{contents:entry,resolveDir:path.resolve(__dirname,'../web/iceland')},
  format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {createGround,makeFalls,riverHeight,spillFace,Scene,Raycaster,Vector3,BufferGeometry,Mesh}=js.exports
const terrain=createGround(),scene=new Scene()
const elbow=[[6.1,13.6],[9.2,18.35],[13.4,23.3],[23.76,12.45]]
const initial=elbow.map(([e,n])=>riverHeight(e,n))
const discharge=makeFalls(scene,{},terrain)
assert.deepEqual(initial,elbow.map(([e,n])=>riverHeight(e,n)),'Bank floor changed on first render')
for(const m of scene.children){
  const {attributes,index}=m.geometry
  for(const [key,a] of Object.entries(attributes)){
    assert.equal(a.count,attributes.position.count,m.name+' '+key+' count')
    assert(a.array.every(Number.isFinite),m.name+' '+key+' has non-finite values')
  }
  if(index)assert(index.array.every(i=>i<attributes.position.count),m.name+' bad index')
}
const mesh=name=>scene.children.find(m=>m.name.includes(name))
const river=mesh('回流').geometry,falls=mesh('两级').geometry
const stone=mesh('河床'),film=mesh('贴石').geometry.attributes
require('./iceland-moss.cjs')(stone.geometry)
const coords=(p,i)=>[p.getX(i),p.getY(i),p.getZ(i)]

// The river grid runs west to east. Each end vertex is followed by a
// jump back west or across the channel when a new reach begins.
const edges=new Map(),{position,flow}=river.attributes
// Appended vertices on opposite sides of the plunge pool can be over
// 15 m apart in the buffer. Only the original rows end at the two lips.
const {channelVertices}=river.userData
assert(channelVertices>0&&channelVertices<position.count,'Missing impact refinement')
for(let i=0;i<channelVertices-1;i++){
  if(position.getX(i+1)-position.getX(i)<25&&Math.abs(position.getZ(i+1)-position.getZ(i))<5)continue
  const e=-position.getX(i)
  if(e> -8&&e<60)edges.set(coords(position,i).join(),coords(flow,i))
}
const boundary=edges.size
assert(boundary>100,'Missing river edges')
const face=falls.attributes
const emitted=new Set(falls.index.array)
let lips=0,worstJump=0
for(const i of emitted){
  // Compare the last immersed cell with the first in air, using the same
  // material clock as the shader. Check both main overfalls and the
  // narrow stream leaving the sloping crown. Exclude the rear skin.
  const n=face.uv.getY(i),e=-face.position.getX(i)
  if(face.uv.getX(i)===0&&face.inlet.getY(i)>0&&emitted.has(i+1)&&
     face.flow.getY(i+1)>0&&face.uv.getX(i-1)<0&&(e<12||n>9||face.inlet.getW(i)<0&&n>3)){
    const v=(j,k)=>(face.position.getX(j)-face.position.getX(k))/(face.uv.getX(k)-face.uv.getX(j))
    const before=v(i-1,i),after=v(i,i+1)
    assert(before>0&&after>0,'Water must travel downstream at the lip')
    worstJump=Math.max(worstJump,Math.abs(before/after-1))
    lips++
  }
  if(face.inlet.getX(i)!==0)continue
  const key=coords(face.position,i).join()
  if(!edges.has(key))continue
  const a=face.inlet
  assert.deepEqual([a.getY(i),a.getZ(i),a.getW(i)],edges.get(key),'Water velocity jumps at '+key)
  edges.delete(key)
}
assert.equal(edges.size,0,'The approach and waterfall must share every river edge position')
assert(lips>200&&worstJump<.23,'Missing streamlines or a jump in speed at the lip')

// The north outlet widens as it clears the rock. In #36 and #76 there
// is still dark basalt between the southern plumes well below the tooth.
// A small secondary film breaks up between the two independent jets.
const north=[],southern=[],middle=[]
for(const i of emitted){
  if(face.uv.getX(i)!==0||face.uv.getX(i-1)>=0||face.inlet.getY(i)<=0||
    !emitted.has(i+1)||face.flow.getY(i+1)<=0||-face.position.getX(i)>=12)continue
  let j=i+1
  while(j<face.flow.count&&face.flow.getY(j)>0&&face.flow.getY(j)<.999)j++
  assert(j<face.flow.count&&face.flow.getY(j)>=.999,'Incomplete free jet')
  for(let k=i;k<j;k++){
    const p=face.position
    if(p.getY(k)<10.86)break
    assert(p.getY(k)>=terrain.elevation(-p.getX(k),p.getZ(k))-.015,
      'Free upper jet enters terrain at station '+face.uv.getY(i))
  }
  const start=face.position.getZ(i),end=face.position.getZ(Math.round(i+.82*(j-i)))
  const arm=start>4?north:start< -8.1?southern:middle
  arm.push([start,end])
}
assert(north.length>20&&southern.length>20&&middle.length>20,'Missing upper branches')
const breadth=(arr,k)=>Math.max(...arr.map(a=>a[k]))-Math.min(...arr.map(a=>a[k]))
const gap=k=>Math.min(...middle.map(a=>a[k]))-Math.max(...southern.map(a=>a[k]))
const fan=breadth(north,1)/breadth(north,0)
assert(fan>1.03&&fan<1.7,'North branch pinches or overruns the basin')
assert(gap(0)>1.5&&gap(0)<2.51&&gap(1)>1.48&&gap(1)<3.85,
  'Expected two separate plumes below the southern rock')
assert(southern.every(([,n])=>n< -11.1&&n> -12.91)&&breadth(southern,1)>.31,
  'The southern plume leaves its measured plunge zone')
const between=[]
for(let i=0;i<film.position.count;i++){
  if(Math.abs(film.inlet.getW(i)+.16)>.001||film.flow.getY(i)<.999)continue
  const n=film.position.getZ(i)
  if(n> -10.1&&n< -8.58)between.push(film.position.getY(i))
}
assert(between.length>20&&between.every(h=>h<10.8&&h>10.4),
  'The thin central film must continue below the waterline')

// UV.x of the river holds the transported mean air concentration.
// Sample both impacts, then follow the turning channel beneath the bar.
const air=river.attributes.uv
function meanAir(e,n){
  let sum=0,count=0
  for(let i=0;i<position.count;i++){
    if(position.getY(i)>11.5||(position.getX(i)+e)**2+(position.getZ(i)-n)**2>1.1)continue
    const a=air.getX(i)
    assert(a>=0&&a<=1,'Unbounded aeration')
    sum+=a;count++
  }
  assert(count>8,'Missing foam cross-section')
  return sum/count
}
const transects=[[4.83,-4.1],[9.61,-5.31],[13.4,-6.71],[17.2,-8.67],[23,-11.1]]
const airTrail=transects.map(p=>meanAir(...p))
assert(meanAir(10.2,6.27)>.4&&airTrail[0]>.54,'Dry impact')
assert(airTrail[3]>.04&&airTrail[4]<.07&&airTrail.every((v,i)=>!i||v<airTrail[i-1]),
  'Bubbles must turn into the channel and disperse before the next rapid')


// The lower cascade lands twice. Extract just the receiving water on
// the sloping bench, then cast the last segments of each arriving jet.
// The bed and the water fall away rapidly along the northern shoulder,
// so checking only the nominal height misses hanging edges there.
const shelfGeometry=new BufferGeometry().setAttribute('position',face.position)
const shelfIndices=[]
const sill=i=>face.position.getX(i)<-50&&face.position.getY(i)>4&&
  face.position.getY(i)<7&&face.flow.getY(i)===0&&face.inlet.getY(i)>0
for(let i=0;i<falls.index.count;i+=3){
  const a=falls.index.getX(i),b=falls.index.getX(i+1),c=falls.index.getX(i+2)
  if(sill(a)&&sill(b)&&sill(c))shelfIndices.push(a,b,c)
}
const terrace=new Mesh(shelfGeometry.setIndex(shelfIndices),mesh('两级').material)
const trace=new Raycaster(),first=new Vector3(),next=new Vector3()
// Some overhangs project far beyond the elevation map. Index actual
// basalt triangles by metre so a segment can be checked from either side.
function exposedRocks(){
  const {attributes:{position:p},index}=stone.geometry
  const cells=new Map(),key=(x,z)=>x*100+z
  const v=i=>new Vector3().fromBufferAttribute(p,index.getX(i))
  for(let i=0;i<index.count;i+=3){
    const a=v(i),b=v(i+1),c=v(i+2)
    if(Math.max(a.x,b.x,c.x)<-66||Math.min(a.x,b.x,c.x)>-54||Math.max(a.y,b.y,c.y)<2)continue
    const tri=[a,b,c]
    for(let x=Math.floor(Math.min(a.x,b.x,c.x));x<=Math.max(a.x,b.x,c.x);x++){
      for(let z=Math.floor(Math.min(a.z,b.z,c.z));z<=Math.max(a.z,b.z,c.z);z++){
        const id=key(x,z)
        if(!cells.has(id))cells.set(id,[])
        cells.get(id).push(tri)
      }
    }
  }
  const hit=new Vector3(),ray=trace.ray
  function crown(e,n){
    ray.origin.set(-e,15,n);ray.direction.set(0,-1,0)
    let y=-Infinity
    for(const [a,b,c] of cells.get(key(Math.floor(-e),Math.floor(n)))||[]){
      if(ray.intersectTriangle(a,b,c,false,hit))y=Math.max(y,hit.y)
    }
    return y
  }
  function entersRock(p,i){
    first.fromBufferAttribute(p,i);next.fromBufferAttribute(p,i+1)
    const length=first.distanceTo(next)
    ray.origin.copy(first);ray.direction.subVectors(next,first).normalize()
    for(let x=Math.floor(Math.min(first.x,next.x));x<=Math.max(first.x,next.x);x++){
      for(let z=Math.floor(Math.min(first.z,next.z));z<=Math.max(first.z,next.z);z++){
        for(const [a,b,c] of cells.get(key(x,z))||[]){
          if(Math.min(a.y,b.y,c.y)>first.y||Math.max(a.y,b.y,c.y)<next.y)continue
          if(ray.intersectTriangle(a,b,c,false,hit)&&first.distanceTo(hit)<length)return true
        }
      }
    }
    return false
  }
  return {entersRock,crown}
}
const {entersRock,crown}=exposedRocks()
const outgoing=[],broad=[],forks=[[],[]],wing=[]
let arrivals=0,lowerLanes=0,rivulets=0,crownSamples=0
for(const sheet of [mesh('两级'),mesh('贴石')]){
  const {position:p,flow:f,uv:t,inlet}=sheet.geometry.attributes
  const indices=sheet.geometry===falls?emitted:new Set(sheet.geometry.index.array)
  for(const i of indices){
    if(-p.getX(i)<49||t.getX(i)!==0||t.getX(i-1)>=0||inlet.getY(i)<=0||
      !indices.has(i+1)||f.getY(i+1)<=0)continue
    let j=i+1
    while(j<f.count&&f.getY(j)>0&&f.getY(j)<.999)j++
    assert(j<f.count&&f.getY(j)>=.999,'Incomplete lower jet')
    lowerLanes++
    // As the narrow arm turns over the green shoulder, its launch
    // position diverges from its original station in the river.
    const station=t.getY(i)
    const head=sheet.geometry===falls&&p.getY(i)>7
    const thin=head&&station>=4.06&&station<=4.68
    const wide=head&&station>=5.02&&station<=6.56
    if(wide){
      const mid=i+Math.round(.69*(j-i))
      wing.push([station,p.getZ(mid)])
      for(let k=i+1;k<=j;k++)
        assert(p.getX(k)<p.getX(k-1)&&t.getX(k)>t.getX(k-1),'Wider arm reverses in flight')
    }
    if(thin){
      assert(p.getZ(i)>3.26&&p.getZ(i)<3.85,'Thin arm left the shoulder')
      // The surveyed shoulder overhangs the terrain. Probe the actual
      // basalt, stopping 14 cm short of the lip where the bed rolls away.
      // The bend shallows over an outcrop between the two straighter runs.
      for(let k=i-1;k>=0&&t.getY(k)===station&&-p.getX(k)>56;k--){
        assert(t.getX(k+1)>t.getX(k),'Water reverses on the crown')
        const e=-p.getX(k)
        if(-p.getX(i)-e<.14)continue
        const depth=p.getY(k)-crown(e,p.getZ(k))
        assert(depth>0&&depth<.58,'Missing or exposed bed inside the turn')
        if(e>56.4&&e<57.55)continue
        const gap=depth-(e<=56.4?.38:.45)
        assert(gap>-.08&&gap<.13,'Unsupported feeder above the green shoulder')
        crownSamples++
      }
    }
    for(let k=i+1;k<j;k++){
      if(f.getY(k)<=.2||f.getY(k)>=.925)continue
      if(f.getY(k+1)<.925)assert(!entersRock(p,k),'Lower branch crosses a rock at station '+station)
      assert(p.getY(k)>=terrain.elevation(-p.getX(k),p.getZ(k))-.015,
        'Lower branch inside terrain at station '+t.getY(i))
    }
    const n=p.getZ(i)
    if(sheet.geometry===falls&&p.getY(i)>7&&n<7){
      let touched=false
      for(let k=j-1;k>=i&&f.getY(k)>.69&&!touched;k--){
        first.fromBufferAttribute(p,k)
        next.fromBufferAttribute(p,k+1)
        trace.far=first.distanceTo(next)+1e-5
        trace.set(first,next.sub(first).normalize())
        const hit=trace.intersectObject(terrace,false)[0]
        touched=!!hit
        if(touched&&(thin||wide))forks[thin?0:1].push([-hit.point.x,hit.point.z])
      }
      assert(touched,'Jet misses the sloping shelf at station '+t.getY(i))
      arrivals++
    }else{
      assert(p.getY(j)<2.14,'A lower jet stops above the pool')
      if(p.getY(i)<7)outgoing.push([n,p.getZ(j),-p.getX(i),p.getY(i)])
      else if(sheet.geometry===falls){
        // Resolve the real crossing of the pool, above the buried final row.
        let k=j
        while(k>i&&p.getY(k-1)<2.29)k--
        assert(k>i,'Missing crossing of the north plunge')
        const a=(2.29-p.getY(k-1))/(p.getY(k)-p.getY(k-1))
        const hit=first.fromBufferAttribute(p,k-1).lerp(next.fromBufferAttribute(p,k),a)
        const mid=i+Math.round(.5*(j-i))
        broad.push([n,hit.z,-hit.x,p.getZ(mid),-p.getX(i)])
      }
      else rivulets++
    }
  }
}
assert(arrivals>72&&outgoing.length>80&&rivulets>25,'Missing lower forks')
assert(crownSamples>75,'Missing water on the shoulder')
const far=outgoing.reduce((a,b)=>a[0]>b[0]?a:b)
assert(far[1]>6.2&&far[1]<7.5,'The second fall must fan across the toe of the wet wall')
const west=outgoing.reduce((a,b)=>a[0]<b[0]?a:b)
assert(Math.abs(west[0]+1.96)<.32&&Math.abs(west[2]-61.96)<.4&&Math.abs(west[3]-5.84)<.29,
  'Second lip shifted outside the joint three-view estimate')
assert(breadth(broad,0)>4&&breadth(broad,1)>3.92,'North curtain has narrowed')
// The three east-bank views constrain the lip more tightly than they
// constrain the moving water. The lower half swings to the north.
const mean=(samples,key)=>samples.reduce((sum,p)=>sum+p[key],0)/samples.length
const drift=mean(broad,1)-mean(broad,0),early=mean(broad,3)-mean(broad,0)
assert(Math.abs(mean(broad,4)-60.72)<.45&&Math.abs(mean(broad,0)-11.88)<.42,
  'Lower north lip moved with the impact')
assert(drift>.39&&drift<1.1&&Math.abs(early)<.42*drift,'Lower north curtain lost its arc')
// The broad arm fans out over the rock, then converges onto the shelf.
// Material lanes should remain in order, with no folds hiding the stone.
wing.sort((a,b)=>a[0]-b[0])
assert(breadth(wing,0)>1.4&&breadth(wing,1)>1.68&&breadth(wing,1)<2.11&&
  wing.every((p,i)=>!i||p[1]>wing[i-1][1]),'Lost the open fan over the middle shelf')
// Each branch should enter its own roller, measured at the intersection
// with the sloping bench rather than the buried end of the jet.
const separation=mean(forks[1],1)-mean(forks[0],1)
const rollers=[[60.09,2.38],[60.52,4.59]]
assert(forks.every((arm,i)=>arm.length>8&&Math.hypot(mean(arm,0)-rollers[i][0],mean(arm,1)-rollers[i][1])<.28)&&
  separation>1.84&&separation<2.57,'Middle branches must land on opposite sides of the green shoulder')
const mist=mesh('水雾').geometry.attributes.position
const plume=[]
for(let i=0;i<mist.count;i++){
  if(mist.getY(i)<3&&mist.getZ(i)>9)plume.push([-mist.getX(i),mist.getZ(i)])
}
assert(plume.length>200&&Math.abs(mean(plume,1)-mean(broad,1))<.14&&
  Math.abs(mean(plume,0)-mean(broad,2)-.29)<.14,'Spray has drifted away from the curtain')
const fringe=mesh('水帘边缘')
assert(fringe.material.transparent&&!fringe.material.depthWrite&&
  fringe.geometry.attributes.position===face.position,'The translucent skirt must reuse the moving surface')
const mistIndices=fringe.geometry.index.array
assert(mistIndices.some(i=>face.position.getX(i)<-47)&&mistIndices.some(i=>face.position.getX(i)>-17),
  'Both drops need a translucent spray pass')
for(let i=0;i<mistIndices.length;i+=3){
  const a=mistIndices[i],b=mistIndices[i+1],c=mistIndices[i+2]
  const crown=[a,b,c].some(i=>face.position.getX(i)<-50&&face.inlet.getW(i)<0&&face.inlet.getW(i)>-.1)
  const thinLip=face.position.getX(a)>-8&&face.uv.getY(a)<-9.28&&
    Math.max(face.uv.getX(a),face.uv.getX(b),face.uv.getX(c))>-.47
  assert(crown||thinLip||face.position.getY(a)<7||face.flow.getY(a)+face.flow.getY(b)+face.flow.getY(c)>0,
    'The opaque approach must not be drawn twice')
}
// Start the northern transect just downstream of the actual impact.
const spillE=mean(broad,2)+.29,spillN=mean(broad,1)
const wake=[[64,2],[67,2],[72,2],[spillE,spillN],[spillE+3,spillN],[spillE+7,spillN]].map(p=>meanAir(...p))
for(const i of [0,3]){
  assert(wake[i]>.63&&wake[i+1]>.14&&wake[i+2]<.14&&wake[i]>wake[i+1]&&wake[i+1]>wake[i+2],
    'Lower impact foam should spread and decay')
}

// Connected basalt components in the two observed upper outlets.
// Every visible crest stone needs a contact below the ground surface.
// Checking top vertices alone would miss rocks perched over an empty bed.
function groundedCrests(){
  const {attributes:{position:p},index}=stone.geometry
  const ids=Uint32Array.from({length:p.count},(_,i)=>i)
  function root(i){
    while(i!==ids[i]){
      ids[i]=ids[ids[i]]
      i=ids[i]
    }
    return i
  }
  const ix=index.array
  for(let i=0;i<ix.length;i+=3){
    const a=root(ix[i]),b=root(ix[i+1]),c=root(ix[i+2])
    ids[a]=ids[b]=c
  }
  const visible=new Set(),anchored=new Set()
  for(let i=0;i<p.count;i++){
    const e=-p.getX(i),n=p.getZ(i),y=p.getY(i)
    if(e< -6||e>9||n< -11.5||n>10)continue
    const id=root(i)
    if(e> -3&&e<7.5&&n> -9.5&&n<8.4&&y>19.32)visible.add(id)
    if(!anchored.has(id)&&y<terrain.elevation(e,n)+.005)anchored.add(id)
  }
  for(const id of visible)assert(anchored.has(id),'Unsupported crest block '+id)
  return visible.size
}
const crestBlocks=groundedCrests()
assert(crestBlocks>25,'Missing upper crest geometry')


// The dry hollow along OSM way 518422992 lies below the upstream
// water level. Cast through the path centre and both handrail lines.
const {roads}=require('../web/iceland/map.json')
const [,width,[,[e0,n0],[e1,n1]]]=roads.find(([id])=>id===518422992)
const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
const water=[mesh('回流'),mesh('两级')]
// The basalt rib at the elbow is submerged on the 2021 orthophoto.
for(const e of [25.08,25.27,25.46])for(const n of [-10.72,-10.47,-10.22]){
  ray.ray.origin.set(-e,12,n)
  const stream=ray.intersectObject(water[0],false)[0]
  const rock=ray.intersectObject(stone,false)[0]
  assert(rock&&stream&&stream.point.y-rock.point.y>.09,'Exposed corner in the shallow elbow')
}
// Trace beneath the shore. The tilted pool must continue under the bank
// and remain below the conservative surface used for the flying house.
const {south}=require('../scripts/iceland/reconstruction/river-edge.json')
const cove=south.filter(([e])=>e>67&&e<85)
assert(cove.length>=6,'Missing surveyed bank')
for(const [e,n] of cove){
  ray.ray.origin.set(-e,8,n-.75)
  const hit=ray.intersectObject(water[0],false)[0]
  assert(hit&&terrain.elevation(e,n-.75)>hit.point.y,'Exposed south edge of lower pool')
  assert(riverHeight(e,n-.75)>=hit.point.y,'Water clearance misses the cove')
}
// The mapped outline is the top of the cliff. There must still be
// water below the overhang. On the opposite reach, the high north bank
// must bury the outer edge of the approach to the upper fall.
for(const [e,n] of [[58.65,16.55],[60.5,18.25],[62.4,20.7],[64.43,20.7]]){
  ray.ray.origin.set(-e,5,n)
  const hit=ray.intersectObject(water[0],false)[0]
  assert(hit&&hit.point.y>2.19&&riverHeight(e,n)>=hit.point.y,'Dry gap under the north cliff')
}
for(const [e,n] of [[1.75,7.93],[2.44,7.96],[3.23,8.02],[4.05,8.18]]){
  ray.ray.origin.set(-e,24,n)
  const stream=ray.intersectObjects(water,false)[0],bank=ray.intersectObject(stone,false)[0]
  assert(stream&&bank&&bank.point.y>stream.point.y,'Suspended edge above upper pool')
}

// Compare the optically projected bed to actual submerged triangles, with
// a half-texel offset and half a height quantization interval of tolerance.
const {width:mapW,height:mapH,data}=water[0].material.uniforms.bedMap.value.image
let immersed=0
for(let j=Math.round(mapH*.46);j<mapH*.76&&immersed<12;j+=3){
  for(let i=Math.round(mapW*.7);i<mapW*.8&&immersed<12;i+=4){
    const k=4*(j*mapW+i),h=data[k]/9-1
    if(!data[k+2]||h>2.12)continue
    const e=(i+.5)*128/mapW-24,n=(j+.5)*96/mapH-46
    ray.ray.origin.set(-e,24,n)
    const bed=ray.intersectObject(stone,false)[0]
    assert(bed&&Math.abs(bed.point.y-h)<.056,'Submerged stone does not match projected depth')
    immersed++
  }
}
assert.equal(immersed,12,'Too few underwater clasts')

// At the rock contact the wave grid is locally finer. New edges must
// have exactly two incident faces, including across the resolution change.
const incident=new Map(),near=[]
let longestEdge=0
for(let i=0;i<position.count;i++)
  near.push(Math.abs(position.getX(i)+7.63)<3.37&&Math.abs(position.getZ(i)-5.34)<3.37&&position.getY(i)<11)
const poolFaces=river.index.array
for(let i=0;i<poolFaces.length;i+=3){
  for(let j=0;j<3;j++){
    const a=poolFaces[i+j],b=poolFaces[i+(j+1)%3]
    if(!near[a]||!near[b])continue
    const key=Math.min(a,b)*position.count+Math.max(a,b)
    incident.set(key,(incident.get(key)||0)+1)
    const dx=position.getX(a)-position.getX(b),dz=position.getZ(a)-position.getZ(b)
    longestEdge=Math.max(longestEdge,Math.hypot(dx,dz,position.getY(a)-position.getY(b)))
  }
}
assert(longestEdge<.21,'Coarse triangles in the boil behind the upper stones')
assert(incident.size>1700&&[...incident.values()].every(n=>n===2),'Gap in the moving water around the impact')

// Speeds are estimates. Guard the distinction between the broad pool,
// confined channel and turbulent water below the lower fall.
function current(e,n){
  const rates=[]
  for(let i=0;i<position.count;i++){
    const x=-position.getX(i),z=position.getZ(i)
    if((x-e)**2+(z-n)**2>1.34**2||position.getY(i)<=terrain.elevation(x,z))continue
    rates.push(Math.hypot(flow.getX(i),flow.getY(i)))
  }
  assert(rates.length>15,'No wet cross section at '+e+', '+n)
  return rates.sort((a,b)=>a-b)[Math.floor(rates.length*.5)]
}
const calm=current(72,13),rapid=current(43,1.5),plunge=current(62,12.5)
assert(calm>.1&&calm<.8&&Math.min(rapid,plunge)>2.2*calm,'Missing slow water or rapids')

for(let j=0;j<5;j++)for(const offset of [-.5,0,.5]){
  const dx=e1-e0,dn=n1-n0,t=.13+.077*j,s=offset*width/Math.hypot(dx,dn)
  const e=e0+t*dx+s*dn,n=n0+t*dn-s*dx
  ray.ray.origin.set(-e,15,n)
  const first=ray.intersectObjects(water,false)[0]
  assert(!first||first.point.y<terrain.elevation(e,n)-.2,'Flooded path at '+e+', '+n)
}

// Build a small spatial index for the clasts, independent of the flow
// grid. Check flight clearance even where the cove overlaps the bend.
function washRock(){
  const {attributes:{position:p,weather},index}=stone.geometry
  const cells=new Map(),slot=x=>Math.floor(10*x),key=(x,z)=>x*256+z
  let visible=0
  for(let i=0;i<p.count;i++){
    const e=-p.getX(i),h=p.getY(i),n=p.getZ(i)
    if(e<7.4||e>16.43||n<3.42||n>7.8||h<10.86||weather.getZ(i)>-11)continue
    visible++
    assert(Math.max(terrain.elevation(e,n),riverHeight(e,n))>h,'Flight clips the pool clasts')
  }
  assert(visible>5000,'Missing the exposed pool stones')
  const vertex=j=>new Vector3().fromBufferAttribute(p,index.getX(j))
  for(let j=0;j<index.count;j+=3){
    const i=index.getX(j)
    if(p.getX(i)>-4.9||p.getX(i)<-11||p.getZ(i)<2||p.getZ(i)>8)continue
    const a=vertex(j),b=vertex(j+1),c=vertex(j+2),face=[a,b,c]
    if(Math.max(a.y,b.y,c.y)<10.85)continue
    for(let x=slot(Math.min(a.x,b.x,c.x));x<=slot(Math.max(a.x,b.x,c.x));x++){
      for(let z=slot(Math.min(a.z,b.z,c.z));z<=slot(Math.max(a.z,b.z,c.z));z++){
        const id=key(x,z)
        if(!cells.has(id))cells.set(id,[])
        cells.get(id).push(face)
      }
    }
  }
  const hit=new Vector3(),down=new Raycaster(new Vector3(0,14,0),new Vector3(0,-1,0)).ray
  return (x,y,z)=>{
    let top=-Infinity
    down.origin.set(x,14,z)
    for(const [a,b,c] of cells.get(key(slot(x),slot(z)))||[]){
      if(down.intersectTriangle(a,b,c,false,hit))top=Math.max(top,hit.y)
    }
    return y-top
  }
}
const rockGap=washRock(),wetClasts=[0,0]
function checkWash(x,y,z){
  const gap=rockGap(x,y,z)
  assert(gap>0&&gap<.046,'Wash missed the small clast')
  return gap
}
const southRun=(feed,i)=>feed.getY(i)===3&&Math.abs(feed.getW(i)+.95)<.001
// Optional readback from the matching preview. The ordinary test stays
// offline and does not need a browser or any precomputed files.
if(process.env.ICELAND_WASH_GPU){
  const {verify}=require('../scripts/iceland/reconstruction/wash32/contacts.cjs')
  console.log('Wash after vertex displacement',verify(process.env.ICELAND_WASH_GPU,checkWash))
}
{
  // Test the triangle centre and all edge midpoints. A film can
  // clear the sampled vertices yet cut through a sharp shoulder.
  const index=mesh('贴石').geometry.index,p=film.position
  const weights=[[.5,.5,0],[0,.5,.5],[.5,0,.5],[1/3,1/3,1/3]]
  let close=0
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    const south=southRun(film.inlet,a)
    if(p.getX(a)<-11||(!south&&film.inlet.getW(a)>-1.3)||Math.max(p.getY(a),p.getY(b),p.getY(c))<=10.92)continue
    for(const [u,v,w] of weights){
      const at=j=>u*p.getComponent(a,j)+v*p.getComponent(b,j)+w*p.getComponent(c,j)
      if(at(1)<=10.92)continue
      if(south){
        // A thin film touches the second shoulder then leaves it.
        // The free end has no upper bound on its gap to the stone.
        const gap=rockGap(at(0),at(1),at(2))
        assert(gap>.006,'South runoff cuts through the upper stone')
        if(gap<.055)close++
      }else checkWash(at(0),at(1),at(2))
    }
  }
  assert(close>100,'South runoff failed to skim the upper stone')
}

// Each lane ends just before the elapsed-time coordinate starts over.
// Estimate acceleration from the two halves of a drop, then test the
// final point against the rendered rock triangles, independently of
// the grid used by the water solver.
let hits=0,submerged=0,clastSamples=0
const contactPatch=[],drains=[],wash=[]
const time=i=>film.uv.getX(i),level=i=>film.position.getY(i)
const courses=new Map()
let start=0
let upperFilm=0
while(upperFilm<film.position.count&&film.position.getX(upperFilm)> -42)upperFilm++
assert(upperFilm>0&&upperFilm<film.position.count,'Missing either rock film')
for(let i=1;i<upperFilm;i++){
  if(i+1<upperFilm&&time(i+1)>time(i)&&film.inlet.getY(i)===film.inlet.getY(i+1))continue
  if(film.inlet.getW(i)<-1.3){
    const mid=Math.round((start+i)/2)
    for(let k=start;k<=i;k++){
      const [x,y,z]=coords(film.position,k)
      if(k>start){
        const delta=coords(film.position,k-1).map((v,j)=>v-[x,y,z][j])
        assert(time(k)>time(k-1)&&z<film.position.getZ(k-1)&&Math.hypot(...delta)<.12,
          'Discontinuous wash over the small clasts')
      }
      if(y<=10.92)continue
      checkWash(x,y,z)
      wetClasts[x> -8.5?0:1]++
      if(k===mid)clastSamples++
    }

    start=i+1
    continue
  }
  if(film.inlet.getW(i)<-1){
    assert(time(start)>0&&time(i)>time(start),'Missing radial travel after impact')
    const [x,y,z]=coords(film.position,i)
    ray.ray.origin.set(x,14,z)
    const rock=ray.intersectObject(stone,false)[0]
    assert(rock&&y>rock.point.y&&y-rock.point.y<.054,'Impact foam left the rock')
    wash.push([-x,z,y])
    start=i+1
    continue
  }
  const id=film.inlet.getY(i)
  const branch=courses.get(id)||{low:Infinity,high:-Infinity}
  branch.low=Math.min(branch.low,film.uv.getY(start))
  branch.high=Math.max(branch.high,film.uv.getY(start))
  courses.set(id,branch)
  if(film.inlet.getW(i)<-.9){
    assert(time(start)>0,'Runoff must inherit the time of the rock impact')
    for(let j=start+1;j<=i;j++){
      const prev=coords(film.position,j-1)
      const delta=coords(film.position,j).map((v,k)=>v-prev[k])
      assert(Math.hypot(...delta)<.2,'A film stretches across a gap in the stone')
    }
    assert(level(i)<10.86-.12,'Runoff must continue below the plunge pool')
    drains.push([-film.position.getX(i),film.position.getZ(i)])
    submerged++
  }else{
    let lip=start
    while(lip<i&&time(lip)<-1e-5)lip++
    assert(lip<i&&Math.abs(time(lip))<=1e-5,'Missing lip of the falling thread')
    const mid=Math.floor((lip+i)*.5)
    const velocity=(a,b)=>(level(b)-level(a))/(time(b)-time(a))
    const gravity=2*(velocity(lip,mid)-velocity(mid,i))/(time(i)-time(lip))
    assert(Math.abs(gravity-9.81)<.001,'Wrong ballistic acceleration')
    ray.ray.origin.fromBufferAttribute(film.position,i)
    ray.ray.origin.y=14
    const contact=ray.intersectObject(stone,false)[0]
    assert(contact&&contact.point.y>level(i)&&contact.point.y<level(i)+.44,'Missed basalt landing')
    contactPatch.push([-contact.point.x,contact.point.z,contact.point.y])
    hits++
  }
  start=i+1
}
assert(hits>10&&submerged>20,'Missing rock-contact threads')
assert(contactPatch.every(([e,n,y])=>e>=5.29&&e<=5.60&&n>3.72&&n<4.21&&y>=12.06&&y<12.28),
  'The narrow jet must land on top of the photographed boulder')
// Top-down depth maps hide the submerged footing of this block.
// Cast from the south at two heights to check that the face recedes
// into the pool underneath the overhanging shoulder.
for(const e of [5.28,5.42,5.75]){
  const faceAt=y=>{
    trace.set(first.set(-e,y,3.02),next.set(0,0,1))
    trace.far=.8
    return trace.intersectObject(stone,false)[0]?.point.z
  }
  const foot=faceAt(10.63),shoulder=faceAt(11.52)
  assert(foot>3.42&&foot<3.68&&foot-shoulder>.12&&foot-shoulder<.4,
    'Missing or detached submerged footing at E '+e)
}
assert(breadth(contactPatch,1)>.21&&breadth(drains,1)>1.7&&mean(drains,0)-mean(contactPatch,0)>.9,
  'Water must spread over the downstream faces of the rock')
assert(clastSamples>8&&wetClasts.every(n=>n>250),'Missing wash over the neighbouring clasts')
assert(wash.length>25&&breadth(wash,1)>.9&&breadth(wash,0)>.64,
  'The impinging jet needs a low fan of foam wider than its incoming stream')
const weep=[]
for(let i=0;i<film.position.count;i++){
  if(Math.abs(film.inlet.getW(i)+.16)>.001)continue
  if(time(i)===0){
    const [x,y,n]=coords(film.position,i)
    assert(n> -9.6&&n< -7.65&&y>18.84&&y<19.72,'Tooth overflow missed the crest')
    weep.push([-x,n,y])
  }
  if(i+1===film.position.count||time(i+1)<time(i)){
    assert(level(i)<10.86,'Tooth overflow ends midair')
  }else{
    const delta=coords(film.position,i+1).map((v,k)=>v-coords(film.position,i)[k])
    assert(Math.hypot(...delta)<.63,'Discontinuous film on southern shoulder')
  }
}
assert(weep.length>7&&breadth(weep,1)>1.6,'Dry southern shoulder')
// The width coordinate belongs to the incoming water, even after it
// rebounds. No two branches should claim the same interval on the lip.
const inlet=courses.get(0)
courses.delete(0)
const paths=[...courses.values()].sort((a,b)=>a.low-b.low)
let edge=inlet.low,largest=0
for(const {low,high} of paths){
  assert(Math.abs(low-edge)<1e-5&&high>low,'Overlapping or missing runoff at the impact')
  edge=high
  largest=Math.max(largest,high-low)
}
assert(Math.abs(edge-inlet.high)<1e-5,'Unaccounted edge of the falling thread')
const share=largest/(inlet.high-inlet.low)
assert(share>.53&&share<.95,'Expect one dominant wet groove and smaller tributaries')
const {jet,launch,position:origin}=mesh('飞沫').geometry.attributes
let rebound=0,lowerRebound=0,crest=0,threadSpray=0,benchSpray=0,ribSpray=0
const driftDrops=[]
for(let i=0;i<jet.count;i++){
  if(launch.getZ(i)>0){
    assert(origin.getX(i)<-54&&origin.getZ(i)>9&&jet.getY(i)>6,
      'Only the north curtain feeds drifting spray')
    if(!launch.getY(i))driftDrops.push([origin.getZ(i)+jet.getZ(i)])
  }
  if(launch.getX(i)>0){
    assert.equal(jet.getY(i),0)
    assert(launch.getY(i)<=0&&launch.getX(i)**2/19.62<.27,'Invalid crest spray')
    crest++
  }else if(launch.getX(i)<0){
    assert(Math.abs(launch.getX(i)+.47)<.001&&jet.getY(i)>5,'Spray must inherit the thread launch speed')
    threadSpray++
  }
  const vy=-jet.getY(i)
  if(vy<=0)continue
  assert(origin.getY(i)>(origin.getX(i)< -48?2.29:10.86)&&vy*vy/(2*9.81)<.7,'Rebound should stay close to the impact')
  if(origin.getX(i)< -48){
    lowerRebound++
    if(launch.getY(i)>0){
      const gap=-origin.getX(i)-spillFace(origin.getZ(i),origin.getY(i))
      assert(gap>.04&&gap<.15&&vy<1.1,'Spray should leave the stepped wet wall')
      ribSpray++
    }else if(origin.getY(i)>4)benchSpray++
  }
  rebound++
}
assert(lowerRebound>380&&rebound>lowerRebound,'Missing impact spray')
assert(ribSpray>150,'Missing spray on the wet wall')
assert(benchSpray>200&&driftDrops.length>500&&Math.abs(mean(driftDrops,0)-mean(broad,1))<.14,
  'Missing bench splash or falling spray missed the north plunge')
assert(crest>0&&threadSpray>0,'Missing crest or notch spray')
console.log({boundary,rockContacts:hits,washLanes:wash.length,clastSamples,wetClasts,poolEdges:incident.size,poolEntries:submerged,trailSamples:15,
  contactENH:[0,1,2].map(i=>+mean(contactPatch,i).toFixed(3)),toothLanes:weep.length,
  mainWidthFraction:Number(share.toFixed(3)),rebound,crest,threadSpray,
  lowerLanes,arrivals,rivulets,crownSamples,lowerRebound,benchSpray,ribSpray,wake:wake.map(v=>+v.toFixed(3)),
  middleWidth:+breadth(wing,1).toFixed(3),lowerDrift:+drift.toFixed(3),middleImpacts:forks.map(arm=>[0,1].map(i=>+mean(arm,i).toFixed(3))),
  coveSamples:cove.length,immersed,speeds:[calm,rapid,plunge].map(v=>Number(v.toFixed(2))),
  crestBlocks,upperLanes:north.length+southern.length+middle.length,northFan:+fan.toFixed(2),airTrail:airTrail.map(v=>+v.toFixed(3)),
  lips,maxCellSpeedRatioError:Number(worstJump.toFixed(4))})

// The 2021 ortho resolves a turn to the north before the wider arm
// clears the downstream rock. The narrower arm needs a real film at
// low flow as well. Check the actual basalt and the switched mesh.
// Water feeds the narrow rib from opposite sides of the crown.
// Cast both joins against the actual receiving meshes, including at
// low flow. A submerged ribbon tail alone cannot prove continuity.
function checkRib(stage,head){
  const film=mesh('贴石').geometry
  const {position:p,flow:f,uv:t,inlet}=film.attributes
  const used=new Set(film.index.array)
  const q=head.attributes.position,indices=[]
  for(let i=0;i<head.index.count;i+=3){
    const a=head.index.getX(i),b=head.index.getX(i+1),c=head.index.getX(i+2)
    if(Math.max(q.getX(a),q.getX(b),q.getX(c))< -56.8||
       Math.min(q.getX(a),q.getX(b),q.getX(c))> -56.21)continue
    if(Math.max(q.getY(a),q.getY(b),q.getY(c))>8.1)indices.push(a,b,c)
  }
  const inletMesh=new Mesh(new BufferGeometry().setAttribute('position',q).setIndex(indices),mesh('两级').material)
  const pool=mesh('回流')
  let count=0,north=0
  for(const i of used){
    if(Math.abs(inlet.getW(i)+.26)>.001||t.getX(i)!==0)continue
    let a=i,b=i
    while(used.has(a-1)&&t.getY(a-1)===t.getY(i))a--
    while(used.has(b+1)&&t.getY(b+1)===t.getY(i))b++
    assert(a<i&&b>i&&f.getY(b)===1,'Missing wet rib approach or arrival')
    first.fromBufferAttribute(p,a)
    trace.set(next.set(first.x,12,first.z),new Vector3(0,-1,0))
    trace.far=5
    const feed=trace.intersectObject(inletMesh,false)[0]
    assert(feed&&feed.point.y-first.y>.01&&feed.point.y-first.y<.29,'Detached feeder on wet rib')
    if(first.z>8)north++
    for(let k=a;k<b;k++){
      assert(t.getX(k+1)>t.getX(k)&&p.getX(k+1)<p.getX(k),'Wet rib reverses')
      first.fromBufferAttribute(p,k)
      next.fromBufferAttribute(p,k+1)
      assert(first.distanceTo(next)<.35,'Wet rib jumps across the crown')
      assert(!entersRock(p,k),'Wet rib crosses rock at '+[stage,t.getY(i),k-i])
      if(k>=i)assert((p.getX(k)-p.getX(k+1))/(t.getX(k+1)-t.getX(k))<4.14,'Sudden jump on ledge')
    }
    first.fromBufferAttribute(p,b)
    trace.set(next.set(first.x,2.71,first.z),new Vector3(0,-1,0))
    trace.far=1
    const hit=trace.intersectObject(pool,false)[0]
    assert(hit&&hit.point.y>first.y+.18&&hit.point.y<first.y+.57,'Missed lower pool')
    count++
  }
  assert(count===82&&north===12,'Missing approaches to the wet rib')
  for(let k=0;k<film.index.count;k+=3){
    const a=film.index.getX(k),b=film.index.getX(k+1),c=film.index.getX(k+2)
    if(Math.abs(inlet.getW(a)+.26)>.001)continue
    const span=Math.max(p.getZ(a),p.getZ(b),p.getZ(c))-Math.min(p.getZ(a),p.getZ(b),p.getZ(c))
    assert(span<.29,'Water bridges the dry ridge')
  }
}
// Follow the visible face of the split boulder through water-level
// changes. The broad white fan in #76 and #99 disappears in #32.
function checkSouthRun(stage){
  const {position:p,inlet}=mesh('贴石').geometry.attributes
  const line=[]
  for(let i=1;i<p.count;i++){
    if(!southRun(inlet,i)||p.getY(i)>11.54||p.getY(i-1)<=11.54)continue
    const [x,,n]=coords(p,i)
    assert(!line.length||x>line.at(-1)[0],'South runoff folded back across another lane')
    line.push([x,n])
  }
  if(stage===0)return assert.equal(line.length,0,'South runoff should dry up')
  const w=breadth(line,0)
  assert(line.length>=12&&mean(line,1)>3.1&&mean(line,1)<3.4,'Runoff missed the south shoulder')
  if(stage===1)assert(w>.58&&w<.83,'Ordinary flow must fan across the front of the stone')
  else assert(w>.16&&w<.38,'Normal-water fan leaked into high water')
}
// The second southern jet sheds small packets into the pool at normal
// flow. Each starts on a live sheet vertex and inherits its drop speed.
// Check both sides of that lane rather than the combined plume width.
function checkSkirt(stage,sheet){
  const {position:p,flight,seed}=mesh('水帘下的雾滴').geometry.attributes
  const {position:v,uv}=sheet.attributes,lanes=new Map()
  if(stage===1)for(const i of sheet.index.array){
    if(v.getZ(i)>-8&&v.getZ(i)<-3&&v.getY(i)>15&&uv.getX(i)>0)
      lanes.set(coords(v,i).join(),i)
  }
  let count=0,inside=0,outside=0
  for(let i=0;i<p.count;i++){
    if(seed.getZ(i)>=0||p.getZ(i)<=-8||p.getZ(i)>=-3)continue
    const j=lanes.get(coords(p,i).join())
    assert(stage===1&&j>0,'Detached spray must start on the ordinary southern sheet')
    const dt=uv.getX(j+1)-uv.getX(j-1),t=flight.getZ(i),vy=seed.getZ(i)
    const dx=flight.getX(i),e=-p.getX(i)-dx,n=p.getZ(i)+flight.getY(i)
    const offset=dx-(v.getX(j+1)-v.getX(j-1))*t/dt
    if(offset<-.42)outside++
    if(offset>.42)inside++
    assert(Math.abs(vy-(v.getY(j+1)-v.getY(j-1))/dt)<1e-4&&t>0&&
      Math.abs(p.getY(i)+t*(vy-4.905*t)-10.86)<1e-4,'Spray arc missed the plunge pool')
    assert(n< -3.3&&n> -9&&e>2.8&&e<7.2&&terrain.elevation(e,n)<10.86,
      'Spray spreads onto an adjacent arm or stone')
    count++
  }
  if(stage===1)assert(count>2000&&count<16000&&Math.min(inside,outside)>.12*count,
    'The second sheet should shed a limited skirt on both sides')
}
// Both the split runnels and the inside edge of the north jet shed
// water in flood. Check the actual source velocity, pool arrival
// and clearance along the overhang including the point shader gust.
function checkLowerSpray(stage,sheet){
  const {position:p,flight,seed}=mesh('水帘下的雾滴').geometry.attributes
  const film=mesh('贴石').geometry,lanes=new Map()
  if(stage===2)for(const surface of [film,sheet]){
    const {position:v,uv,inlet}=surface.attributes
    for(const j of surface.index.array){
      if(uv.getX(j)<=0||v.getX(j)>-58)continue
      if(surface===film?Math.abs(inlet.getW(j)+.26)>.001:
        uv.getY(j)<8.92||uv.getY(j)>10.1||uv.getX(j)>.16)continue
      lanes.set(coords(v,j).join(),{v,uv,j,rib:surface===film})
    }
  }
  let north=0,south=0,inner=0,outer=0
  for(let i=0;i<p.count;i++){
    if(seed.getZ(i)>=0||p.getX(i)>-47)continue
    const source=lanes.get(coords(p,i).join())
    assert(stage===2&&source,'Detached lower spray must come from a live flooded lane')
    const {v,uv,j,rib}=source
    const dt=uv.getX(j+1)-uv.getX(j-1)
    const speed=Math.hypot(v.getX(j+1)-v.getX(j-1),v.getY(j+1)-v.getY(j-1),
      v.getZ(j+1)-v.getZ(j-1))/dt
    const t=flight.getZ(i),east=-flight.getX(i)/t,side=flight.getY(i)/t,down=-seed.getZ(i)
    const [x,h,n]=coords(p,i)
    assert(Math.hypot(east,side,down)<=speed&&t>0&&
      Math.abs(h-t*(down+4.905*t)-2.67)<1e-4,'Lower spray gained energy or missed the high pool')
    assert(terrain.elevation(-x+t*east,n+t*side)<2.67,'Spray fell on land')
    if(rib){
      assert((n-7.55)*side>0,'Spray crossed the dark rib')
      if(side>0)north++
      else south++
    }else if(side<0)inner++
    else outer++
    for(const wind of [-.16,0,.16])for(let k=1;k<=16;k++){
      const age=k*t/16,e=-x+age*(east-.16)
      const face=spillFace(n+age*(side+wind),h-age*(down+4.905*age))
      assert(e>face+.048,'Detached spray cuts through the wet rock')
    }
  }
  if(stage===2)assert(Math.min(north,south)>250&&north+south<5000,
    'Expected two sparse branches of flood spray')
  if(stage===2)assert(Math.min(inner,outer)>400&&inner+outer<8000,
    'The round crown must shed light spray on both flanks')
}
// In the high flow a wave cuts through the top of both outcrops at
// the gravel bar. Long radial triangles there used to make a sawtooth
// silhouette. Test the actual crest, with ±3 cm around the pool level.
function checkShingleCrowns(){
  const {index,attributes:{position:p}}=stone.geometry
  for(const [e,n] of [[18.97,-13.99],[20.48,-13.48]]){
    ray.ray.origin.set(-e,13,n)
    const waterLine=ray.intersectObject(mesh('回流'),false)[0].point.y
    const candidates=[]
    const near=i=>Math.abs(p.getX(i)+e)<.8&&Math.abs(p.getZ(i)-n)<.71&&p.getY(i)>10.66
    const span=(a,b)=>Math.hypot(p.getX(a)-p.getX(b),p.getZ(a)-p.getZ(b))
    for(let k=0;k<index.count;k+=3){
      const a=index.getX(k)
      if(!near(a))continue
      const b=index.getX(k+1),c=index.getX(k+2)
      if(!near(b)||!near(c))continue
      const heights=[a,b,c].map(i=>p.getY(i))
      candidates.push([Math.min(...heights),Math.max(...heights),Math.max(span(a,b),span(b,c),span(c,a))])
    }
    const gap=Math.max(...candidates.map(q=>q[1]))-waterLine
    assert(gap>.14&&gap<.27,'Lost the low outcrop at '+e)
    for(const offset of [-.03,0,.03]){
      const level=waterLine+offset
      const cuts=candidates.filter(([lo,hi])=>lo<=level&&level<hi).map(q=>q[2]).sort((a,b)=>a-b)
      assert(cuts.length>32&&cuts[cuts.length>>1]<.15&&cuts.at(-1)<.26,'Long wet crown facets at '+[e,n,level])
    }
  }
}
let lastHeight=-Infinity
for(const stage of [0,1,2]){
  discharge.setStage(stage)
  if(stage===2)checkShingleCrowns()
  checkSouthRun(stage)
  const {geometry:sheet}=mesh('两级')
  checkRib(stage,sheet)
  checkSkirt(stage,sheet)
  checkLowerSpray(stage,sheet)
  const {position:p,uv:t,flow:f,inlet}=sheet.attributes
  const used=new Set(sheet.index.array)
  let throat=0,wide=0
  for(const i of used){
    const lane=t.getY(i)
    if(lane<4.06||lane>6.56||p.getX(i)>-55||p.getY(i)<7.6||
       t.getX(i)!==0||t.getX(i-1)>=0||inlet.getY(i)<=0||
       !used.has(i+1)||f.getY(i+1)<=0)continue
    for(let k=i-1;k>=0&&t.getY(k)===lane&&p.getX(k)<-56;k--){
      const e=-p.getX(k),n=p.getZ(k)
      assert(t.getX(k)<t.getX(k+1),'Reversing material clock on the lower sill')
      if(lane<4.68&&-p.getX(i)-e>=.14){
        const depth=p.getY(k)-crown(e,n)
        assert(depth>.038&&depth<.74,'Dry or unsupported arm at '+[stage,e,n])
        throat++
      }
      if(lane>5.02&&Math.abs(e-56.67)<.061){
        assert(n-lane>.64&&n-lane<1.1,'Wrong turn beside the basalt island')
        wide++
      }
    }
  }
  assert(throat>170&&wide>12,'Missing arm samples at stage '+stage)
  const surface=mesh('回流').geometry.attributes.position
  let y=0,count=0
  for(let i=0;i<surface.count;i++){
    if(Math.abs(surface.getX(i)+33.5)>.74||Math.abs(surface.getZ(i)+8.4)>.72)continue
    y+=surface.getY(i)
    count++
  }
  assert(count>5&&y/count>lastHeight+.047,'Water does not rise beside the meadow')
  lastHeight=y/count
}

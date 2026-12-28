// Supplement iceland-water.cjs with checks of the undercut, the stepped
// south chute and the upstream bank. These inspect the submitted meshes,
// before ripple displacement. Run with node tests/iceland-cascade.cjs.
const {buildSync}=require('esbuild')
const path=require('node:path')
const assert=require('node:assert/strict')
const source=`
  export {createGround} from './ground.js'
  export {makeFalls,riverHeight} from './falls.js'
  export {basaltShelf} from './shelf.js'
  export {Scene,Ray,Vector3} from 'three'
`
const entry={contents:source,resolveDir:path.resolve(__dirname,'../web/iceland')}
const bundle=buildSync({stdin:entry,format:'cjs',platform:'node',target:'node20',write:false,bundle:true})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {createGround,makeFalls,riverHeight,basaltShelf,Scene,Ray,Vector3}=js.exports
const ground=createGround(),scene=new Scene()
const discharge=makeFalls(scene,{},ground)
const mesh=name=>scene.children.find(m=>m.name.includes(name))
const pool=mesh('回流'),stone=mesh('玄武').geometry,falls=mesh('两级').geometry

// Intersect actual pool triangles with northings 2.5 cm apart. Require
// at least 25 cm of wet overlap under terrain even with a 10 cm crest.
const {attributes:{position:p,normal:slopes},index}=pool.geometry
const start=-.99,step=.025
const edge=new Float64Array(320).fill(Infinity)
for(let k=0;k<index.count;k+=3){
  const i=index.getX(k)
  if(Math.abs(p.getY(i)-10.86)>.001||-p.getX(i)>9||p.getZ(i)< -2||p.getZ(i)>8)continue
  for(let j=0;j<3;j++){
    const a=index.getX(k+j),b=index.getX(k+(j+1)%3)
    const n=p.getZ(a),m=p.getZ(b)
    if(n>=m)continue
    for(let r=Math.max(0,Math.ceil((n-start)/step));r<edge.length;r++){
      const z=start+step*r
      if(z>m)break
      const t=(z-n)/(m-n)
      edge[r]=Math.min(edge[r],-(1-t)*p.getX(a)-t*p.getX(b))
    }
  }
}
for(const [r,e] of edge.entries()){
  const n=start+step*r
  assert(Number.isFinite(e)&&ground.elevation(e+.25,n)>10.96,'Exposed pool boundary at N '+n)
}
// A plan view sees the roof. Refraction inside the undercut must still
// find both the submerged bed and the lower face of the impact rock.
const {bedMap,upperFoot}=pool.material.uniforms
function column(texture,e,n,left,bottom){
  const {width,data}=texture.value.image
  const k=4*(Math.floor((e-left)*6)+width*Math.floor((n-bottom)*6))
  return data.subarray(k,k+4)
}
// The upper slice skips the crown of the block. Probe its south-facing
// shoulder, then sample several columns under the roof west of the block.
const foot=column(upperFoot,5.42,3.42,-2,-17)
// Water level is 10.86 m. The gravel seen below the surface of the
// south plunge must not form an island. The recess behind it sees
// much less of the sky than the water in front.
const shingle=column(upperFoot,6.1,-12.2,-2,-17)
const dark=column(upperFoot,2.6,-12.8,-2,-17)
assert(shingle[0]/9-1<10.76&&shingle[2]>200&&dark[3]>shingle[3]+90,
  'The plunge pool has lost the submerged gravel or the sheltered cove')
for(const [e,n] of [[3.25,3.25],[3.42,3.42],[3.58,3.25]]){
  const roof=column(bedMap,e,n,-24,-46),bed=column(upperFoot,e,n,-2,-17)
  assert(roof[0]>155&&bed[0]<104&&bed[3]>180,'Overhang replaced the riverbed')
  assert(foot[0]>bed[0]+7&&foot[2]>220,'Lower face of impact rock is missing')
}

// The velocity clock follows each lane continuously across the crest.
// On each of three steps the vertical acceleration is -g. Two short
// impacts per lane shed the incoming vertical momentum.
const {position:q,flow,uv,inlet}=falls.attributes,used=new Set(falls.index.array)
const east=i=>-q.getX(i),north=i=>q.getZ(i),level=i=>q.getY(i),time=i=>uv.getX(i)
const eastSpeed=i=>(east(i)-east(i-1))/(time(i)-time(i-1))
const bearing=i=>Math.atan2(north(i)-north(i-1),east(i)-east(i-1))
const lanes=[]
let worst=0,turn=0,clearance=Infinity
for(const i of used){
  if(time(i)!==0||time(i-1)>=0||inlet.getY(i)<=0||!used.has(i+1)||flow.getY(i+1)<=0||
     east(i)<54||east(i)>61||north(i)>=0||level(i)<7)continue
  let k=i,ballistic=0,resets=0,touching=false
  worst=Math.max(worst,Math.abs(eastSpeed(i)/eastSpeed(i+1)-1))
  turn=Math.max(turn,Math.abs(bearing(i)-bearing(i+1))*180/Math.PI)
  while(flow.getY(k)<.999){
    assert(used.has(k+1)&&time(k+1)>time(k)&&east(k+1)>east(k),'Reversing south chute')
    assert(level(k+1)<=level(k),'A south lane runs uphill')
    assert(riverHeight(east(k),north(k))>level(k)+.1,'A south lane exceeds the flight floor')
    if(flow.getY(k)<.925)clearance=Math.min(clearance,level(k)-ground.elevation(east(k),north(k)))
    if(k>i){
      const vy=j=>(level(j)-level(j-1))/(time(j)-time(j-1))
      const a=2*(vy(k+1)-vy(k))/(time(k+1)-time(k-1))
      if(Math.abs(a+9.81)<.04)ballistic++
      if(a>10&&!touching)resets++
      touching=a>10
    }
    k++
  }
  assert.equal(resets,2,'Missing landing at station '+uv.getY(i))
  assert(ballistic>.83*(k-i),'The vertical drop is not ballistic')
  lanes.push(i)
}
assert(lanes.length>65&&clearance>.2&&worst<.15&&turn<17,'Missing, buried or discontinuous south lanes')
lanes.sort((i,j)=>north(i)-north(j))
for(let j=1;j<lanes.length;j++){
  let a=lanes[j-1],b=lanes[j]
  for(;flow.getY(a)<.999;a++,b++){
    const det=(east(a+1)-east(a))*(north(b)-north(a))-(east(b)-east(a))*(north(a+1)-north(a))
    assert(det>0,'Neighbouring south lanes crossed')
  }
}

// The upstream slope subtended by the valley must reach the bridge.
let opening=0
for(let i=0;i<p.count;i++){
  if(p.getX(i)<7||p.getX(i)>15||p.getZ(i)< -4.19||p.getZ(i)>-.71)continue
  assert(slopes.getY(i)>.075&&slopes.getY(i)<.37,'Missing or blocked valley beyond bridge')
  opening++
}
assert(opening>700,'Missing bridge water samples')
const {position:r,weather}=stone.attributes
let bend=0,cheek=0
for(let i=0;i<r.count;i++){
  const cls=Math.floor((weather.getW(i)+8)/32)
  if(cls<2)continue
  const e=-r.getX(i),n=r.getZ(i)
  assert(Math.max(ground.elevation(e,n),riverHeight(e,n))>=r.getY(i),'Flight floor misses bank at '+[e,n])
  if(cls===3)bend++
  if(cls===2)cheek++
}
assert(bend>5000&&cheek>1800,'Missing surveyed banks')
console.log({slices:edge.length,lanes:lanes.length,clearance:+clearance.toFixed(3),turn:+turn.toFixed(2),
  speedRatioError:+worst.toFixed(3),opening,bend,cheek})

// Surveyed face of the east bank. Test the combined submitted surfaces,
// not a second application of the old stereo-to-game transform. Each
// reference is the median east coordinate within ±7.5 cm of (N,H) from
// the 83/84/106/114 control pairs used in return22_depth.py.
{
  const eastShelf=basaltShelf(scene,{},ground)
  scene.updateMatrixWorld(true)
  const blocks=[],rays=[
    [14.75,6.15,61.57],[15.16,7.17,61.41],[15.58,8.00,60.63],
    [15.93,5.67,62.07],[16.29,6.45,62.35],[16.52,7.51,61.80],
    [17.14,5.56,62.46],[17.52,6.11,62.38],[17.73,7.21,62.26],
    [18.22,4.75,62.85],[18.77,7.24,62.99],[19.41,5.00,63.77]
  ]
  const cell=(e,n)=>e*64+n
  const columns=new Map()
  const insert=(table,id,tri)=>{
    if(!table.has(id))table.set(id,[])
    table.get(id).push(tri)
  }
  for(const part of [mesh('河床 · 玄武岩'),mesh('下瀑 · 玄武岩断面')]){
    const {index,attributes:{position:p}}=part.geometry
    const vertex=i=>new Vector3().fromBufferAttribute(p,index.getX(i)).applyMatrix4(part.matrixWorld)
    for(let i=0;i<index.count;i+=3){
      const a=vertex(i),b=vertex(i+1),c=vertex(i+2)
      const west=-Math.max(a.x,b.x,c.x),east=-Math.min(a.x,b.x,c.x)
      const south=Math.min(a.z,b.z,c.z),north=Math.max(a.z,b.z,c.z)
      if(west>69||east<54||south>26.6||north< -4||Math.max(a.y,b.y,c.y)<1.8)continue
      const tri=[a,b,c]
      if(north>14&&south<20)blocks.push(tri)
      if(south<15.3)for(let e=Math.floor(west);e<=east;e++)for(let n=Math.floor(south);n<=north;n++){
        insert(columns,cell(e,n),tri)
      }
    }
  }
  const ray=new Ray(),hit=new Vector3()
  for(const [n,z,reference]of rays){
    ray.origin.set(-72,z,n)
    ray.direction.set(1,0,0)
    let first=-Infinity
    for(const [a,b,c]of blocks)if(ray.intersectTriangle(a,b,c,false,hit))first=Math.max(first,-hit.x)
    assert(Math.abs(first-reference)<.21,'Misaligned east face at '+[n,z,first])
    assert(Math.max(eastShelf(first,n),riverHeight(first,n),ground.elevation(first,n))>=z,'Missing clearance')
  }
  // Both visible sides of the jet must pass the exposed shelf before
  // joining the plunge pool. The shader can still displace the foam.
  const first=new Vector3(),last=new Vector3()
  const slot=require('../scripts/iceland/reconstruction/slot33/contacts.cjs')
  const bank=scene.children.filter(m=>m.isMesh&&m.name.includes('下瀑南岸'))
  const rock=slot.terrain([mesh('河床 · 玄武岩'),mesh('下瀑 · 玄武岩断面'),...bank])
  const ceiling=(e,n)=>Math.max(ground.elevation(e,n),eastShelf(e,n),riverHeight(e,n))
  for(const stage of [0,1,2]){
    discharge.setStage(stage)
    const survey={stage,scene,stone:rock,ground,ceiling}
    const dry=slot.verify(survey)
    const dir=process.env.ICELAND_SLOT_GPU
    if(dir)console.log('slot',JSON.stringify({dry,wet:slot.verify({...survey,dir})}))

    // The downstream normal attribute holds the signed distance
    // components and pressure at the landing, not a static normal.
    // Both active tongues need a closed receiving surface. Surface
    // foam turns back into the slot over the deeper through-current.
    {
      const {index,attributes:{position:p,normal:hit,flow}}=pool.geometry
      const edges=new Map(),wet=new Set(),count=[0,0]
      const strips=[[65,4.8,0,0],[62.9,9.1,0,0],[65,11.7,0,0]]
      for(let i=0;i<p.count;i++){
        const e=-p.getX(i),n=p.getZ(i)
        if(p.getY(i)>=3.3||e<55||e>74)continue
        const force=hit.getY(i)
        assert(force>=0&&force<=1,'Invalid lower pool pressure')
        if(force>.15&&e>60.1){
          count[+(n>9.3)]++
          wet.add(i)
        }
        for(const mark of strips)if(Math.abs(mark[0]-e)<.45&&Math.abs(mark[1]-n)<.45){
          mark[2]+=flow.getY(i)
          mark[3]++
        }
      }
      let longest=0
      for(let i=0;i<index.count;i+=3)for(let j=0;j<3;j++){
        const a=index.getX(i+j),b=index.getX(i+(j+1)%3)
        if(!wet.has(a)||!wet.has(b))continue
        const key=Math.min(a,b)*p.count+Math.max(a,b)
        edges.set(key,(edges.get(key)||0)+1)
        longest=Math.max(longest,Math.hypot(p.getX(a)-p.getX(b),p.getZ(a)-p.getZ(b)))
      }
      assert(count[0]>1800&&count[1]>1150&&longest<.42,'Sparse impact rollers')
      assert([...edges.values()].every(n=>n===2),'Crack across the impact rollers')
      const v=strips.map(([, ,total,size])=>size>=6?total/size:NaN)
      assert(v[0]>.2&&v[1]<-.9&&v[2]<-.17,'Missing return across the lower pool')
    }
    const sheet=mesh('两级')
    const {position:p,uv,flow,inlet}=sheet.geometry.attributes
    const used=new Set(sheet.geometry.index.array)
    // The two short arms meet a sloping, moving shelf. Water leaving
    // that shelf must reach the plunge pool. Check the *first* hit,
    // as both surfaces extend into the submerged bed after contact.
    const shelf=new Map(),basin=new Map(),arms=[0,0],ledge=[0,0]
    for(const part of [sheet,pool]){
      const {index,attributes:{position:q}}=part.geometry
      for(let i=0;i<index.count;i+=3){
        const a=index.getX(i)
        if(q.getX(a)>-55||q.getX(a)< -68||q.getZ(a)< -6||q.getZ(a)>10)continue
        const ids=[a,index.getX(i+1),index.getX(i+2)]
        if(part===sheet&&!ids.every(j=>flow.getY(j)===0&&inlet.getY(j)>0&&q.getY(j)<7&&q.getY(j)>4))continue
        const tri=ids.map(j=>new Vector3().fromBufferAttribute(q,j).applyMatrix4(part.matrixWorld))
        const [x,y,z]=tri
        for(let e=Math.floor(-Math.max(x.x,y.x,z.x));e<=-Math.min(x.x,y.x,z.x);e++)
          for(let n=Math.floor(Math.min(x.z,y.z,z.z));n<=Math.max(x.z,y.z,z.z);n++)
            insert(part===sheet?shelf:basin,cell(e,n),tri)
      }
    }
    let front=0,back=0
    for(const i of used){
      if(-p.getX(i)<55||uv.getX(i)!==0||!used.has(i+1)||flow.getY(i+1)<=0)continue
      const low=p.getY(i)<7
      const left=low||(uv.getY(i)>4&&uv.getY(i)<6.56)
      const receive=low?basin:shelf
      if(!left&&(p.getY(i)<8||uv.getY(i)<8.91))continue
      const rear=inlet.getY(i)<0
      let contact=false
      if(left){
        const count=low?ledge:arms
        count[rear?1:0]++
      }else if(rear)back++
      else front++
      for(let j=i;flow.getY(j)<.999;j++){
        assert(used.has(j+1)&&uv.getY(j+1)===uv.getY(i),'Broken course through the lower jet')
        first.fromBufferAttribute(p,j).applyMatrix4(sheet.matrixWorld)
        last.fromBufferAttribute(p,j+1).applyMatrix4(sheet.matrixWorld)
        if(rear)
          // Allow a sub-mm crest ripple at the first edge.
          assert(last.y<=first.y+.001,'Rear of lower curtain reverses near its release')
        const length=first.distanceTo(last)
        ray.origin.copy(first)
        ray.direction.subVectors(last,first).normalize()
        const x0=Math.floor(-Math.max(first.x,last.x)),x1=-Math.min(first.x,last.x)
        const z0=Math.floor(Math.min(first.z,last.z)),z1=Math.max(first.z,last.z)
        let water=Infinity,rock=Infinity
        for(let e=x0;e<=x1;e++)for(let n=z0;n<=z1;n++){
          for(const [a,b,c]of columns.get(cell(e,n))||[])
            if(ray.intersectTriangle(a,b,c,false,hit))rock=Math.min(rock,first.distanceTo(hit))
          if(left)for(const [a,b,c]of receive.get(cell(e,n))||[])
            if(ray.intersectTriangle(a,b,c,false,hit))water=Math.min(water,first.distanceTo(hit))
        }
        assert(rock>=Math.min(length,water),'Lower jet entered rock at '+[stage,uv.getY(i),flow.getY(j)])
        if(water<=length+.00001){contact=true;break}
      }
      assert(!left||contact,'A free arm did not reach the water at '+[stage,uv.getY(i),rear])
    }
    assert(arms[0]>=(stage?46:35)&&arms[1]>=(stage?24:19),'Missing side of lower fork')
    assert(ledge[0]>=(stage?152:118)&&ledge[1]>=(stage?77:60),'Missing side of the second ledge')
    assert(front>=[60,85,115][stage]&&back>=[31,43,58][stage],'Missing side of lower curtain')
  }
}

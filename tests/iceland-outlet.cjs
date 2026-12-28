// A tilted view beneath the lip exposes a gap a plan view cannot show.
// Intersect each unique edge of the airborne upper sheet and its underside
// with the actual double-sided basalt. This test precedes GPU flutter.
const {buildSync}=require('esbuild')
const assert=require('node:assert/strict')
const path=require('node:path')
const source=`
 export {createGround} from './ground.js'
 export {makeFalls,riverHeight} from './falls.js'
 export {Scene,Ray,Vector3} from 'three'
`
const entry={contents:source,resolveDir:path.resolve(__dirname,'../web/iceland')}
const bundle=buildSync({stdin:entry,format:'cjs',platform:'node',target:'node20',write:false,bundle:true})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {createGround,makeFalls,riverHeight,Scene,Ray,Vector3}=js.exports
const ground=createGround(),scene=new Scene(),flow=makeFalls(scene,{},ground)
const byName=key=>scene.children.find(o=>o.name.includes(key)).geometry
const stone=byName('河床')
// Retain triangles down to low water. Re-read the actual plunge-pool
// level at each stage before testing clasts and ballistic arrivals.
let surface=10.81
const rock=stone.attributes.position
const cells=new Map(),key=(x,z)=>x*100+z
const read=(p,i)=>new Vector3().fromBufferAttribute(p,i)
for(let i=0;i<stone.index.count;i+=3){
  const a=read(rock,stone.index.getX(i)),b=read(rock,stone.index.getX(i+1)),c=read(rock,stone.index.getX(i+2))
  const top=Math.max(a.y,b.y,c.y),foot=Math.min(a.y,b.y,c.y)
  if(top<surface||Math.max(a.x,b.x,c.x)<-14||Math.min(a.x,b.x,c.x)>7||
     Math.min(a.z,b.z,c.z)>12||Math.max(a.z,b.z,c.z)<-13)continue
  const block={a,b,c,top,foot,first:stone.index.getX(i)}
  for(let x=Math.floor(Math.min(a.x,b.x,c.x));x<=Math.floor(Math.max(a.x,b.x,c.x));x++){
    for(let z=Math.floor(Math.min(a.z,b.z,c.z));z<=Math.floor(Math.max(a.z,b.z,c.z));z++){
      const k=key(x,z)
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(block)
    }
  }
}
const ray=new Ray(),hit=new Vector3(),pool=new Vector3()
function contact(a,b){
  const length=a.distanceTo(b)
  if(length<1e-7)return
  ray.origin.copy(a)
  ray.direction.subVectors(b,a).normalize()
  for(let x=Math.floor(Math.min(a.x,b.x));x<=Math.floor(Math.max(a.x,b.x));x++){
    for(let z=Math.floor(Math.min(a.z,b.z));z<=Math.floor(Math.max(a.z,b.z));z++){
      for(const t of cells.get(key(x,z))||[]){
        if(t.foot>Math.max(a.y,b.y)||t.top<Math.min(a.y,b.y))continue
        if(ray.intersectTriangle(t.a,t.b,t.c,false,hit)&&hit.y>=surface&&
            hit.distanceTo(a)<=length)return hit
      }
    }
  }
}
function support(a){
  let y=ground.elevation(-a.x,a.z)
  ray.origin.set(a.x,24,a.z)
  ray.direction.set(0,-1,0)
  for(const t of cells.get(key(Math.floor(a.x),Math.floor(a.z)))||[]){
    if(t.top>y&&ray.intersectTriangle(t.a,t.b,t.c,false,hit))y=Math.max(y,hit.y)
  }
  return y
}

// A projecting cushion has no terrain column directly beneath it.
// Follow real triangle intersections to solid rock or a buried root.
function sillContact(){
  const {start,stop}=stone.userData.sills
  const {stones}=require('../web/iceland/chute-caps.json')
  const part=new Uint16Array(stop-start),anchors=new Set([0]),links=[]
  const group=i=>part[i-start]||0
  let end=start
  for(const [id,{cols,rows}] of stones.entries()){
    const first=end
    end+=cols*(rows-1)+2
    part.fill(id+1,first-start,end-start)
    let count=0
    for(let i=first;i<end;i++){
      const q=read(rock,i)
      if(q.y<ground.elevation(-q.x,q.z)-.045)count++
    }
    if(count>=3)anchors.add(id+1)
  }
  assert.equal(end,stop)
  const buried=anchors.size-1
  const edges=new Map()
  for(let i=0;i<stone.index.count;i+=3){
    const j=stone.index.getX(i),id=group(j)
    if(!id||anchors.has(id))continue
    const k=stone.index.getX(i+1),l=stone.index.getX(i+2)
    for(const [u,v] of [[j,k],[k,l],[l,j]]){
      if(u>v)continue // one direction per closed edge
      const a=read(rock,u),b=read(rock,v),length=a.distanceTo(b)
      if(length<1e-6)continue
      const lo=Math.min(a.y,b.y),hi=Math.max(a.y,b.y)
      ray.origin.copy(a)
      ray.direction.subVectors(b,a).divideScalar(length)
      const found=new Set()
      for(let x=Math.floor(Math.min(a.x,b.x));x<=Math.floor(Math.max(a.x,b.x));x++){
        for(let z=Math.floor(Math.min(a.z,b.z));z<=Math.floor(Math.max(a.z,b.z));z++){
          for(const t of cells.get(key(x,z))||[]){
            if(t.foot>hi||t.top<lo)continue
            const other=group(t.first)
            if(id===other||found.has(other))continue
            if(ray.intersectTriangle(t.a,t.b,t.c,false,hit)&&hit.distanceTo(a)<length)found.add(other)
          }
        }
      }
      for(const other of found){
        const k=id+':'+other
        edges.set(k,(edges.get(k)||0)+1)
        if(edges.get(k)===3)links.push([id,other])
      }
    }
  }
  for(let i=0;i<links.length;i++)for(const [a,b] of links){
    if(anchors.has(b))anchors.add(a)
    if(anchors.has(a))anchors.add(b)
  }
  console.log('Sill',buried,'rooted',stones.length-buried,'projecting',links.length,'confirmed joints')
  for(const [i,{name,c}] of stones.entries())assert(anchors.has(i+1),'Suspended '+name+' '+c)
}
sillContact()


// Check the feeders too. A blocked channel can look connected when
// seen from below. Limit each interval to the sloping top of the island.
function island(stage){
  const report=[]
  // During low flow the two inactive channels are retracted into
  // the shelf roughly half a metre before the normal-water limit.
  for(const [center,radius,end] of [[.656,.045,stage?2.11:1.63],[1.984,.052,stage?3.19:2.71],[3.35,.063,4.05]]){
    const slot=center>3.
    if(slot&&!stage)continue
    const {position:p,uv:t,inlet:b}=byName(slot?'贴石':'两级').attributes
    const cross=new Map(),levels=[]
    for(let i=0;i<p.count;i++){
      const e=-p.getX(i),n=t.getY(i)
      if(Math.abs(n-center)>radius||e<.18||e>end||p.getY(i)<17.31||t.getX(i)>=0)continue
      if(slot?Math.abs(b.getW(i)+.42)>.005:b.getW(i)<0)continue
      const q=read(p,i),depth=q.y-support(q)
      const step=e-(cross.get(n)??.18)
      assert(step>=0&&step<.13,'Missing inner water samples')
      assert(stage?depth>.019&&depth<.57:depth<-.16,`Island slot ${n} missing its bed at ${e} / ${depth}`)
      levels.push(depth)
      cross.set(n,e)
    }
    assert(cross.size>=3&&Math.min(...cross.values())>end-.13,'Incomplete island feeder')
    report.push([levels.length,+Math.min(...levels).toFixed(3),+Math.max(...levels).toFixed(3)])
  }
  return report
}

const results=[]
for(const stage of [0,1,2]){
  flow.setStage(stage)
  const reach=byName('回流').attributes.position
  const corridor=[]
  // Stay upstream of E10. The shallows generate standing ripples there.
  for(let i=0;i<reach.count;i++)if(reach.getX(i)< -7.8&&reach.getX(i)> -9.85&&
    reach.getZ(i)> -6&&reach.getZ(i)< -2)corridor.push(reach.getY(i))
  assert(corridor.length>25&&Math.max(...corridor)-Math.min(...corridor)<.00005)
  surface=corridor[0]
  assert(Math.abs(surface-[10.837,10.86,10.983][stage])<.00001)
  // Inherited downward launch speed is reserved for the late summer
  // bend. These particles start below the brim on its actual lanes.
  // Check the full ballistic travel time, even though they fade sooner.
  const {jet,launch,seed,position:origin}=byName('飞沫').attributes
  const branches=[0,0,0],starts=new Set()
  let detached=0
  for(let k=0;k<jet.count;k++){
    const down=-launch.getZ(k)
    if(!(down>0))continue
    const {x,y,z}=read(origin,k)
    const width=launch.getY(k),fall=jet.getY(k)
    assert.equal(stage,0)
    assert(y>16.87&&y<19.024&&z> -11.69&&z< -9.49&&x< -1.52&&x> -2.91,
      'Spray detached from summer notch')
    assert(down<6.1&&width>.001&&width<.038&&Math.abs(y-surface-fall)<.00001)
    const life=jet.getX(k)>0?.142+.067*seed.getY(k):.164+.113*seed.getY(k)
    assert(y-down*life-4.905*life*life>surface)
    branches[z< -10.61?0:z< -9.9?1:2]++
    starts.add(x+','+y+','+z)
    detached++
  }
  if(!stage){
    const where=new Set(),{position,flow:phase,inlet}=byName('两级').attributes
    for(let j=0;j<position.count;j++){
      if(inlet.getY(j)<=0||phase.getY(j)<=0||position.getZ(j)> -9.49)continue
      where.add(position.getX(j)+','+position.getY(j)+','+position.getZ(j))
    }
    assert(starts.size>140&&[...starts].every(s=>where.has(s)),'Orphan spray source')
    assert(branches.every(x=>x>300)&&detached<18000)
    console.log('Notch spray',branches,'anchored sources',starts.size)
  }
  const sheets=byName('两级')
  const {position:p,flow:f,uv:t,inlet:s}=sheets.attributes
  const index=sheets.index.array,seen=new Set(),emitted=new Set(index)
  const along=[],falls=[],islandLanes=[]
  let clearance=Infinity
  const faults=[]
  let front=0,back=0,maxDrop=0
  let seams=0,topCover=Infinity,faceCover=Infinity
  for(let j=0;j<index.length;j+=3){
    const a=index[j],b=index[j+1],c=index[j+2]
    if(-p.getX(a)>15||Math.max(p.getY(a),p.getY(b),p.getY(c))<surface||
      !(f.getY(a)>0||f.getY(b)>0||f.getY(c)>0))continue
    for(let [i,k] of [[a,b],[b,c],[c,a]]){
      if(k<i)[i,k]=[k,i]
      const id=i*p.count+k
      if(seen.has(id))continue
      seen.add(id)
      if(Math.min(t.getX(i),t.getX(k))<0||Math.max(p.getY(i),p.getY(k))<surface)continue
      const side=s.getY(a)>0
      if(side)front++
      else back++
      const point=contact(read(p,i),read(p,k))
      if(point)faults.push([side?'front':'back',t.getY(i),f.getY(i),-point.x,point.z,point.y])
    }
  }
  for(const i of emitted){
    if(t.getY(i)<-4.78&&t.getX(i)===0&&p.getX(i)>-4&&s.getY(i)>0&&
       t.getX(i-1)<0&&(!emitted.has(i+1)||f.getY(i+1)<=0)){
      // An inactive lane has no free jet to conceal the cut. Test the
      // vertical cover and trace a ray from the pool as well. On an
      // overhang a point can be below the crown yet visible from below.
      const a=read(p,i)
      topCover=Math.min(topCover,support(a)-a.y)
      ray.origin.set(a.x-.83,a.y,a.z)
      ray.direction.set(1,0,0)
      let cover=-Infinity
      for(let x=Math.floor(a.x-.83);x<=Math.floor(a.x);x++){
        for(const t of cells.get(key(x,Math.floor(a.z)))||[]){
          if(t.top>=a.y&&t.foot<=a.y&&ray.intersectTriangle(t.a,t.b,t.c,false,hit))
            cover=Math.max(cover,a.x-hit.x)
        }
      }
      faceCover=Math.min(faceCover,cover)
      seams++
    }
    if(-p.getX(i)>12||t.getX(i)!==0||t.getX(i-1)>=0||s.getY(i)<=0||
       !emitted.has(i+1)||f.getY(i+1)<=0)continue
    const a=read(p,i)
    let min=Infinity
    for(let k=i-5;k<=i;k++){
      pool.fromBufferAttribute(p,k)
      min=Math.min(min,pool.y-support(pool))
    }
    maxDrop=Math.max(maxDrop,min)
    // The three island flutes spill across the intervening plates in
    // the high-stage pair (135 / 137). Track actual free lanes, not the
    // approach vertices buried inside the rock at other stages.
    const lane=t.getY(i)
    if(lane>-.92&&lane<5.03){
      islandLanes.push([lane,f.getZ(i)])
      if(stage===2){
        let k=i
        for(;k<p.count&&f.getY(k)<.999;k++){
          assert.equal(t.getY(k),lane)
          assert(t.getX(k+1)>t.getX(k),'Reversing flood clock')
          const e=-p.getX(k),n=p.getZ(k),y=p.getY(k)
          if(y<=surface)continue
          assert(y>ground.elevation(e,n),'Flood water enters terrain')
          clearance=Math.min(clearance,riverHeight(e,n,stage)-y)
        }
        assert(k<p.count&&p.getY(k)<surface,'Flood water ends above the pool')
      }
    }
    if(a.z<5.2||a.z>7.5)continue
    // The upper lip, the direction of the chute and the lower launch.
    const upstream=read(p,i-26)
    falls.push(upstream.y-a.y)
    along.push(a.z-upstream.z)
    assert(a.y>=18.22&&a.y<=19.24&&-a.x>3.61&&-a.x<4.41,'North outlet moved')
    assert(riverHeight(-a.x,a.z)>a.y+.31,'Flight loses the northern chute')
  }
  assert(front>27000&&back>11000,'Missing an upper sheet')
  assert(seams>=[350,60,2][stage],'No dry cuts on the southern lip')
  assert(topCover>.032&&faceCover>.029,'A dry lane forms a suspended wedge')
  console.log('Dry cuts',stage,seams,'below crest / behind face',
    topCover.toFixed(3),faceCover.toFixed(3))
  assert(falls.length>=46&&Math.min(...falls)>.61&&Math.min(...along)>.63,
    'Short step or oblique entry is missing')
  assert(maxDrop<1.32,'Last supporting stone is too far upstream')
  islandLanes.sort(([a],[b])=>a-b)
  if(stage===2){
    const lanes=islandLanes.map(([n])=>n)
    assert(lanes.length>180&&lanes[0]<-.85&&lanes.at(-1)>4.96)
    assert(lanes.every((n,j)=>!j||n-lanes[j-1]<.055),'Dry cut in the flood overflow')
    assert(clearance>.29,'Flight passes through island overflow')
    assert(riverHeight(6.5,1.27,stage)>riverHeight(6.5,1.27)+2,'Missing flood clearance')
    const supply=x=>islandLanes.find(([u])=>Math.abs(x-u)<.021)?.[1]
    for(const n of [.66,1.98,3.35]){
      assert(supply(n)>supply(n-.58)+.11,'Missing stronger flow in a flute')
    }
  }else{
    assert(islandLanes.length<40,'The flood overflow survived a lower stage')
    assert.equal(riverHeight(6.5,1.27,stage),riverHeight(6.5,1.27))
  }
  const log={stage,front,back,hits:faults.length,north:falls.length,slots:island(stage),
    islandLanes:islandLanes.length,clearance:stage===2?+clearance.toFixed(3):undefined,
    step:Math.min(...falls).toFixed(3),turn:Math.min(...along).toFixed(3),gap:maxDrop.toFixed(3)}
  console.log(JSON.stringify(log))
  if(faults.length){
    const lanes=faults.map(v=>v[1])
    console.log('contacts',Math.min(...lanes),Math.max(...lanes),
      faults.filter((_,i)=>i%Math.ceil(faults.length/4)===0).map(f=>f.map(v=>typeof v==='string'?v:+v.toFixed(3))))
  }
  results.push(log)
}
assert.equal(results.reduce((a,b)=>a+b.hits,0),0,'Upper water clips dry basalt')


/* Survey coverage and camera-relative caches. No renderer, network, or reference
 * photographs are required. Exercise the same instance buffers as the browser. */
const {buildSync}=require('esbuild')
const assert=require('node:assert/strict')
const path=require('node:path')
const {createHash}=require('node:crypto')
const mod={exports:{}}
const src=buildSync({stdin:{resolveDir:path.resolve(__dirname,'../web/iceland'),contents:`
  export {createGround} from './ground.js'
  export {meadow,valleySurvey} from './fen.js'
  export {sedgeCoverage} from './sedge.js'
  export {treadDistance,hillStand,climbingFence} from './ascent.js'
  export {batch} from '../outside-art.js'
  export {footpath} from './footbridge.js'
  export {riverHeight} from './falls.js'
  export {Scene,Vector3} from 'three'
`},platform:'node',format:'cjs',target:'node20',write:false,bundle:true})
new Function('module','exports','require',src.outputFiles[0].text)(mod,mod.exports,require)
const {meadow,valleySurvey,sedgeCoverage,createGround,riverHeight,footpath,Scene,Vector3}=mod.exports
const {treadDistance,hillStand,climbingFence,batch}=mod.exports
const survey=require('../web/iceland/map.json')
const field=require('../web/iceland/fen.json')
const texture=valleySurvey(),fine=sedgeCoverage()
const {size,west,south,side}=field
assert.equal(texture.image.data.length,size*size*4)
assert.ok(fine.image.data.some((x,i)=>i%4===2&&x>130))
const terrain=createGround(),scene=new Scene()
const cover=meadow(scene,{grass:{value:texture},sedge:{value:fine}},terrain)
const eye={position:new Vector3()}
const {children:rings}=cover.group
const lists=rings.flatMap(g=>g.children)
const geometry=lists.map(m=>m.geometry)
assert.equal(lists.length,2*9*9)
const hw=new Map()
function road(e,n){return Math.floor(e/8)+1001*Math.floor(n/8)}
for(const [id,span,points] of survey.roads){
  const {coords,width}=footpath(id,points,span)
  for(let i=1;i<coords.length;i++){
    const [x,y]=coords[i-1],[u,v]=coords[i]
    const dx=u-x,dy=v-y,len=dx*dx+dy*dy
    if(len<.0001)continue
    const r=width*.5
    const a=Math.floor(Math.max(west,Math.min(x,u)-r)/8)
    const b=Math.floor(Math.max(south,Math.min(y,v)-r)/8)
    const c=Math.floor(Math.min(west+side,Math.max(x,u)+r)/8)
    const d=Math.floor(Math.min(south+side,Math.max(y,v)+r)/8)
    for(let j=b;j<=d;j++)for(let k=a;k<=c;k++){
      const key=k+j*1001
      if(!hw.has(key))hw.set(key,[])
      hw.get(key).push({x,y,dx,dy,r,len})
    }
  }
}

let samples=0,triangles=0,maxError=0
const counts=[0,0]
function visit(e,n,y,verify=false){
  eye.position.set(-e,y,n)
  cover.update(eye)
  for(let k=0;k<lists.length;k++)assert.equal(geometry[k],lists[k].geometry)
  if(!cover.group.visible)return 'absent'
  let faces=0
  const hash=createHash('sha256')
  for(const [index,g] of rings.entries())if(g.visible){
    for(const obj of g.children)if(obj.visible){
      const geo=obj.geometry,{root,tilt}=geo.attributes
      const num=geo.instanceCount
      assert.ok(num>0&&num<=root.count&&num<=tilt.count)
      for(const a of [root,tilt])hash.update(Buffer.from(a.array.buffer,0,num*16))
      faces+=geo.index.count*num/3
      if(!verify)continue
      counts[index]+=num
      for(let k=0;k<num;k++){
        const e=-root.getX(k),n=root.getZ(k),h=root.getY(k)
        const pos=4*(Math.floor((e-west)*size/side)+size*Math.floor((n-south)*size/side))
        if(n>south+side){
          assert.ok(treadDistance(e,n)>-.1681)
          assert.ok(hillStand(e,n)>0)
        }else assert.ok(texture.image.data[pos+1]>0)
        const er=Math.abs(terrain.elevation(e,n)-h)
        maxError=Math.max(maxError,er)
        assert.ok(er<.0001&&root.getW(k)>.01&&root.getW(k)<.5)
        assert.ok(h>=.739&&h>riverHeight(e,n)+.118)
        assert.ok(tilt.getX(k)**2+tilt.getY(k)**2<.82)
        assert.ok(tilt.getW(k)>=0&&tilt.getW(k)<=1)
        const ways=hw.get(road(e,n))
        if(ways)for(const s of ways){
          const x=e-s.x,z=n-s.y
          const t=Math.min(1,Math.max(0,(s.dx*x+s.dy*z)/s.len))
          assert.ok((x-s.dx*t)**2+(z-s.dy*t)**2>=s.r*s.r,`root on path at ${e} ${n}${JSON.stringify(s)}`)
        }
        samples++
      }
    }
  }
  triangles=Math.max(triangles,faces)
  return hash.digest('hex')
}

const loop=[[88,-115,17],[82,-70,16],[-26,44,38],[5,-29,22],[25,2,17],[57,9,19],[80,4,8],
  [147,-47,13],[272,100,15],[355,100,4],[204,210,9],[128,64,61],[-72,72,38],
  [3,445,24],[19,476,38],[56,542,56],[85,601,63]]
const digests=loop.map(p=>visit(...p,true))
assert.equal(visit(12,19,550),'absent')
assert.equal(visit(-930,12,34),'absent')
for(let i=loop.length-1;i>=0;i--)assert.equal(visit(...loop[i]),digests[i])
assert.ok(samples>100000&&counts[1]>30000)
const posts=[],route=require('../web/iceland/ascent.json')
const fence=climbingFence(batch(),scene,{},terrain,(...p)=>posts.push(p))
assert.equal(posts.length,route.posts.length)
for(const [i,[x,z,w,d,top]] of posts.entries()){
  const [e,n,y]=route.posts[i]
  assert.ok(x===e&&z===n&&w>0&&d>0)
  assert(Math.abs(top-(terrain.elevation(e,n)+y+.005))<.0001)
}
const points=fence.geometry.getAttribute('position')
let minGap=Infinity
for(let i=0;i<points.count;i+=4){
  const a=new Vector3().fromBufferAttribute(points,i)
  const b=new Vector3().fromBufferAttribute(points,i+2)
  for(let j=0;j<=25;j++){
    const {x,y,z}=a.clone().lerp(b,j/25)
    minGap=Math.min(minGap,y-terrain.elevation(-x,z))
  }
}
assert.ok(points.count>300&&minGap>.024)
console.log('Farm posts and wire clearance (m)',posts.length,minGap)
fence.geometry.dispose()
fence.material.dispose()
for(const g of geometry)g.dispose()
for(const m of new Set(lists.map(m=>m.material)))m.dispose()
texture.dispose();fine.dispose()
console.log('Meadow survey, head and root samples, maximum ground error (m), largest pass before frustum culling',
  {counts,maxError,triangles})

// Read the packed U and V of the clipped, painted triangles. Intersect
// the same nominal centre stripe as tidalPaint, before sub-pixel wear.
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')
const js={exports:{}}
const src=buildSync({stdin:{contents:`
  export {batch} from '../outside-art.js'
  export {createGround} from './ground.js'
  export {roads} from './settlement.js'
`,resolveDir:resolve(__dirname,'../../../../web/iceland')},
  bundle:true,format:'cjs',platform:'node',target:'node20',write:false})
new Function('module','exports','require',src.outputFiles[0].text)(js,js.exports,require)
const {createGround,batch,roads}=js.exports,b=batch()
roads(b,createGround(),{drive(){}})
const mesh=b.geometry(),pos=mesh.attributes.position,uv=mesh.attributes.pattern
const centres=new Map()
const vertex=i=>[uv.getY(i)-2048,uv.getX(i)-.5,-pos.getX(i),pos.getZ(i)]
for(let i=0;i<mesh.index.count;i+=3){
  const ids=[0,1,2].map(k=>mesh.index.getX(i+k))
  if(Math.abs(uv.getZ(ids[0])-1.25)>.0001)continue
  const corners=ids.map(vertex)
  if(corners.every(c=>c[0]<80)||corners.every(c=>c[0]>=1100))continue
  const [a,b,c]=corners
  const dt=b[0]-a[0],du=b[1]-a[1],st=c[0]-a[0],su=c[1]-a[1]
  const det=dt*su-du*st
  if(Math.abs(det)<1e-10)continue
  const ts=corners.map(k=>k[0])
  for(let t=Math.ceil(Math.min(...ts));t<=Math.max(...ts);t++){
    const x=((t-a[0])*su+a[1]*st)/det,y=(-dt*a[1]-du*(t-a[0]))/det
    if(x< -1e-7||y< -1e-7||x+y>1.0000001)continue
    const point=[2,3].map(d=>a[d]+x*(b[d]-a[d])+y*(c[d]-a[d]))
    if(centres.has(t)){
      const [e,n]=centres.get(t)
      assert(Math.hypot(point[0]-e,point[1]-n)<.003,'Disconnected road marking at '+t)
    }
    centres.set(t,point)
  }
}
const out=Array.from({length:1020},(_,i)=>{
  assert(centres.has(80+i),'Missing carriageway at '+(80+i))
  return centres.get(80+i)
})
process.stdout.write(JSON.stringify(out))

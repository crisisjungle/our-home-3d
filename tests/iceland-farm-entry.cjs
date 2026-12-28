// The mapped centreline still owns Route 54. Check the actual terrain
// texture and obstacle registry, including the two joins with the old strips.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {buildSync}=require('esbuild')
const js={exports:{}}
const bundle=buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {entryStrip} from './farm-entry.js'
  export {exitMarker,exitPoint} from './parking-plan.js'
  export {approachPosts} from './roadside.js'
  export {station,roadside} from './road-profile.js'
  export {createGround} from './ground.js'
  export {default as survey} from './map.json'
  export {batch} from '../outside-art.js'
  export {settlement} from './settlement.js'
  export {Scene} from 'three'
`},platform:'node',format:'cjs',target:'node20',write:false,bundle:true})
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {entryStrip,approachPosts,station,roadside,createGround,survey,batch,settlement,Scene}=js.exports
const terrain=createGround(),uniforms={}
const land=settlement(new Scene(),uniforms,terrain)
const {width,height,data}=uniforms.yardPaths.value.image
assert.deepEqual([width,height],[768,2048])
function at(x,z,channel=0){
  const i=Math.floor(4*(z-124)),j=1536+Math.floor(4*(x+96))
  return data[2*(j*width+i)+channel]
}
// Sample at texel centres with the same linear filter as the renderer.
function sample(e,n,ch=0){
  const x=18-.54*e,z=n-31
  const a=(Math.floor(4*x-.5)+.5)/4,b=(Math.floor(4*z-.5)+.5)/4
  const u=4*(x-a),v=4*(z-b)
  const row=j=>(1-u)*at(a,j,ch)+u*at(a+.25,j,ch)
  return (1-v)*row(b)+v*row(b+.25)
}
const ends=new Map([[1197736446,4],[585323712,2]])
for(const [id,,line] of survey.roads){
  const end=ends.get(id)??0
  for(let i=1;i<line.length;i++)assert.equal(entryStrip(id,i),i<=end)
  if(!end)continue
  assert(sample(...line[end])>174,'Open seam at the surviving strip of '+id)
}
const start=survey.roads.find(([id])=>id===1197736446)[2][0]
const origin=station(...start)
assert(Number.isFinite(origin))
const spans=[]
for(const [r,min,max] of [[3.6,12,16],[4.5,10,14],[8,6,9],[12,6,9]]){
  const hit=[]
  for(let i=-160;i<=160;i++){
    const [e,n]=roadside(origin+i*.1,r)
    if(sample(e,n)>154)hit.push(i)
  }
  assert(hit.length*.1>min&&hit.length*.1<max,'Wrong entrance width at '+r)
  assert.equal(hit.at(-1)-hit[0]+1,hit.length,'Split entrance')
  spans.push(hit.length/10)
}
for(let i=-180;i<=180;i++)for(let r=-3.6;r<3.61;r+=.2){
  const [e,n]=roadside(origin+i*.1,r)
  assert(land.height(e,n)<=terrain.elevation(e,n),'Object obstructing Route 54')
  if(r< -3.5)assert(sample(e,n)<55,'Gravel crossed the opposing shoulder')
}
for(const [x,n] of [[7.2,281],[10,295],[12,304],[9,312],[6.5,323]]){
  assert(sample(x,n)>160,'Gap on the farm drive')
  assert(land.height(x,n)<=terrain.elevation(x,n),'Blocked drive')
}
assert(sample(20,302,1)>212&&sample(31,290,1)>212,'Missing turnout')
assert(sample(16.36,292,1)<154,'No grass below the small sign')
// Empty gutters between both insets and the public car park.
for(let e=-22;e<32;e+=.25)for(const k of [0,1]){
  for(const n of [225,229,311,314])assert.equal(at(e,n,k),0)
  if(e>=0)for(const n of [127,175,184])assert.equal(at(e,n,k),0)
}
for(let n=225;n<315;n+=.25)for(const k of [0,1])assert.equal(at(-22,n,k),0)

const objects=[],b=batch()
const exit=js.exports.exitPoint(...js.exports.exitMarker)
assert(land.height(...exit)>=terrain.elevation(...exit)+2.36,'Unregistered parking sign')
const local=(e,n)=>e>0&&e<20&&n>274&&n<320
approachPosts(b,(e,n,w,d,h,c,s)=>{
  if(!local(e,n))return
  objects.push({e,n,h,plate:c!==undefined})
  assert(land.height(e,n)>=h,'Visible obstacle absent from the flight map')
  for(const u of w===.79?[-.44*w,.44*w]:[0])
    assert(at(e+6+(c??0)*u,n-145+(s??0)*u)>55,'No contact shadow at a support')
},terrain)
const stones=objects.filter(p=>!p.plate)
assert.equal(objects.length-stones.length,5)
assert.equal(stones.length,27)
for(const {e,n,h} of stones){
  const rise=h-terrain.elevation(e,n)
  assert(rise>.12&&rise<.8)
}
const {position:p,pattern:q}=b.geometry().attributes
let painted=0,buried=0
for(let i=0;i<p.count;i++){
  const e=-p.getX(i),n=p.getZ(i),y=p.getY(i)
  if(!local(e,n))continue
  if(q.getZ(i)===5){
    painted++
    assert(q.getX(i)>.63&&q.getX(i)<1&&q.getY(i)>0&&q.getY(i)<.55)
  }
  if(q.getZ(i)===4&&q.getX(i)===0&&y<terrain.elevation(e,n)-.09)buried++
}
assert.equal(painted,19)
assert(buried>=stones.length*5)
console.log('Farm entrance',spans,'m,',objects.length,'obstacles,',buried,'buried vertices')

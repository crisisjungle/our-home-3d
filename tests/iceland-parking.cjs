// Rebuild the parking mask and the vehicle batch as the flight does. Check
// the actual meshes, including mirrors, bumpers and tyres on sloping ground.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {buildSync}=require('esbuild')
const bundle=buildSync({stdin:{contents:`
  export {batch} from '../outside-art.js'
  export {createGround} from './ground.js'
  export {carPark} from './parking.js'
  export {point,local,rows,diagonal,parkingMask,inParking,shift,exitPoint,exitMarker,yieldRow} from './parking-plan.js'
  export {gradeParking,padLevel} from './parking-grade.js'
  export {default as survey} from './map.json'
`,resolveDir:resolve(__dirname,'../web/iceland')},
  format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {batch,createGround,point,local,rows,diagonal,parkingMask,inParking,shift,survey,carPark}=js.exports
const width=768,offset=1536,begin=width*2*offset,end=width*2*(offset+512)
const data=new Uint8Array(end+128)
data.fill(117,0,begin)
data.fill(213,end)
parkingMask(data,width,offset)
assert(data.subarray(0,begin).every(v=>v===117),'Mask overwrote the farm drives')
assert(data.subarray(end).every(v=>v===213),'Mask exceeded its reserved rows')
const sample=(x,z,channel=0)=>{
  const [e,n]=point(x,z),u=Math.floor(4*(n-124)),v=Math.floor(4*(e+96))
  assert(u>=0&&u<width&&v>=0&&v<512)
  const [X,Z]=local(e,n)
  assert(Math.hypot(x-X,z-Z)<1e-8)
  return (data[begin+2*(u+v*width)+channel]-154)/52
}
assert.deepEqual(rows.map(a=>a[2]),[22,11,10,4])
for(const [j,[a,b,count,pitch]] of rows.entries()){
  assert(Math.abs(pitch-(j===3?11.21:2.55))<.025)
  for(let i=0;i<count;i++){
    assert(sample((a+b)*.5,(i+.5)*pitch)>1,'Bay centre is on grass or gravel')
  }
}
assert(Math.abs(rows[2][0]-rows[1][0]-3.14)<.02)
for(const z of [-2.5,-7.5])assert(sample(-17.37,z)>1,'Blocked accessible space')
const [start,pitch,tilt]=diagonal
for(let j=0;j<=3;j++)for(let x=-8;x<=8;x++)assert(sample(x,start+pitch*j-tilt*x)>1)
for(const [x,z] of [[-11.2,14],[11.68,4],[.3,-13.49],[-9.22,66],[-2.91,85.66],[6.47,98.55]]){
  assert(sample(x,z)>1.7,'Broken aisle or narrow approach')
}
assert(sample(-15,-27,1)<-1.5,'Gravel over the grass island')
assert(sample(-3,-26,1)>1,'Missing apron near the meadow')
const [id,,[join]]=survey.roads.find(a=>a[0]===818169507)
const [x,z]=local(...join)
assert(inParking(id)&&!inParking(585323710)&&!inParking(13690530))
assert(sample(x,z)>1,'Disconnected from Route 54')
assert(sample(x+3,z+4)<-1,'Junction extends past the far shoulder')
const {exitPoint,exitMarker,yieldRow}=js.exports
const apronAt=(u,v)=>sample(...local(...exitPoint(u,v)))
assert.equal(yieldRow.length,6)
for(const [u,v] of yieldRow){
  for(const du of [-.255,0,.255])assert(apronAt(u+du,v)>.24,'Yield base runs off the exit')
  assert(apronAt(u-.027,v+.6)>.27,'Yield tip crosses the edge line')
}
assert(apronAt(...exitMarker)<-.35,'Give-way pole is in the traffic lane')
// The distance channel saturates at 101/52 metres. Test the full strip.
for(let z=4;z<=32;z+=.25)for(let du=-2.28;du<=2.29;du+=.19)
  assert(apronAt(-6.5+du,z)>.1,'Broken parking connection')

const ground=createGround(),b=batch()
const {gradeParking,padLevel}=js.exports
let controls=0,levelError=0
for(const [a,b,n,pitch] of rows){
  for(let i=0;i<=n;i++)for(let j=0;j<=16;j++){
    const x=a+(b-a)*j/16,z=i*pitch+shift(x)
    levelError=Math.max(levelError,Math.abs(ground.elevation(...point(x,z))-padLevel(x,z)))
    controls++
  }
}
assert(levelError<.055,'Painted area no longer follows the reconstructed pavement')
// Feed a separate copy of the surrounding 4 m grid into the grading
// function. No sample at the southern seam or along Route 54 may move.
const tile={e:-104,n:288,nx:35,ny:45,step:4}
tile.heights=Float32Array.from({length:tile.nx*tile.ny},(_,k)=>
  ground.elevation(tile.e+k%tile.nx*4,tile.n-Math.floor(k/tile.nx)*4))
const prior=tile.heights.slice()
gradeParking(tile)
for(let k=0;k<prior.length;k++){
  const e=tile.e+k%tile.nx*4,n=tile.n-Math.floor(k/tile.nx)*4
  const [x,z]=local(e,n)
  if(n<=120||z>92||x<=-28||x>=32)assert.equal(tile.heights[k],prior[k])
}
let vertices=[],tyres=[],cars=0,contact=0,clearance=Infinity
for(const [fn,count] of [['quad',4],['tri',3],['facet',0]]){
  const original=b[fn]
  b[fn]=(...args)=>{
    vertices.push(...(count?args.slice(0,count):args[0]))
    original(...args)
  }
}
const shades={
  project(){},
  ambient(e,n,w){if(w<.5)tyres.push([e,n])}
}
const occupied=new Set()
carPark(b,ground,shades,(e,n,w,d,h,c,s)=>{
  if(d<4)return
  assert.equal(tyres.length,4)
  const [x,z]=local(e,n)
  const j=rows.findIndex(([a,b])=>(x-a)*(x-b)<0)
  assert(j>=0,'Car outside a parking row')
  const [a,b,count,pitch]=rows[j],i=Math.floor((z-shift(x))/pitch)
  assert(i>=0&&i<count,'Car in a turn, an accessible stall or an aisle')
  assert(!occupied.has(j+'/'+i),'Two vehicles share the same space')
  occupied.add(j+'/'+i)
  const groundGaps=tyres.map(()=>Infinity)
  for(const [X,y,N] of vertices){
    const E=-X,u=(E-e)*c+(N-n)*s,v=(N-n)*c-(E-e)*s
    assert(Math.abs(u)<=w*.5+1e-6&&Math.abs(v)<=d*.5+1e-6&&y<=h+1e-6,
      'Pilot clearance volume does not cover visible bodywork')
    const [px,p]=local(E,N),pz=p-shift(px)
    clearance=Math.min(clearance,px-Math.min(a,b),Math.max(a,b)-px,pz-i*pitch,(i+1)*pitch-pz)
    for(const [k,[tx,tz]] of tyres.entries()){
      if((E-tx)**2+(N-tz)**2<.16**2)groundGaps[k]=Math.min(groundGaps[k],y-ground.elevation(E,N))
    }
  }
  for(const gap of groundGaps){
    assert(gap>-.035&&gap<.012,'Tyre not in contact with terrain')
    contact=Math.max(contact,Math.abs(gap))
  }
  vertices=[]
  tyres=[]
  cars++
})
assert(occupied.has('3/0')&&occupied.has('3/2'),'Missing camper or coach')
assert(clearance>.058,'Bodywork extends over a stripe')
const geometry=b.geometry(),position=geometry.attributes.position
assert(position.array.every(Number.isFinite))
assert(geometry.attributes.pattern.array.every(Number.isFinite))
assert.equal(geometry.index.array.BYTES_PER_ELEMENT,2,'Parking batch exceeds 16-bit indices')
// The last few metres of the island are outside the mask. Check inside
// each draped triangle, including where it crosses a terrain diagonal.
const pattern=geometry.attributes.pattern,indices=geometry.index.array
let walk=0
for(let i=0;i<indices.length;i+=3){
  if(Math.abs(pattern.getZ(indices[i])-1.018)>.0001)continue
  for(let j=0;j<=3;j++)for(let k=0;k<=3-j;k++){
    const weights=[j/3,k/3,1-(j+k)/3]
    let e=0,y=0,n=0
    for(let a=0;a<3;a++){
      const v=indices[i+a],t=weights[a]
      e-=position.getX(v)*t
      y+=position.getY(v)*t
      n+=position.getZ(v)*t
    }
    const gap=y-ground.elevation(e,n)
    assert(gap>.008&&gap<.042,'Gravel walk meets soil or floats above the crossing trail')
    walk++
  }
}
assert(walk>0)
console.log({cars,tyres:cars*4,maxContactOffset:contact,minStripeCentreDistance:clearance,
  vertices:position.count,triangles:geometry.index.count/3,controls,levelError,walk})

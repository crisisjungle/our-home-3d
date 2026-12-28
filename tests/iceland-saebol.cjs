// The vehicle model, the concrete at the curb, the DEM and the soles of
// the walker's shoes must all agree in the same east/north frame.
const assert=require('node:assert/strict')
const path=require('node:path')
const src=require('esbuild').buildSync({stdin:{contents:`
  export {batch} from '../outside-art.js'
  export {createGround} from './ground.js'
  export {footing} from './footing.js'
  export {saebolRoads} from './saebol-road.js'
  export {driveways,parked,streetCars} from './saebol-drives.js'
  export {saebolVillage} from './saebol.js'
  export {saebolYards} from './saebol-yards.js'
  export {streetTiles,streetShadows,atlasHeight} from './saebol-sun.js'
  export * from './saebol-plan.js'
`,resolveDir:path.resolve(__dirname,'../web/iceland')},
  platform:'node',format:'cjs',target:'node20',loader:{'.webp':'empty'},write:false,bundle:true})
const mod={exports:{}}
new Function('module','exports','require',src.outputFiles[0].text)(mod,mod.exports,require)
const {batch,createGround,footing,saebolRoads,driveways,parked,streetCars,saebolVillage,
  saebolYards,streetTiles,streetShadows,atlasHeight,saebolLots,streetLots,rebuilt,streetFootprints,townUV,townEN}=mod.exports
const ground=createGround()
const grid=require('../web/iceland/saebol-grid.json')
const {e:west,n:north,pitch,nx,ny}=grid
assert.equal(ground.spacing(2140,-80,2150,-70),pitch)
let seam=0,cells=0
for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const e=west+i*pitch,n=north-j*pitch,h=ground.elevation(e,n)
  const [x,z]=townEN(...townUV(e,n))
  assert(Math.hypot(e-x,n-z)<1e-8)
  if(!i||!j||i===nx-1||j===ny-1){
    seam=Math.max(seam,Math.abs(h-ground.townBase(e,n)))
    assert(Math.abs(h-ground.elevation(e+(i?1:-1)*1e-5,n+(j?-1:1)*1e-5))<.0001)
  }
  if(i===nx-1||j===ny-1)continue
  const se=ground.elevation(e+pitch,n-pitch)
  const pair=ground.elevation(e+pitch,n)+ground.elevation(e,n-pitch)
  for(const t of [1/3,2/3]){
    const y=ground.elevation(e+t*pitch,n-t*pitch)
    assert(Math.abs(y-(pair+(t<.5?h:se))/3)<1e-6,'Town triangulation at '+[e,n])
    cells++
  }
}
assert(seam<1e-4)
for(let u=71;u<89;u+=.25)for(let v=119;v<137;v+=.25){
  assert(ground.elevation(...townEN(u,v))<.05,'Dry rock in open water at '+[u,v])
}
assert.equal(saebolLots.length,20)
assert.equal(streetLots.length,28)
assert.equal(streetFootprints.length,59)
for(const {ids} of streetLots)for(const id of ids)assert(rebuilt.has(id))
assert(rebuilt.has(992429891))
const houses=batch(),garden=batch(),curb=batch(),glass=[],boxes=[]
const obstacle=(e,n,w,d,y,c=1,s=0)=>{
  assert([e,n,w,d,y,c,s].every(Number.isFinite))
  assert(w>0&&d>0&&Math.abs(c*c+s*s-1)<1e-6)
  boxes.push([e,n,w,d,y,c,s])
}
const shade={tree(){},project(){},light(){},ambient(){}}
saebolRoads(curb,ground,null,()=>{})
const grade=driveways(curb,ground),paving=curb.geometry()
const surface=footing(ground,{traverse:cb=>cb({isMesh:true,userData:{footing:'path'},geometry:paving})})
// Capture only the tread rings, before conversion to floats. Compare
// the lowest point at each axle end to the rendered triangles, including
// the public asphalt under the single car parked parallel to the street.
let tread=[],wheels=0,errors=[]
const quad=houses.quad
houses.quad=(a,b,c,d,col,light,...uv)=>{
  if(col===0x242322&&light===.59)tread.push(a,b,c,d)
  quad(a,b,c,d,col,light,...uv)
}
streetCars(houses,grade,shade,(e,n,w,d,y,c,s)=>{
  const ix=boxes.length
  obstacle(e,n,w,d,y,c,s)
  const [u,v]=townUV(e,n)
  assert(Math.hypot(u-parked[ix][0],v-parked[ix][1])<1e-6)
  const low=[Infinity,Infinity,Infinity,Infinity]
  for(const [x,h,z] of tread){
    const E=-x-e,N=z-n,k=+(E*c+N*s>0)+2*+(N*c-E*s>0)
    low[k]=Math.min(low[k],h-surface.sample(-x,z).h)
  }
  for(const gap of low){
    assert(Number.isFinite(gap))
    errors.push([ix,+gap.toFixed(5)])
    wheels++
  }
  tread=[]
})
houses.quad=quad
assert.equal(parked.length,30)
assert.equal(wheels,4*parked.length)
const bad=errors.filter(([,delta])=>delta<-.03||delta>.003)
assert.deepEqual(bad,[],'Tyre contact outside tolerance on paved surface')
// Each opening has one backing plane, even when it has many panes.
// Read those planes in the local street frame before batch.frame()
// rotates the geometry. Check both adjacent wings and opposed reveals.
const openings=[]
houses.quad=(a,b,c,d,tint,...etc)=>{
  if(tint===0x292825){
    const u=-a[0],v=a[2],x=-b[0],z=b[2]
    const east=Math.abs(z-v)<1e-6
    if(east||Math.abs(u-x)<1e-6){
      const range=east?[u,x]:[v,z]
      openings.push({east,y:[a[1],c[1]],plane:east?v:u,
        direction:Math.sign(range[1]-range[0]),range:range.sort((a,b)=>a-b)})
    }
  }
  quad(a,b,c,d,tint,...etc)
}
const levels=saebolVillage(houses,ground,shade,glass,obstacle)
houses.quad=quad
const overlap=(a,b)=>Math.min(a[1],b[1])-Math.max(a[0],b[0])
assert(openings.length>=400)
for(const [i,a] of openings.entries()){
  // The first floor at the road is a partial basement at the back.
  // Verify the lower edge of the actual rendered backing, including
  // each jamb. The floor plan's north doors have a separate stoop.
  for(const t of [0,.25,.5,.75,1]){
    const d=a.range[0]*(1-t)+a.range[1]*t
    const u=a.east?d:a.plane,v=a.east?a.plane:d
    if(u< -283||u> -170||v> -134.6||v< -146)continue
    assert(a.y[0]>ground.elevation(...townEN(u,v))+.09,'Window in hillside '+[u,v])
  }
  for(const b of openings.slice(i+1)){
    if(a.east!==b.east||Math.abs(a.plane-b.plane)>.16||a.direction!==b.direction)continue
    assert(overlap(a.y,b.y)<=0||overlap(a.range,b.range)<=0,'Intersecting window frames at '+a.plane)
  }
  for(const {site,parts} of streetLots)for(const [l,r,s,n,shape] of parts){
    if(shape==='hex')continue
    const walls=[[l+.23,r-.23],[s+.23,n-.23]]
    const [p,q]=walls[+a.east]
    if(a.plane<p||a.plane>q)continue
    assert(overlap(a.range,walls[+!a.east])<=0,'Opening buried inside a wing of '+site)
  }
}
assert.equal(levels.size,streetLots.length)
for(const h of levels.values())assert(h>0&&h<25)
const roofs=boxes.length-parked.length
assert.equal(roofs,streetFootprints.length+1)
saebolYards(houses,garden,ground,shade,obstacle,levels)
const meshes=[houses.geometry(),garden.geometry(),paving].map(geometry=>{
  for(const a of Object.values(geometry.attributes))assert(a.array.every(Number.isFinite))
  return {geometry}
})
const width=2048,height=atlasHeight,data=new Uint8Array(width*height*4)
const atlas={image:{width,height,data}}
streetShadows(atlas,meshes)
const counts=streetTiles.map(()=>[0,0,0])
for(let i=0;i<data.length;i+=4){
  if(!(data[i]||data[i+1]||data[i+2]||data[i+3]))continue
  const x=i/4%width,y=Math.floor(i/4/width)
  const window=streetTiles.findIndex(([,,,,u,v,w,h])=>x>=u+w&&x<u+2*w&&y>=v&&y<v+h)
  assert(window>=0,'Street depth escaped into existing shadows')
  for(let k=0;k<3;k++)if(data[i+k])counts[window][k]++
  assert.equal(data[i+3],0)
}
assert(counts[0].every(q=>q>120000))
assert(counts[1].every(q=>q>10000))
console.log('Sæból',{cells,seam,roofs,wheels,openings:openings.length,lights:glass.length,boxes:boxes.length,counts})

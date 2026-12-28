/* Exercise the actual cabin meshes, light maps and collision queries.
 * No browser, photographs or generated survey files are required. */
const assert=require('node:assert/strict')
const path=require('node:path')
const {buildSync}=require('esbuild')
const mod={exports:{}}
const src=buildSync({stdin:{resolveDir:path.resolve(__dirname,'../web/iceland'),contents:`
  export {createGround} from './ground.js'
  export {settlement} from './settlement.js'
  export {footing} from './footing.js'
  export * from './site-cottages.js'
  export {bands} from './pasture-bands.js'
  export {Scene} from 'three'
`},platform:'node',format:'cjs',target:'node20',write:false,bundle:true})
new Function('module','exports','require',src.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,settlement,cottageSites,placeCottage,bands,Scene}=mod.exports
const {westSpur,eastSpur,cottageApproach,apronStart,rearLip,eaveLip,porchDepth,sideDeck,
  bathLength,bathDepth,bathRise,screenPitch,bathDoorOffset,bathLampX,kitchen,
  footing,porchApproach,gateX}=mod.exports
const survey=require('../web/iceland/map.json')
const scene=new Scene(),uniforms={},ground=createGround()
const town=settlement(scene,uniforms,ground)
const floorMap=footing(ground,scene)
const timber=scene.getObjectByName('Hálsaból · 两座木屋与白色农舍').geometry.attributes
const glass=scene.children.find(t=>t.geometry?.attributes.room).geometry.attributes
const meadow=scene.getObjectByName('Hálsaból · 草坡和院坪边缘').geometry
const landing=scene.getObjectByName('Hálsaból · 车库和木廊前的坡道').geometry
const paths=uniforms.yardPaths.value.image,shadow=uniforms.houseShade.value.image
const close=(a,b,tol=.0001)=>assert.ok(Math.abs(a-b)<tol,`${a} differs from ${b}`)
const mask=(e,n,ch=0)=>paths.data[2*(Math.floor(4*(n-367))*paths.width+Math.floor(4*(e+196)))+ch]

// Close aggregate must stay attached to the graded pads. It is visual
// relief only. There should be no per-pebble nodes in the walking index.
const gravel=scene.children.filter(o=>o.name==='Hálsaból · 院路碎石')
let pieces=0
for(const {geometry:g} of gravel){
  assert.ok(g.isInstancedBufferGeometry)
  const {anchor,shape}=g.attributes
  assert.equal(anchor.count,g.instanceCount)
  pieces+=anchor.count
  for(let i=0;i<anchor.count;i+=37){
    const e=-anchor.getX(i),n=anchor.getZ(i),h=anchor.getY(i)
    assert.ok(anchor.getW(i)<.052&&shape.getZ(i)<.039)
    const floor=floorMap.sample(e,n,h-.175)
    assert.ok(h<=floor.h+.002,`loose gravel above pad at ${e}, ${n}`)
  }
}
assert.ok(pieces>0&&pieces<30000&&gravel.length<=4)
assert.ok(!floorMap.names.includes('Hálsaból · 院路碎石'))

// The original OSM records remain available. The adjacent white farm,
// swing and lower junction are outside both correction footprints.
for(const row of survey.houses)if(!cottageSites.some(s=>s.id===row[0]))assert.equal(placeCottage(row),row)
assert.deepEqual(cottageSites.map(s=>[s.id,s.e,s.n]),[[223927330,-66.1,630.5],[223927480,-89.7,648.7]])
close(ground.elevation(-67.8264,645.5332),25.822,.01)
close(ground.elevation(-98.6,581.4),16.58,.01)
for(const [slot,s] of cottageSites.entries()){
  const {id,e,n,angle,w,half,deck}=s,c=Math.cos(angle),t=Math.sin(angle)
  const world=(x,z)=>[e-c*x-t*z,n-t*x+c*z]
  const local=(E,N)=>[(e-E)*c-(N-n)*t,(e-E)*t+(N-n)*c]
  const left=-w/2,right=w/2-rearLip,north=-half-sideDeck
  const [X,Z]=world(left,0),origin=uniforms.cottageDeck.value[slot]
  close(origin.x,-X);close(origin.y,Z);close(origin.z,deck);close(origin.w,half)
  const axis=uniforms.cottageAxis.value[slot]
  close(axis.x,c);close(axis.y,-t);close(axis.z,right-left)
  const [u,v]=apronStart(slot===1,half),entry=(slot?westSpur:eastSpur).at(-1)
  assert.deepEqual(world(left+u,v),entry)
  // Use the same gravel turn and stair as a walker arriving at the fork.
  // Keep the previous floor on the way back, including under the eaves.
  const gate=gateX(w)
  const approach=[...(slot?westSpur:eastSpur).slice(0,-1),
    ...porchApproach(slot===1,w,half).map(([x,z])=>world(x,z)),
    world(gate,north+.77),world(left+.97,north+.77),world(left+.97,0)]
  let foot=floorMap.sample(...approach[0])
  const startH=foot.h
  for(const [turn,route] of [approach,[...approach].reverse()].entries()){
    for(let i=1;i<route.length;i++){
      const [e0,n0]=route[i-1],[e1,n1]=route[i]
      const steps=Math.ceil(Math.hypot(e1-e0,n1-n0)/.042)
      const de=(e1-e0)/steps,dn=(n1-n0)/steps
      for(let j=1;j<=steps;j++){
        foot=floorMap.walk(e0+de*j,n0+dn*j,foot,de,dn)
        assert.ok(foot,`blocked path for ${id} at ${e0+de*j}, ${n0+dn*j}`)
      }
    }
    if(!turn)assert.equal(foot.kind,'wood')
    close(foot.h,turn?startH:deck,.003)
  }
  const tile=(672+192*slot)*shadow.width+1632
  assert.ok(shadow.data[4*tile+2]>32,'missing deck contact shadow')
  for(let i=0;i<3;i++){
    const lamp=uniforms.lamps.value[slot*3+i]
    const [x,z]=local(-lamp.x,lamp.z)
    if(!i){close(x,bathLampX(w));close(z,-half-.223);close(lamp.y,deck+1.833)}
    else close(Math.abs(z),half-.241)
    assert.ok(lamp.y>deck&&lamp.y<deck+2)
  }
  // Verify the apron and the DEM under the actual deck, including its
  // north return. The bath has its own higher platform behind the stair.
  const floor=(x,z)=>x>=left&&x<=right&&z<=half&&
    (z>=-half||x<=right-bathLength&&z>=north)
  let gap=Infinity
  for(let i=0;i<=90;i++)for(let j=0;j<=76;j++){
    const x=left+(right-left)*i/90,z=north+(half-north)*j/76
    if(floor(x,z))gap=Math.min(gap,deck-ground.elevation(...world(x,z)))
  }
  for(const mesh of [meadow,landing]){
    const p=mesh.attributes.position
    for(let i=0;i<p.count;i++)if(floor(...local(-p.getX(i),p.getZ(i))))gap=Math.min(gap,deck-p.getY(i))
  }
  assert.ok(gap>.25&&gap<.46,`bad floor clearance ${gap}`)
  const corners=new Set(),slats=new Set()
  let bathGap=Infinity
  for(let i=0;i<=36;i++)for(let j=0;j<=32;j++){
    const point=world(right-bathLength*i/36,-half-bathDepth*j/32)
    bathGap=Math.min(bathGap,deck+bathRise-ground.elevation(...point))
  }
  assert.ok(bathGap>.15&&bathGap<.38,`bad bath clearance ${bathGap}`)
  let clearance=Infinity
  for(let i=0;i<timber.position.count;i++){
    const p=timber.position,E=-p.getX(i),N=p.getZ(i),y=p.getY(i)
    const [x,z]=local(E,N)
    if(Math.abs(x)>w/2+.41||Math.abs(z)>half+3.35)continue
    clearance=Math.min(clearance,town.height(E,N)-y)
    // The rear slats terminate at the wall. Count the underside of
    // each board above the bath, excluding the chamfer and the cap.
    if(Math.abs(z+half)<.0001&&Math.abs(x-right+.04)<.031){
      const j=(y-deck-bathRise)/screenPitch
      if(j>-.001&&Math.abs(j-Math.round(j))<.001)slats.add(Math.round(j))
    }
    if(Math.abs(timber.pattern.getZ(i)-3.4)<.0001&&Math.abs(z)>1){
      close(Math.abs(x),w/2);close(Math.abs(z),half+eaveLip)
      close(y-deck,2.769-.972*eaveLip/half)
      corners.add(2*Math.sign(x)+Math.sign(z))
    }
  }
  assert.equal(corners.size,4)
  assert.equal(slats.size,12)
  assert.ok(clearance>0&&clearance<.1,`antenna clearance ${clearance}`)
  const faces=[]
  let northWindow=false
  for(let i=0;i<glass.position.count;i+=4){
    const [x,z]=local(-glass.position.getX(i),glass.position.getZ(i))
    if(Math.abs(x)>5.5||Math.abs(z)>6)continue
    const face=glass.axis.getZ(i)
    faces.push(face)
    if(face!==2){
      close(glass.local.getX(i),x-left);close(glass.local.getZ(i),z)
      close(glass.local.getY(i),glass.position.getY(i)-deck)
      if(z < -half&&face===0){
        northWindow=true
        close(x+kitchen.width/2,left+porchDepth+kitchen.offset)
        close(glass.local.getY(i),kitchen.sill)
        close(glass.size.getX(i),1.66);close(glass.size.getY(i),1.73)
      }
    }else{
      close(x+glass.size.getX(i)/2,right-bathDoorOffset)
      close(glass.local.getX(i),x-right)
      close(glass.local.getZ(i),bathDepth+z+half)
      close(glass.local.getY(i),glass.position.getY(i)-deck-bathRise)
    }
  }
  assert.ok(northWindow,'missing kitchen window')
  assert.deepEqual(faces.sort(),[0,0,0,0,0,0,1,1,1,2])
  console.log(id,'deck gap',gap.toFixed(3),'m, bath',bathGap.toFixed(3),'m, antenna clearance',clearance.toFixed(3),'m')
}

// Continuous gravel through both turns. No phantom road at the previous
// centreline. The collision envelope rises smoothly near each cottage.
const start=survey.roads.find(r=>r[0]===293998394)[2][0]
assert.deepEqual(start,[-98.6,581.4])
// No square end cap where the coastal footpath joins the cottage drive.
// It shares the yard gravel without acquiring a pair of tyre tracks.
const coast=survey.roads.find(r=>r[0]===174192948)[2].slice(0,5)
assert.deepEqual(coast[0],start)
let step=floorMap.sample(...start)
// Pass just north of the solid yellow post at (-101.56, 583).
const coastWalk=[start,[-101.56,583.53],[-104,584.81],...coast.slice(1)]
for(const route of [coastWalk,[...coastWalk].reverse()]){
  for(let i=1;i<route.length;i++){
    const [e,n]=route[i-1],[x,z]=route[i]
    const count=Math.ceil(Math.hypot(x-e,z-n)/.08)
    const de=(x-e)/count,dn=(z-n)/count
    for(let j=1;j<=count;j++){
      const E=e+j*de,N=n+j*dn
      assert.ok(mask(E,N)>170,`gap in coastal path at ${E}, ${N}`)
      if(E< -110)assert.equal(mask(E,N,1),0)
      step=floorMap.walk(E,N,step,de,dn)
      assert.ok(step,`blocked coastal path at ${E}, ${N}`)
    }
  }
}
assert.equal(westSpur[0],cottageApproach.at(-1))
assert.equal(eastSpur[0],cottageApproach.at(-1))
assert.equal(mask(-91.65,612),0)
let grade=0
for(const path of [[start,...cottageApproach],westSpur,eastSpur]){
  for(let i=1;i<path.length;i++){
    const [e,n]=path[i-1],[E,N]=path[i],dx=E-e,dz=N-n,len=Math.hypot(dx,dz)
    const count=Math.ceil(len*8)
    assert.ok(len>1)
    let last
    for(let j=0;j<=count;j++){
      const x=e+dx*j/count,z=n+dz*j/count
      assert.equal(mask(x,z),255)
      for(const k of [-.9,.9])assert.ok(mask(x+k*dz/len,z-k*dx/len)>151)
      const h=Math.max(ground.elevation(x,z),town.height(x,z))
      if(j)grade=Math.max(grade,Math.abs(h-last)*count/len)
      last=h
    }
  }
}
assert.ok(grade<.79,`clearance changed by ${grade} m/m`)
for(const line of bands)for(const [e,n] of line.slice(1,-1)){
  assert.ok(mask(e,n,1)>138)
  assert.equal(mask(e,n,0),0)
}
// Test low over the actual turf faces, between lattice vertices.
const pos=meadow.attributes.position,index=meadow.index
let raised=0,maximum=0
for(let i=0;i<index.count;i+=3){
  const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
  if(pos.getX(a)>55&&pos.getZ(a)>612)continue
  const e=-(pos.getX(a)+pos.getX(b)+pos.getX(c))/3,n=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3
  const y=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3,lift=y-ground.elevation(e,n)
  if(lift<.015)continue
  assert.equal(mask(e,n),0)
  assert.ok(town.height(e,n)>=y-.0001)
  maximum=Math.max(maximum,lift)
  raised++
}
assert.ok(raised>1000&&maximum<.21)
console.log('Cottage approaches',grade.toFixed(3),'m/m, raised turf',raised,'faces, max',maximum.toFixed(3),'m')

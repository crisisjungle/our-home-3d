// Use the same centreline, mitres, mesh batch and terrain as the flight.
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')
const bundle=buildSync({stdin:{contents:`
  export {batch} from '../outside-art.js'
  export {createGround} from './ground.js'
  export {roads} from './settlement.js'
  export {axis,tidalBridge} from './paving.js'
  export {position,length,level,median,ux,uz} from './causeway.js'
  export {roadside} from './road-profile.js'
  export {Scene,Vector3,Raycaster} from 'three'
  export {lowBridge,walkHeight,footpath} from './footbridge.js'
`,resolveDir:resolve(__dirname,'../web/iceland')},
  format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {createGround,batch,roads}=js.exports
const ground=createGround(),b=batch()
roads(b,ground,{drive(){}})
const road=b.geometry(),pos=road.attributes.position,uv=road.attributes.pattern
let samples=0,min=Infinity,max=-Infinity,length=0,marks=0,overWater=0
let paths=0,risers=0
const treads=new Set()
const at=i=>[pos.getX(i),pos.getY(i),pos.getZ(i)]
// Verify the full carriageway and both shoulders through each bend. Even
// if the vertices are all above the terrain, an edge or face can cut it.
for(let i=0;i<road.index.count;i+=3){
  const v=[0,1,2].map(n=>road.index.getX(i+n))
  if(Math.abs(uv.getZ(v[0])-.31)<1e-4){
    const p=v.map(at)
    const y=p.map(a=>a[1])
    if(Math.max(...y)===Math.min(...y)){
      treads.add(y[0])
      for(const [x,h,n] of p)assert(h-ground.elevation(-x,n)>.025,'Soil covering a tread')
    }else{
      assert(Math.abs(Math.max(...y)-Math.min(...y)-.11)<.00001)
      risers++
    }
  }
  if(Math.abs(uv.getZ(v[0])-1.018)<1e-4){
    const p=v.map(at)
    if(p.every(([x,,n])=>Math.abs(x)<111&&Math.abs(n)<69)){
      const [x,y,n]=p[0].map((a,i)=>(a+p[1][i]+p[2][i])/3)
      const h=js.exports.walkHeight(ground,-x,n)
      assert(y-h>.037,'Unpaved trail buried in a bank')
      paths++
    }
  }
  if(Math.abs(uv.getZ(v[0])-1.201)<1e-4){
    for(const [x,y,z] of v.map(at)){
      const [s]=js.exports.axis(-x,z),t=s-js.exports.length*.5
      if(Math.abs(t)<4.2)assert(y>js.exports.level(t)-.475,'Shoulder below the bridge soffit')
    }
  }
  if(Math.abs(uv.getZ(v[0])-1.25)>1e-4)continue
  const [a,c,d]=v.map(at)
  if(Math.hypot(a[0],a[2])>1400)continue
  const area=Math.abs((a[0]-d[0])*(c[2]-d[2])-(a[2]-d[2])*(c[0]-d[0]))*.5
  length+=area/7.2
  for(const k of v){
    const u=uv.getX(k)
    assert(u>=-1e-5&&u<1.00001)
    if(u>.02&&u<.98)marks++
  }
  for(let j=0;j<=5;j++)for(let k=0;k<=5-j;k++){
    const [x,y,z]=a.map((v,m)=>(v*(5-j-k)+c[m]*j+d[m]*k)/5)
    const h=ground.elevation(-x,z)
    const gap=y-Math.max(.53,h)
    const [t,r]=js.exports.axis(-x,z)
    if(t>4&&t<21&&Math.abs(r)<3.3){
      assert(y>2.98&&y<3.42)
      overWater++
    }
    const pier=t> -33&&t<57&&Math.abs(r)<7
    if(gap<.091||(!pier&&gap>.093))assert.fail('Incorrect asphalt at '+JSON.stringify({east:-x,north:z,h,gap}))
    if(pier)continue
    min=Math.min(min,gap);max=Math.max(max,gap);samples++
  }
}
assert(length>2500&&samples>26000&&marks>1600&&overWater>800)
console.log('Bridge deck over the tidal channel',overWater,'samples')
console.log('Route 54',Math.round(length),'m of road,',samples,'samples, clearance in metres',min.toFixed(5),max.toFixed(5))
road.dispose()

// The direction and grade of the bridge must both be continuous through
// the map joins. Check the position used by the paint against the verge
// generator in projected bridge coordinates, including the curved parts.
{
  const {position,length,median,level,roadside,axis}=js.exports
  const [e,n]=roadside(0,0),[E,N]=position(0,0)
  assert(Math.hypot(e-E,n-N)<1e-6,'Bridge midpoint moved')
  for(let t=-20;t<=20;t+=.05){
    const [s,r]=axis(...roadside(t,0)),u=s-length*.5
    assert(Math.abs(r-median(u))<.00012,'Road and bridge axes diverge')
    for(const f of [level,median]){
      assert(Math.abs(f(u-.1)+f(u+.1)-2*f(u))<.00005,'Abrupt join at '+u)
    }
  }
}

// In the summit view the old 20 m coast produced multi-metre steps
// even on adjacent half-metre transects. Follow the actual sea surface
// intersection on the western side of the fjord.
{
  let last
  for(let n=3020;n<=3720;n+=.5){
    let west=-1440,east=-540
    assert(ground.elevation(west,n)>0&&ground.elevation(east,n)<0)
    for(let j=0;j<20;j++){
      const e=(west+east)*.5
      if(ground.elevation(e,n)<0)east=e
      else west=e
    }
    if(last!==undefined)assert(Math.abs(west-last)<.65,'Stepped shoreline at N'+n)
    last=west
  }
  for(const s of [-1136,-1081,-1071,-1006]){
    const height=d=>ground.elevation(...js.exports.roadside(s,-d))
    assert(height(9.5)>height(7)+.2,'Missing ditch bank at '+s)
  }
  // Contact on triangle centres checks both the selected elevation layer
  // and the diagonal used by the renderer, including partially wet cells.
  const terrain=ground.build(null)
  for(const name of ['峡湾 · 西北砾岸','54 号公路 · 西弯排水沟']){
    let faces=0
    for(const tile of terrain.children){
      if(tile.name!==name)continue
      const p=tile.geometry.attributes.position,ix=tile.geometry.index.array
      for(let i=0;i<ix.length;i+=3){
        const coord=f=>(p[f](ix[i])+p[f](ix[i+1])+p[f](ix[i+2]))/3
        const h=ground.elevation(-coord('getX'),coord('getZ'))
        assert(Math.abs(coord('getY')-h)<.0001,'Incorrect collision surface on '+name)
        faces++
      }
    }
    assert(faces>1000,'Missing terrain for '+name)
  }
  terrain.traverse(m=>m.geometry?.dispose())
}

// Survey 2855610, frames 350 and 380–381. The higher shoulder in these
// two bends faces the sea. The original 4 m cells mixed it with the verge.
for(const station of [-1111.02,-435.7]){
  const at=r=>ground.elevation(...js.exports.roadside(station,r))
  const rise=at(3)-at(-3)
  assert(rise>.09&&rise<.27,'Crossfall inverted or too steep at '+station)
}

// The cut shoulder should not cause a repeated vertical kink in the
// two painted edge stripes every time they cross a 4 m DEM triangle.
for(const r of [-3.14,3.14]){
  const height=s=>ground.elevation(...js.exports.roadside(s,r))
  let error=0,n=0
  for(let s=-424;s<=-264;s+=.25){
    error+=(height(s-1.25)+height(s+1.25)-2*height(s))**2
    n++
  }
  assert(Math.sqrt(error/n)<.025,'Roadside grading left a serrated edge')
}

// Inspect the generated carriageway bridge separately from the footbridge.
// The ray checks describe the physical opening for the inspection camera.
// The much taller airship has to clear the deck and its rails from above.
{
  const {Scene,Vector3,Raycaster,position,length,axis,ux,uz,level,tidalBridge}=js.exports
  const scene=new Scene(),uniforms={},wire=batch(),obstacles=[]
  tidalBridge(wire,(...args)=>obstacles.push(args),ground,scene,uniforms)
  // The fence between the highway and the old trail has to leave both
  // stock entrances open. Check the spans as well as the timber posts.
  const fence=wire.geometry(),net=scene.getObjectByName('54 号公路 · 牧场围网').geometry
  const spans=net.attributes.position
  let wireGap=Infinity,gravel=0
  for(let i=0;i<net.index.count;i+=6){
    const a=net.index.getX(i),b=net.index.getX(i+2)
    for(let j=0;j<=10;j++){
      const point=f=>spans[f](a)+(spans[f](b)-spans[f](a))*j/10
      const gap=point('getY')-ground.elevation(-point('getX'),point('getZ'))
      wireGap=Math.min(wireGap,gap)
    }
  }
  assert(net.index.count>1000&&wireGap>.01,'A lower wire cuts through the turf')
  for(let i=0;i<fence.index.count;i+=3){
    const a=fence.index.getX(i)
    if(Math.abs(fence.attributes.pattern.getZ(a)-1.205)>.0001)continue
    const b=fence.index.getX(i+1),c=fence.index.getX(i+2),p=fence.attributes.position
    const mid=f=>(p[f](a)+p[f](b)+p[f](c))/3
    const gap=mid('getY')-ground.elevation(-mid('getX'),mid('getZ'))
    assert(Math.abs(gap-.026)<.0002,'Gravel detached from ditch')
    gravel++
  }
  assert(gravel>1000)
  console.log('West bend',gravel,'gravel triangles, minimum fence clearance',wireGap.toFixed(3),'m')
  const branch=new Set([64526786,223927505,1281230520,1281230522,585323713])
  let fences=0
  for(const [id,width,line] of require('../web/iceland/map.json').roads){
    if(!branch.has(id))continue
    for(let j=1;j<line.length;j++){
      const [e,n]=line[j-1],[E,N]=line[j],dx=E-e,dz=N-n
      for(const vertices of [fence.attributes.position,spans])for(let i=0;i<vertices.count;i++){
        if(vertices!==spans&&fence.attributes.pattern.getZ(i))continue
        const x=-vertices.getX(i),z=vertices.getZ(i)
        if(x<Math.min(e,E)-3||x>Math.max(e,E)+3||z<Math.min(n,N)-3||z>Math.max(n,N)+3)continue
        const t=Math.max(0,Math.min(1,((x-e)*dx+(z-n)*dz)/(dx*dx+dz*dz)))
        assert(Math.hypot(x-e-t*dx,z-n-t*dz)>width/2+.2,'Fencing obstructs way '+id)
        fences++
      }
    }
  }
  assert(fences>0)
  fence.dispose()
  const slab=scene.children.find(m=>m.name==='Kirkjufellsá · 54 号公路桥')
  const stone=scene.children.find(m=>m.name==='54 号公路 · 抛石护坡')
  const rail=[[],[]],posts=[new Set(),new Set()],yellow=new Set(),sign=[]
  for(const m of [slab,stone]){
    const {position:p,pattern:q}=m.geometry.attributes
    for(let i=0;i<p.count;i++){
      const e=-p.getX(i),n=p.getZ(i),h=p.getY(i)
      const [s,r]=axis(e,n),t=s-length*.5,d=Math.abs(r),kind=q.getZ(i)
      assert(Number.isFinite(t+r+h))
      if(m===stone){
        if(d<3.9&&Math.abs(t)<13.25)assert(h<2.93,'Rock through a bridge approach')
        if(d<9.16&&h>0)assert(Math.abs(t)>=4+.735*Math.max(0,d-3.54),'Rock through a wing wall')
        continue
      }
      if(kind===5&&e>300)sign.push([t,r,h])
      if(Math.abs(t)>12)continue
      const k=+(r>0)
      if(kind===3){
        assert(Math.abs(Math.abs(t)-7.7)<.1&&d>3.22&&d<3.76)
        yellow.add(Math.sign(t)+','+k)
      }
      if(kind===2&&d<4){
        assert(d>3&&h<level(t)+.82,'Invalid W-beam profile')
        rail[k].push(t)
        if(h<level(t)+.2)posts[k].add(Math.round(t/3.29))
      }
    }
  }
  for(let i=0;i<2;i++){
    assert(Math.abs(Math.max(...rail[i])-7.3)<.12&&Math.abs(Math.min(...rail[i])+7.3)<.12)
    assert.deepEqual([...posts[i]].sort((a,b)=>a-b),[-2,-1,0,1,2])
  }
  assert.equal(yellow.size,4)
  assert.equal(sign.length,4)
  for(const [t,r,h] of sign)assert(Math.abs(t+6)<.2&&r>4.48&&r<5.68&&h-level(t)>1.58&&h-level(t)<1.88)
  assert(obstacles.some(([e,n,,d,h])=>Math.hypot(e-417.15,n+5.95)<.1&&d>15&&h>=4.22))
  const up=new Raycaster(new Vector3(),new Vector3(0,1,0))
  let checks=0,clear=Infinity
  for(let t=-3.75;t<=3.75;t+=.25)for(let r=-3.25;r<=3.25;r+=.25){
    const [e,n]=position(t,r)
    assert(ground.elevation(e,n)<-.31,'Tidal channel obstructed')
    up.ray.origin.set(-e,0,n)
    const hit=up.intersectObject(slab,false)[0]
    assert(hit,'Missing deck underside')
    clear=Math.min(clear,hit.distance)
    checks++
  }
  assert(clear>2.25)
  const across=new Raycaster(new Vector3(),new Vector3(uz,0,ux),0,24)
  for(let t=-3.5;t<=3.5;t+=.5)for(const h of [.4,1.16,2.12]){
    const [e,n]=position(t,-12)
    across.ray.origin.set(-e,h,n)
    assert.equal(across.intersectObjects([slab,stone],false).length,0,'Blocked tidal passage')
  }
  console.log('Kirkjufellsá',checks,'deck samples, minimum clearance',clear.toFixed(3),'m, 45 clear passages')
  for(const m of scene.children)m.geometry.dispose()
  for(const mat of new Set(scene.children.map(m=>m.material)))mat.dispose()
  uniforms.tidalDepth.value.dispose()
}
assert.equal(treads.size,9)
assert.equal(risers,18)
assert(paths>1400)
// Constrain the bend entering the old car park to the independent
// centreline picks in the 2021 orthophoto, not the displaced OSM spur.
const [spur,width,line]=require('../web/iceland/map.json').roads.find(way=>way[0]===585323709)
const adjusted=js.exports.footpath(spur,line,width)
assert(adjusted.localPath)
for(const [e,n] of [[-26.5,50.8],[-40.7,36.3],[-59.4,22.1],[-78.9,12.7],[-94.6,4.4]]){
  assert(adjusted.coords.some(([x,z])=>Math.hypot(x-e,z-n)<.2))
}
const deck=batch()
let obstacle
js.exports.lowBridge(deck,{ambient(){}},(...p)=>obstacle=p)
const [e,n,w,d,top]=obstacle
assert(Math.hypot(e+10.38,n+1.935)<1e-5&&w>3.72&&d>8.4&&d<9.1&&top>22.36)
const geometry=deck.geometry(),p=geometry.attributes.position,style=geometry.attributes.pattern
const ends=[]
for(let i=0;i<p.count;i++)if(Math.abs(style.getZ(i)-1.13)<1e-5){
  ends.push([-p.getX(i),p.getY(i),p.getZ(i)])
}
assert.equal(ends.length,4)
for(const [i,j,id] of [[0,1,372165159],[2,3,1281230520]]){
  const [x,y,z]=ends[i].map((v,k)=>(v+ends[j][k])*.5)
  const [,,original]=require('../web/iceland/map.json').roads.find(way=>way[0]===id)
  const trail=js.exports.footpath(id,original,4).coords
  const [a,b]=id===372165159?trail[0]:trail.at(-1)
  assert(Math.hypot(x-a,z-b)<.00001)
  assert(Math.abs(js.exports.walkHeight(ground,x,z)+.042-y)<.003)
}
geometry.dispose()
console.log('Falls',paths,'trail faces,',treads.size,'treads and two bridge landings')

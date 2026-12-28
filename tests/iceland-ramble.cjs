// Walk against the shipping meshes, including invisible-at-distance details.
// No screenshot, capture or browser is needed for these geometry checks.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {buildSync}=require('esbuild')
const trails=require('../web/iceland/itineraries.json')
const mod={exports:{}}
const src=buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {createIceland} from './scene.js'
  export {slowShutter} from './shutter.js'
  export {advance,walkFrame,walker,footstep} from './ramble.js'
  export {directions,landmarks,guidance,reached,atVista,vista,lowerVista,barVista,vistaAt,vistaCamera,through} from './guide.js'
  export {retrace,traceStep} from './footprints.js'
  export {chartRoads,chartHouses} from './chart-roads.js'
  export {townEN} from './saebol-plan.js'
  export {changeFlow,footing} from './footing.js'
  export * from './mooring.js'
`},platform:'node',format:'cjs',target:'node20',loader:{'.webp':'empty'},write:false,bundle:true})
new Function('module','exports','require',src.outputFiles[0].text)(mod,mod.exports,require)
globalThis.document={
  createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({width:32})})}),
  createElementNS:()=>({addEventListener(){},removeEventListener(){}})
}
globalThis.window=globalThis
globalThis.location={search:''}
const {createIceland,advance,walkFrame,walker,berths,local,en,deckAt,threshold,tryMooring,
  findMooring,flightRadius}=mod.exports
const land=createIceland()
const {paths}=land
assert.equal(land.paths,paths)
{
  // A large indexed road batch can share the landing tile even when
  // none of its triangles overlap the house. Check both hull axes,
  // including the narrow extension carrying the porch steps.
  const surface=(site,x,z)=>{
    const vertices=[[x,z],[x+.035,z],[x,z+.02]].flatMap(([a,b])=>{
      const [e,n]=en(site,a,b)
      return [-e,2,n]
    })
    const geometry={attributes:{position:{array:new Float32Array(vertices)}}}
    const scene={traverse:visit=>visit({isMesh:true,userData:{footing:'path'},geometry})}
    return mod.exports.footing({},scene).obstructed(site)
  }
  for(const yaw of [0,1.2,Math.PI,-1.998,2.714]){
    const site={e:3,n:2,c:Math.cos(yaw),s:Math.sin(yaw)}
    assert(!surface(site,0,10)&&!surface(site,0,-12.3))
    assert(!surface(site,2,-10)&&!surface(site,4.8,0))
    assert(surface(site,2,-7.2)&&surface(site,-1.45,-11.9))
  }
}
{
  // Check temporal weights and invalidations without modifying the
  // player, the stage or the live camera used by the route tests.
  const shutter=mod.exports.slowShutter(),eye=land.eye.clone()
  const source={width:640,height:360,texture:{}},screen={},weights=[]
  let bound=source,fail=false,releases=0
  const renderer={autoClear:true,getRenderTarget:()=>bound,setRenderTarget:rt=>{bound=rt},
    render(plane,camera){
      assert(!renderer.autoClear&&bound!==source&&camera===screen)
      assert.equal(plane.material.uniforms.frame.value,source.texture)
      if(!weights.length)bound.addEventListener('dispose',()=>releases++)
      weights.push(plane.material.uniforms.weight.value)
      if(fail)throw Error('Shutter interrupted')
    }}
  let t=0
  const take=(sky=2,water=1,dt=1/30)=>{
    const tex=shutter.sample(renderer,source,screen,eye,t+=dt,sky,water)
    assert(tex&&tex!==source.texture&&bound===source&&renderer.autoClear)
    return weights.at(-1)
  }
  assert.equal(take(),1)
  assert(Math.abs(take()-(1-Math.exp(-1/30/.17)))<1e-6)
  take(2,1,0)
  assert.equal(weights.length,2)
  eye.rotateY(.006);eye.updateMatrixWorld()
  assert.equal(take(),1);assert(take()<.2)
  eye.position.y+=.004;eye.updateMatrixWorld()
  assert.equal(take(),1)
  eye.fov-=.2;eye.updateProjectionMatrix()
  assert.equal(take(),1)
  assert.equal(take(1),1);assert.equal(take(1,2),1)
  assert.equal(take(1,2,.23),1);assert(take(1,2)<.2)
  source.width=720
  assert.equal(take(1,2),1)
  fail=true
  assert.throws(()=>take(),/Shutter interrupted/)
  assert.equal(bound,source);assert(renderer.autoClear)
  fail=false
  assert.equal(take(),1)
  shutter.clear();shutter.clear()
  assert.equal(shutter.plane.material.uniforms.frame.value,null)
  shutter.dispose()
  assert.equal(releases,2)
}
{
  // Reflection preflight must not change the live meshes or shadow pass,
  // even when a visit is cancelled or a render target fails.
  const sizes=new Map(),materials=new Set(),initial={},turnMeshes=new Set()
  land.scene.traverse(o=>{
    if(o.userData.prepareTurn||o.userData.prepareArrival)turnMeshes.add(o.geometry)
    if(o.userData.prepareArrival){
      sizes.set(o.geometry,o.geometry.instanceCount)
      materials.add(o.material)
    }
  })
  assert(materials.size>=8)
  assert(materials.has(land.scene.getObjectByName('北崖 · 岩壁高斯').material))
  for(const part of ['Sæból · 西岸住宅','Sæból · 庭院树篱','南谷 · 航片高斯 · braes']){
    assert(turnMeshes.has(land.scene.getObjectByName(part).geometry))
  }
  const ranges=new Map([...turnMeshes].map(g=>[g,[g.instanceCount,g.drawRange.start,g.drawRange.count]]))
  for(const turn of [false,true])for(const fail of [false,true]){
    let target=initial,disposed=false,depthReady=false
    const renderer={isWebGLRenderer:true,shadowMap:{needsUpdate:true},extensions:{has:()=>true},
      domElement:new EventTarget(),getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,clearDepth(){},
      getRenderTarget:()=>target,setRenderTarget:t=>{target=t},render:scene=>{
        assert(!renderer.shadowMap.needsUpdate)
        if(target.depthTexture){
          assert(target.depthTexture.compareFunction)
          depthReady=true;return
        }
        assert(depthReady)
        assert.equal(target.width,4)
        target.addEventListener('dispose',()=>{disposed=true})
        assert.equal(scene.children.length,(turn?turnMeshes.size:materials.size)+1)
        const shutter=scene.getObjectByName('观景台 · 慢快门')
        assert(shutter&&!shutter.frustumCulled&&shutter.material.transparent)
        for(const obj of scene.children){
          if(obj===shutter)continue
          if(turn)assert(turnMeshes.has(obj.geometry))
          else assert(materials.has(obj.material)&&sizes.has(obj.geometry))
          if(obj.geometry.isInstancedBufferGeometry)assert.equal(obj.geometry.instanceCount,1)
          else if(turn)assert.equal(obj.geometry.drawRange.count,3)
        }
        if(fail)throw Error('Cancelled reflection draw')
      }}
    if(fail)assert.throws(()=>land.prepareArrival(renderer,turn),/Cancelled reflection draw/)
    else land.prepareArrival(renderer,turn)
    assert(disposed&&target===initial&&renderer.shadowMap.needsUpdate)
    for(const [g,values] of ranges)assert.deepEqual([g.instanceCount,g.drawRange.start,g.drawRange.count],values)
  }
}
{
  const {changeFlow}=mod.exports
  const probes=[[1,-8],[2,-7.6],[3,2],[4,1],[6.5,1.2],[21,3],[8,-8],[56,3],[65,8],[90,7],[81,18]]
  for(let j=-18;j<24;j++)for(let i=-8;i<92;i+=2)probes.push([i+.365,j+.123])
  const read=()=>probes.map(([e,n])=>paths.sample(e,n))
  // Check the actual outlet grid, including the northward bend beyond
  // N25. A flat flight guard missed this part of the flood surface.
  function banks(){
    const {position:p,uv}=land.scene.getObjectByName('Kirkjufellsá · 回流和水潭').geometry.attributes
    let rows=0,sides=0,upperSides=0
    for(let i=0;i<p.count;i++){
      const e=-p.getX(i),n=p.getZ(i),h=p.getY(i)
      if(e>=14&&e<=40&&h>=9.7&&h<=11.4&&Math.abs(uv.getY(i))>.99999){
        // At a walking eye these banks used to end in a sharp line
        // above the grass. Test against the rendered ground alone.
        assert(land.terrain.elevation(e,n)>h+.075,'Upper bank cut at '+[e,n])
        assert(land.heightAt(18-e,n+44)>h+.09,'Upper bank above flight clearance '+[e,n])
        upperSides++
      }
      if(e<65||e>94||h>4)continue
      if(e>=67){
        assert(land.heightAt(18-e,n+44)>h+.06,'Water above flight clearance at '+[e,n])
        rows++
      }
      if(Math.abs(uv.getY(i))>.99999){
        assert(paths.sample(e,n).h>h+.026,'Visible cut at the end of the water grid '+[e,n])
        sides++
      }
    }
    assert(rows>8000&&sides>160&&upperSides>170)
    function exposed(e0,e1,n0,n1){
      let dry=0
      for(let e=e0;e<e1;e+=.09)for(let n=n0;n<n1;n+=.09){
        const p=paths.sample(e,n)
        if(p.h>p.wet)dry++
      }
      return dry
    }
    return [exposed(7.45,16.07,-16.1,-8.56),exposed(74,81,3.5,9.3)]
  }
  const [ordinaryBar,ordinaryShelf]=banks()
  const ordinary=read(),defaultHeight=land.heightAt(18-6.5,44+1.2)
  const stream=land.scene.getObjectByName('Kirkjufellsá · 回流和水潭')
  const initial=stream.geometry
  let released=0
  initial.addEventListener('dispose',()=>released++)
  land.falls.prepareStage(2)
  land.falls.prepareStage(0)
  assert.equal(land.falls.stage,1)
  assert.equal(stream.geometry,initial)
  assert.equal(released,0)
  assert(changeFlow(land,0))
  const lowMesh=stream.geometry
  assert.equal(released,1)
  const [lowBar,lowShelf]=banks()
  const spit=paths.sample(79.52,9.3)
  assert(spit.h>spit.wet)
  assert(!changeFlow(land,2,spit),'The lower shelf would submerge the walker')
  assert.equal(land.falls.stage,0)
  const low=read(),hiker=low[1]
  assert(hiker.h>hiker.wet&&ordinary[1].h>ordinary[1].wet)
  assert(!changeFlow(land,2,hiker))
  assert.equal(land.falls.stage,0)
  assert.equal(stream.geometry,lowMesh)
  assert.deepEqual(read(),low,'After cancelling high water, the dry ledge was still covered')
  assert(changeFlow(land,2,paths.sample(.85,-27.29)))
  const [highBar,highShelf]=banks()
  const pin=paths.sample(78.15,9)
  // Subtract the walker's 46 mm clearance to compare the static level
  // to the foam line inferred from #137 on the surveyed stone.
  assert(Math.abs(pin.wet-.046-2.607)<.012)
  assert(paths.sample(spit.e,spit.n).wet>spit.h)
  const slab=paths.sample(75.57,4.8)
  assert(slab.h>slab.wet+.16,'The southern slab should still protrude from the flood')
  assert(lowBar>ordinaryBar*2&&ordinaryBar>30&&highBar===0)
  assert.equal(lowShelf,ordinaryShelf)
  assert(highShelf>1000&&highShelf<ordinaryShelf*.56)
  console.log('Dry samples at low, ordinary and high water',
    {bar:[lowBar,ordinaryBar,highBar],shelf:[lowShelf,ordinaryShelf,highShelf]})
  const high=read()
  assert(high[1].wet>hiker.h)
  assert(land.heightAt(18-6.5,44+1.2)>defaultHeight+4)
  const changes=high.filter((q,i)=>Math.abs(q.wet-low[i].wet)>.045).length
  assert(changes>200)
  assert(changeFlow(land,1))
  assert.equal(stream.geometry,initial)
  assert.equal(land.paths,paths)
  assert.deepEqual(banks(),[ordinaryBar,ordinaryShelf])
  assert.deepEqual(read(),ordinary,'Stale river triangles after switching flow')
  console.log('updated river collision',changes,'changed heights across',probes.length,'probes')
}
const close=(a,b,limit=.001)=>assert(Math.abs(a-b)<limit,a+' != '+b)
const steps=new Set()
let footfalls=0,metres=0
const sites=berths.map(({e,n,yaw})=>{
  const site=tryMooring(paths,e,n,yaw)
  assert(site,'Unusable marked landing at '+[e,n])
  assert(site.rise<=.188&&site.rise>=.118&&site.pads.length===4)
  for(const [x,z,d,sole] of site.pads){
    const ground=paths.sample(...en(site,x,z))
    close(site.h-d,ground.h)
    assert(ground.h>ground.wet+.43&&d>=.96&&d<=2.43)
    assert.equal(sole.length,4)
    for(const [a,y,b] of sole)close(site.h+y+.028,paths.sample(...en(site,a,b)).h)
  }
  for(const [i,side] of [-1,1].entries())
    close(site.h+site.toes[i],paths.sample(...en(site,threshold+side*.868,-site.end+.073)).h)
  for(let z=-7.32;z> -site.end;z-=.045){
    const drop=deckAt(site,threshold,z)-deckAt(site,threshold,z-.04)
    if(z-.04>=-site.end)assert(drop>=0&&drop<.2)
  }
  assert(!paths.obstructed(site))
  return site
})
const bridge=paths.sample(-10.38,-1.935)
assert(bridge.h>bridge.wet+3&&bridge.bed<bridge.wet&&bridge.kind==='path')
const pool=paths.sample(5,0)
assert(pool.wet>pool.h)
// The termini of the two mapped paths both sit on Route 54's centre
// line. Follow the verge rather than walking 23 m down the highway.
{
  const way=trails.find(r=>r[0]==='overland')[2].slice(11,15)
  for(const offset of [-.68,-.4,0,.4,.68]){
    let asphalt=0
    for(let j=1;j<way.length;j++){
      const [e,n]=way[j-1],[x,z]=way[j],length=Math.hypot(x-e,z-n)
      const steps=Math.ceil(length/.025),de=(x-e)/steps,dn=(z-n)/steps,d=length/steps
      const u=e-offset*dn/d,v=n+offset*de/d
      let q=paths.sample(u,v)
      for(let k=1;k<=steps;k++){
        q=paths.walk(u+k*de,v+k*dn,q,de,dn)
        assert(q,'Blocked on Route 54 verge')
        if(q.kind==='road'){
          assert.equal(j,3,'Entered asphalt before the crossing')
          asphalt+=d
        }
      }
    }
    assert(asphalt>6&&asphalt<9)
  }
}
assert(!paths.walk(5,0,pool,.01,0))
assert(!tryMooring(paths,5,0,0))
assert(!tryMooring(paths,-10.38,-1.935,0))
assert(!tryMooring(paths,4.3,-26.36,0))
assert(!findMooring(paths,1068,-44,0)) // Offshore. No automatic trip to the default meadow.
assert(!findMooring(paths,-1032,-44,0)) // Cliff
assert(!findMooring(paths,18,-44+flightRadius+200,0))
// Follow the map itself through the opening in the stone kerb, along
// the gravel bend and into both cabin drives. The old survey line
// was blocked by the later roadside blocks near 14.7 E / 302.1 N.
{
  const {chartRoads,chartHouses}=mod.exports
  const line=id=>chartRoads.find(t=>t.id===id).coords
  const trunk=[...line(1197736446),...line(169284109),...line(293998394)]
  assert.deepEqual(line(1197736446).at(-1),line(169284109)[0])
  assert(line(1197736446).includes(line(585323712)[0]))
  assert.deepEqual(chartHouses.find(row=>row[0]===223927480).slice(1,3),[-89.7,648.7])
  for(const spur of [-1,-2,585323712]){
    const way=spur<0?[...trunk,...line(spur)]:line(spur).slice(0,7)
    if(spur<0)assert.deepEqual(trunk.at(-1),line(spur)[0])
    const site=sites[0]
    for(const span of [.049,.246]){
      const [e,n]=way[0],[x,z]=local(site,e,n)
      const p=Object.assign(walker(site),paths.sample(e,n),{x,z,e,n,deck:false,prints:null})
      for(const [a,b] of [...way,...way.slice().reverse()]){
        const [u,v]=local(site,a,b),dx=u-p.x,dz=v-p.z,count=Math.ceil(Math.hypot(dx,dz)/span)
        for(let i=0;i<count;i++)advance(paths,site,p,dx/count,dz/count)
        assert(Math.hypot(p.e-a,p.n-b)<.02,`Map sends hikers into an obstacle at ${p.e},${p.n} toward ${a},${b}`)
      }
    }
  }
}
// Approach a wide, vertical face at an unframed part of the wall. All
// three original triangle edges miss the player's head-to-shin interval.
for(const span of [.049,.243]){
  const b=sites[3],p=walker(b,true)
  const en=mod.exports.townEN,[startE,startN]=en(8,26)
  const [u,v]=local(b,startE,startN)
  Object.assign(p,{e:startE,n:startN,x:u,z:v,deck:false,h:paths.sample(startE,startN).h})
  for(const meters of [8,12,16]){
    const [e,n]=en(meters,26)
    const [x,z]=local(b,e,n),dx=x-p.x,dz=z-p.z,count=Math.ceil(Math.hypot(dx,dz)/span)
    for(let i=0;i<count;i++)advance(paths,b,p,dx/count,dz/count)
    const distance=Math.hypot(e-p.e,n-p.n)
    if(meters<=12)assert(distance<.01)
    else assert(distance>1.5,'Walked into the village through a wall')
  }
}
const moved=findMooring(paths,5,0,0)
assert(moved&&Math.hypot(moved.e-5,moved.n)<=142)
assert(!paths.obstructed(moved))
const {retrace,traceStep}=mod.exports
let backWalks=0,backDistance=0,runs=0
function followArrows(label,site,person,dt){
  // Consume the HUD's live bearing with a full running stride. In
  // particular, don't shorten the last frame before a hairpin.
  const goal=retrace(person),p={...person,prints:null,lead:0}
  let best=Infinity,stalled=0
  for(let i=0;i<30000;i++){
    const {aim,left,gap}=mod.exports.guidance(p,goal)
    if(left<2.5&&gap<1.4){runs++;return}
    if(left<best-.003){best=left;stalled=0}
    assert(stalled++<90,`${label} oscillating at ${p.e},${p.n} on ${dt} s frames`)
    const [x,z]=local(site,...aim)
    p.yaw=Math.atan2(p.x-x,p.z-z)
    const before=p.travel
    walkFrame(paths,site,p,dt,(...keys)=>keys.includes('KeyW')||keys.includes('ShiftLeft'),
      {x:0,y:0},()=>{},false)
    assert(p.travel>before,`${label} walked into an obstacle at ${p.e},${p.n}`)
  }
  assert.fail(label+' missed home')
}
function verifySteps(label,site,person){
  // Independently re-walk the simplified breadcrumb trail, including
  // stairs, railings and corners. Do not jump between recorded points.
  const goal=retrace(person)
  assert(goal?.returning&&goal.path.length,label+' no return line')
  for(const dt of [1/60,1/30,1/20,1/17,1/16,.065])followArrows(label,site,person,dt)
  const p={...person,prints:[]}
  for(const dest of goal.path.slice()){
    const [x,z]=local(site,...dest)
    const a=x-p.x,b=z-p.z,count=Math.ceil(Math.hypot(a,b)/.069)
    for(let i=0;i<count;i++){
      backDistance+=advance(paths,site,p,a/count,b/count)
      mod.exports.guidance(p,goal)
    }
    assert(Math.hypot(p.x-x,p.z-z)<.06,label+' clipped corner on return at '+dest)
  }
  assert(Math.abs(p.x-threshold)<.69&&Math.abs(p.z+site.end)<.32,label+' missed stairs')
  assert.equal(goal.path.length,1,label+' missed turn')
  advance(paths,site,p,0,.94)
  assert(p.deck&&retrace(p)===null,label+' cannot step onto the stairs')
  backWalks++
}
function hike(name,idx,route,span){
  const b=sites[idx],p=walker(b)
  assert.equal(p.leaf,0)
  advance(paths,b,p,0,-3.9)
  assert(p.z>=-4.048,'walked through a closed door')
  p.leaf=1
  const line=[[threshold,p.z],[threshold,-b.end-.2],...route.map(q=>local(b,...q))]
  assert.equal(retrace(p),null)
  let length=0
  for(const [at,[x,z]] of line.concat(line.slice(0,-1).reverse()).entries()){
    const a=x-p.x,y=z-p.z,count=Math.ceil(Math.hypot(a,y)/span)
    for(let i=0;i<count;i++){
      const d=advance(paths,b,p,a/count,y/count)
      length+=d
      const [e,n]=en(b,p.x,p.z)
      close(e,p.e);close(n,p.n)
      if(!p.deck){
        const ground=paths.sample(p.e,p.n,p.h,.215)
        assert(ground.wet<p.h&&!ground.wall,'Wet or blocked at '+[p.e,p.n])
        close(p.h,ground.h,.004)
      }else close(p.h,b.h+deckAt(b,p.x,p.z))
      steps.add(p.kind);footfalls++
    }
    const error=Math.hypot(p.x-x,p.z-z)
    assert(error<.034,`${name} missed ${en(b,x,z)} by ${error} m near ${p.e}, ${p.n}`)
    if(span!==.21&&at===line.length-1)verifySteps(name,b,p)
  }
  metres+=length
  assert(p.deck)
  const across=advance(paths,b,p,-1,0)
  assert(across<.35)
  p.yaw=Math.PI
  let board=false
  for(let i=0;i<60&&!board;i++)board=walkFrame(paths,b,p,1/60,
    (...keys)=>keys.includes('KeyW'),{x:0,y:0},()=>{},false)
  assert(board,'Cannot cross the threshold on return')
  return length
}
for(const trail of trails){
  const a=hike(...trail,.049),b=hike(...trail,.243)
  close(a,b,.07)
  console.log(trail[0],a.toFixed(1)+' m out and back')
}
assert.equal(backWalks,trails.length*2)
console.log('independent walks home',backWalks,Math.round(backDistance),'m')
assert.equal(runs,trails.length*2*6)
console.log('runs following the return arrow',runs)
// Rejoin a recording of the northern bank walk five bends later, after
// moving sideways to look over the railing on the old footbridge.
{
  const route=[[.846,-27.326],[3.762,-28.697],[4.294,-26.377],[5.41,-25.407],
    [4.301,-26.359],[3.795,-28.735],[.893,-27.307],[-3.534,-20.701],[-6.199,-15.382],
    [-8.082,-10.14],[-9.195,-6.005],[-10.375,-1.976],[-11.55,2.082],[-14.809,9.691],
    [-5.695,13.754],[-2.173,16.093],[1.18,19.4]]
  const site=sites[0]
  for(const offset of [-.62,.48]){
    const p=walker(site)
    p.leaf=1
    let goal,remaining
    function move([e,n]){
      const [x,z]=local(site,e,n),dx=x-p.x,dz=z-p.z,count=Math.ceil(Math.hypot(dx,dz)/.049)
      for(let i=0;i<count;i++){
        advance(paths,site,p,dx/count,dz/count)
        if(goal)remaining=mod.exports.guidance(p,goal).left
      }
      assert(Math.hypot(p.e-e,p.n-n)<.02)
    }
    move(en(site,threshold,-site.end-.2))
    route.forEach(move)
    goal=retrace(p)
    for(let i=15;i>=13;i--)move(route[i])
    for(let i=13;i>=9;i--)move([route[i][0]+.946*offset,route[i][1]+.324*offset])
    for(let i=8;i>=6;i--){
      move(route[i])
      close(remaining,mod.exports.guidance(p,retrace(p)).left,.15)
    }
    assert(remaining<20)
  }
}
// A very long wandering session stays bounded. A crossing on another
// level must not lead the player off the deck to a lower part of the path.
{
  const p={prints:[],e:6,n:0}
  for(const [e,n,h] of [[0,0,0],[2,1,1],[4,0,2],[3,-1,3],[2,1,4],[6,0,4]])traceStep(p,{e,n,h})
  assert(retrace(p).path.some(([e,n])=>e===3&&n===-1))
  const back=retrace(p),before=back.path.length
  mod.exports.guidance({e:4,n:0,h:5},back)
  assert.equal(back.path.length,before,'Rejoined a different level')
  mod.exports.guidance({e:4,n:0,h:2},back)
  assert(back.path.length<before,'Did not rejoin the recorded path')
  for(let i=0;i<74000;i++)traceStep(p,{e:i%5,n:i%7,h:0})
  assert(p.prints.length<=32768)
  assert.deepEqual(p.prints[0],[0,0,0])
  traceStep(p,{deck:true})
  assert.equal(p.prints.length,0)
}
const {directions,landmarks,guidance}=mod.exports
{
  const {vista,atVista,vistaAt,lowerVista,barVista}=mod.exports
  const rail=paths.sample(barVista.e,barVista.n)
  assert.equal(vistaAt(rail),barVista)
  assert(!atVista({...rail,h:18.12})&&!atVista({...rail,n:rail.n-1}))
  assert(!paths.sample(rail.e,rail.n,rail.h,.215).wall)
  const p=paths.sample(vista.e,vista.n)
  const bank=paths.sample(lowerVista.e,lowerVista.n)
  assert.equal(vistaAt(p),vista)
  assert.equal(vistaAt(bank),lowerVista)
  assert(!atVista({...bank,deck:true})&&!atVista({...bank,h:bank.h+1}))
  assert(!atVista({...bank,n:bank.n-1.6})&&!paths.sample(bank.e,bank.n,bank.h,.215).wall)
  assert(atVista(p)&&!paths.sample(p.e,p.n,p.h,.215).wall)
  assert(!atVista({...p,h:p.h-1}))
  assert(!atVista({...p,e:p.e+1.6}))
  assert(!atVista({...p,deck:true}))
  for(const aspect of [320/728,390/844,3/4,1,4/3,16/9,844/390]){
    const shot=mod.exports.vistaCamera(aspect,rail)
    const extent=Math.tan((aspect<1?78:67)*shot.lens*Math.PI/360)
    for(const [e,n,h] of [[3,-6,19.5],[5,6.5,13.5],[11,-13,10.86]]){
      const side=Math.atan2(e-rail.e,n-rail.n)-shot.bearing
      const angle=Math.atan2(h-rail.h-1.51,Math.hypot(e-rail.e,n-rail.n))-shot.pitch
      assert(Math.abs(Math.tan(side))<.91*aspect*extent&&Math.abs(Math.tan(angle))<.96*extent)
    }
    const {bearing,lens}=mod.exports.vistaCamera(aspect)
    const span=aspect*Math.tan((aspect<1?78:67)*lens*Math.PI/360)
    for(const azimuth of [-.704,.147]){
      const x=.5+.5*Math.tan(azimuth-bearing)/span
      assert(x>.05&&x<.91,'Lost the falls or summit at aspect '+aspect)
    }
    for(const offset of [-.5,0,.5]){
      const eye={...bank,n:bank.n+offset}
      const frame=mod.exports.vistaCamera(aspect,eye)
      const tan=Math.tan((aspect<1?78:67)*frame.lens*Math.PI/360)
      for(const [e,n,h] of [[62,-2.1,5.6],[57,14.4,9.1],[3,2,19.8],[65,5,2.3]]){
        const a=Math.atan2(e-eye.e,n-eye.n)-frame.bearing
        const b=Math.atan2(h-eye.h-1.61,Math.hypot(e-eye.e,n-eye.n))-frame.pitch
        assert(Math.abs(Math.tan(a))<.87*aspect*tan&&Math.abs(Math.tan(b))<.91*tan)
      }
    }
  }
}
const travelled=metres,segments=footfalls
let checked=0
for(const [i,site] of sites.entries()){
  const p=walker(site)
  for(const point of landmarks(p)){
    const dest=directions(paths,site,p,point)
    assert(dest.path?.length>1,'Missing route from '+i+' to '+point.name)
    if(i===0&&point.name==='峡湾小镇'){
      const ground=dest.path.slice(1).reduce((s,[e,n],j)=>{
        const [a,b]=dest.path[j]
        return s+Math.hypot(e-a,n-b)
      },0)
      assert(Math.abs(ground-2813.251)<.08,'Recheck sea wall, town guide and displayed walk length')
    }
    if(i===2&&point.name==='下瀑步道')assert(guidance(p,dest).left>130,'Sent user through a fence')
    const seq=dest.path.slice()
    hike(point.name,i,seq.slice(1),.21)
    for(const [e,n] of seq){
      const {left,gap}=guidance({e,n},dest)
      assert(left+1e-6>=gap)
    }
    assert.equal(dest.path.length,1)
    checked++
  }
  assert(!directions(paths,site,p,{e:5,n:0}).path)
}
console.log('walking directions',checked,'paths,',Math.round(metres-travelled),'m')
// Aim at the next visible arrow each frame. A geometrically clear
// polyline can still direct a person into a rope if it cuts a corner.
{
  const {through,vista,atVista,barVista}=mod.exports
  const [coast,crossing,mouth]=through.map(row=>row[2])
  assert.deepEqual(crossing,[[57.5,38.15],[48.3,34.26],[39.5,31.75]])
  assert.deepEqual(coast[0],[2111.25,-36.4])
  assert.deepEqual(coast.at(-1),[94.2,64.5])
  assert.deepEqual(mouth.at(-1),[77,-7])
  assert.equal(checked,34)
  let walked=0,count=0
  function followTarget(b,start,point,dt,run){
    const p={...start,prints:null},goal=directions(paths,b,p,point)
    assert(goal.path?.length,'No route to '+point.name)
    let best=Infinity,stalled=0
    for(let i=0;i<225000;i++){
      const {aim,left,gap}=guidance(p,goal)
      if(mod.exports.reached(p,point,{gap,left})){
        count++;walked+=p.travel-start.travel
        return
      }
      if(left<best-.003){best=left;stalled=0}
      assert(stalled++<96,`${point.name} stuck near ${p.e},${p.n} aiming for ${aim}`)
      const [x,z]=local(b,...aim)
      p.yaw=Math.atan2(p.x-x,p.z-z)
      walkFrame(paths,b,p,dt,(...keys)=>keys.includes('KeyW')||run&&keys.includes('ShiftLeft'),
        {x:0,y:0},()=>{},false)
    }
    assert.fail('No arrival at '+point.name)
  }
  const rates=[1/60,1/30,1/20,1/17,1/16,.065]
  const b=sites[0]
  // The first gravel panel must meet the *oblique* edge of the return.
  // A straight-cut start once left a triangular hole big enough to trap
  // the east-to-west approach as the next arrow swung north at 30 Hz.
  const platform=require('../web/iceland/overlook.json')
  const [e0,n0]=platform.lower_concrete[0],[e1,n1]=platform.lower_concrete.at(-1)
  for(let j=0;j<=32;j++){
    const n=platform.exit[0][1]+j*.02
    const e=e0+(e1-e0)*(n-n0)/(n1-n0)
    const a=paths.sample(e-.025,n),d=paths.sample(e+.025,n)
    assert.equal(a.kind,'steel')
    assert.equal(d.kind,'path')
    assert(a.h>d.h&&a.h-d.h<.185)
    assert(paths.walk(d.e,d.n,a,.05,0)&&paths.walk(a.e,a.n,d,-.05,0))
  }
  for(const [e,n] of [[47.35,14.3],[57.5,38.15]]){
    const [x,z]=local(b,e,n)
    const start=Object.assign(walker(b),paths.sample(e,n),{e,n,x,z,deck:false,lead:0,stairs:false})
    for(const dt of rates)for(const run of [false,true])followTarget(b,start,vista,dt,run)
  }
  if(process.env.ICELAND_FULL_RANGE==='1')for(const site of sites){
    const p=walker(site)
    for(let i=0;i<345;i++)walkFrame(paths,site,p,1/60,()=>false,{x:0,y:0},()=>{},true)
    for(const point of landmarks(p))for(const dt of rates)for(const run of [false,true]){
      followTarget(site,p,point,dt,run)
    }
  }
  console.log('continuous marker walks',count,'routes,',Math.round(walked),'m')
  // Vary the phase of the turn from each side, including the first
  // bend downhill. Keep the large sweep separate from full itineraries.
  count=walked=0
  const full=process.env.ICELAND_FULL_RANGE==='1'
  const speeds=full?rates.concat([1/24,1/50,1/72,1/120,1/90]):[1/30,.065]
  for(const site of full?sites:[b]){
    for(const [E,N] of [[22.26,-32.17],[31.9,-31.63],[30.37,-31.94]]){
      for(let i=0;i<(full?6:2);i++){
        const e=E+.037*i,n=N+.001*i,[x,z]=local(site,e,n)
        const sample=paths.sample(e,n)
        const start=Object.assign(walker(site),sample,{e,n,x,z,deck:false,lead:0,stairs:false,floor:sample.h})
        for(const dt of speeds)for(const run of [false,true])followTarget(site,start,barVista,dt,run)
      }
    }
  }
  console.log('gravel approach walks',count,'routes,',Math.round(walked),'m')
}
for(const k of ['grass','wood','steel','path'])assert(steps.has(k),'missing '+k)
assert(paths.cached<=256)
const first=sites[0]
const hiker=walker(first)
let heard=0
for(let i=0;i<345;i++){
  const enter=walkFrame(paths,first,hiker,1/60,()=>false,{x:0,y:0},()=>heard++,true)
  assert(!enter)
}
assert(hiker.deck&&hiker.leaf===1&&hiker.z< -6.89&&hiker.z> -7.2&&heard>0)
assert.equal(hiker.bob,0)
assert(advance(paths,first,hiker,3,0)<.69,'Should not fall through the porch railing')
hiker.x=threshold;[hiker.e,hiker.n]=en(first,hiker.x,hiker.z)
advance(paths,first,hiker,0,-first.end-hiker.z-.32)
assert(!hiker.deck)
assert(advance(paths,first,hiker,2,0)>1.9)
for(let i=0;i<130;i++){
  advance(paths,first,hiker,0,.07)
  assert(!mod.exports.underHouse(first,hiker.x,hiker.z),'Walked through the airship')
}
assert(hiker.z<=-6.26)
// A 20 Hz frame can overshoot the handoff by 70.5 mm. Sweep the substep
// phase as well as the frame rate across every supported staircase.
for(const site of sites)for(const hz of [20,23,30,60,120])for(let offset=0;offset<.083;offset+=.008){
  const q=walker(site,true)
  q.deck=false;q.z-=offset
  ;[q.e,q.n]=en(site,q.x,q.z)
  const {h,kind}=paths.sample(q.e,q.n)
  q.floor=q.h=h;q.kind=kind
  let entered=false
  for(let frame=0;frame<10*hz&&!entered;frame++){
    entered=walkFrame(paths,site,q,1/hz,(...keys)=>keys.includes('KeyW'),
      {x:0,y:0},()=>{},false)
  }
  assert(entered,`stuck: ${hz} Hz at ${q.z} m from centre${JSON.stringify(site)}`)
}
console.log('walk', {segments,metres:Math.round(travelled),surfaces:[...steps],cached:paths.cached})
// Extra sampling across the disk, independent of roads and named routes.
// Keep the cliff lips and the doorway which once allowed one-way steps in
// the quick suite. Run both full spirals with ICELAND_FULL_RANGE=1.
function surveyDisk(total,indices){
  const {footstep}=mod.exports
  const counts={water:0,wall:0,blocked:0,partial:0,full:0,steps:0}
  for(const i of indices){
    const a=i*2.399963229728653,r=flightRadius*Math.sqrt((i+.5)/total)
    const e=18+r*Math.sin(a),n=-44+r*Math.cos(a)
    const start=paths.sample(e,n,paths.terrain.elevation(e,n),.215)
    assert(Number.isFinite(start.h))
    if(start.h<start.wet){counts.water++;continue}
    if(start.wall){counts.wall++;continue}
    const [x,z]=local(first,e,n)
    let p={...start,x,z,deck:false}
    const t=2*Math.PI*((i*.75487766624669+.13)%1)
    const dx=.08*Math.cos(t),dz=.08*Math.sin(t)
    let j=0
    for(;j<100;j++){
      const q=footstep(paths,first,p,dx,dz)
      if(!q)break
      const s=paths.sample(q.e,q.n,q.h,.215)
      assert(!s.wall&&s.wet<=q.h,`Invalid foothold ${i}/${total} at step ${j}`)
      assert(Math.hypot(q.e-18,q.n+44)<=flightRadius)
      close(q.h,s.h,.005)
      p=q
    }
    counts[j===100?'full':j?'partial':'blocked']++
    counts.steps+=j
    for(let k=0;k<j;k++){
      p=footstep(paths,first,p,-dx,-dz)
      assert(p,`One-way step ${i}/${total} at step ${j-k}`)
    }
    close(p.e,e);close(p.n,n);close(p.h,start.h,.005)
  }
  assert(counts.steps>100)
  console.log('terrain survey',total,counts)
}
if(process.env.ICELAND_FULL_RANGE==='1'){
  for(const n of [12288,24576])surveyDisk(n,Array(n).keys())
  // A walkable point need not fit a house. Independently pick points
  // through the map's search and test the actual relocated staircase.
  function visit(label,total,e0,n0,radius){
    let landed=0,moved=0,farthest=0
    for(let i=0;i<total;i++){
      const r=radius*Math.sqrt((i+.5)/total),a=i*2.3999632297
      const e=e0+r*Math.sin(a),n=n0+r*Math.cos(a)
      const b=findMooring(paths,e,n,i*Math.SQRT2%(2*Math.PI))
      if(!b)continue
      const shift=Math.hypot(e-b.e,n-b.n)
      assert(shift<142.03)
      farthest=Math.max(farthest,shift)
      if(shift>.5)moved++
      landed++
      assert.equal(b.pads.length,4)
      for(const [x,z,d,sole] of b.pads){
        assert(d>=.96&&d<=2.43)
        close(b.h-d,paths.sample(...en(b,x,z)).h)
        for(const [u,y,v] of sole)close(b.h+y+.028,paths.sample(...en(b,u,v)).h)
      }
      const p=walker(b),hz=[20,30,60,120,17][i%5]
      const down=(...keys)=>keys.includes('KeyW')||i%2===1&&keys.includes('ShiftLeft')
      const frame=()=>walkFrame(paths,b,p,1/hz,down,{x:0,y:0},()=>{},true)
      const where=label+' '+i+' at '+b.e+','+b.n+' heading '+b.yaw
      for(let j=0;j<10*hz&&p.z>-b.end-.91;j++)frame()
      assert(!p.deck&&p.z<=-b.end-.91,'Stuck leaving at '+where)
      p.yaw=Math.PI
      let home=false
      for(let j=0;j<10*hz&&!home;j++)home=frame()
      assert(home,'Stuck returning at '+where)
    }
    assert(landed>total/2&&moved>0)
    console.log('landing survey',label,{total,landed,moved,farthest})
  }
  visit('disk',12288,18,-44,flightRadius)
  visit('town',1024,2020,-100,528)
  visit('pastures',1024,-90,580,452)
  visit('falls',1024,21,0,177)
  for(const stage of [0,2]){
    assert(mod.exports.changeFlow(land,stage))
    visit('falls-'+stage,1024,21,0,177)
  }
  assert(mod.exports.changeFlow(land,1))
}else surveyDisk(12288,[885,1097,1850,1885,3249,4077])
// On a device with headroom each inactive buffer should be uploaded
// once, left alone during the hike and released on the way out.
{
  const active=land.scene.getObjectByName('Kirkjufellsá · 回流和水潭')
  const live=active.geometry,room=new land.scene.constructor()
  const spares=new Set()
  function inspect(){
    assert.equal(active.geometry,live)
    assert.equal(room.children.length,14)
    for(const {geometry:g} of room.children){
      assert.notEqual(g,live)
      assert.equal(g.drawRange.count,0)
      spares.add(g)
    }
  }
  assert.throws(()=>land.falls.uploadStages(room,()=>{inspect();throw Error('interrupted')}),/interrupted/)
  assert.equal(room.children.length,0)
  for(const g of spares)assert(g.drawRange.count>0)
  land.falls.uploadStages(room,inspect)
  assert.equal(spares.size,14)
  assert.equal(room.children.length,0)
  const releases=new Map()
  for(const g of [...spares,live]){
    assert(g.drawRange.count>0)
    g.addEventListener('dispose',()=>releases.set(g,1+(releases.get(g)||0)))
  }
  for(const target of [2,0,1,0,2]){
    assert(mod.exports.changeFlow(land,target))
    if(target===1)assert.equal(active.geometry,live)
    else assert(spares.has(active.geometry))
    assert.equal(releases.size,0)
  }
  land.dispose()
  assert.equal(releases.size,15)
  for(const n of releases.values())assert.equal(n,1)
}

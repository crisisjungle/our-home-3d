// CPU checks of the walking layer against the rendered ground, path and
// waterfall meshes. No browser, camera assets, internet or GPU required.
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const mod={exports:{}}
const src=buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {createGround} from './ground.js'
  export {footing} from './footing.js'
  export {settlement} from './settlement.js'
  export {makeFalls} from './falls.js'
  export {valleySurvey} from './fen.js'
  export {overlookMask} from './overlook.js'
  export {berths,tryMooring,local,underHouse,threshold} from './mooring.js'
  export {hikerMeadow} from './hiker-meadow.js'
  export {standAt} from './gate-cover.js'
  export {driveAt,driveEdge} from './rill.js'
  export {Scene,Vector3} from 'three'
`},platform:'node',format:'cjs',target:'node20',write:false,bundle:true})
new Function('module','exports','require',src.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,footing,settlement,makeFalls,valleySurvey,overlookMask,berths,tryMooring,
  local,underHouse,threshold,hikerMeadow,Scene,Vector3}=mod.exports
const scene=new Scene(),terrain=createGround(),uniforms={grass:{value:valleySurvey()}}
settlement(scene,uniforms,terrain)
makeFalls(scene,uniforms,terrain)
const paths=footing(terrain,scene),eye={position:new Vector3()}
const meadow=hikerMeadow(scene,uniforms,terrain)
const {group}=meadow,meshes=group.children.slice()
const geometry=meshes.map(o=>o.geometry)
const {data}=uniforms.yardPaths.value.image
const growth=uniforms.gateCover.value.image
assert.deepEqual([growth.width,growth.height],[900,500])
const {standAt,driveAt,driveEdge}=mod.exports
assert.equal(standAt(-25.92,-.08),0)
assert.equal(standAt(118,-30),-1)
function cover(e,n){
  let sum=0
  for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++)sum+=growth.data[standAt(e+i*.16,n+j*.16)]
  return sum/(121*255)
}
assert(cover(4,-37)<.11&&cover(15,-42)>.83&&cover(92,-30)>.83,'Lost the old track or its grass shoulders')
assert.equal(meshes.length,2)
assert.equal(group.visible,false)
let queries=0,checked=0,error=0
const sample=(e,n)=>{queries++;return paths.sample(e,n)}
const walk={sample}
function visit(e,n,site){
  eye.position.set(-e,paths.sample(e,n).h+1.55,n)
  // A cold start can span several frames near the two pools. Wait for
  // the bounded tile queue to empty, independent of the machine's speed.
  for(let i=0;;i++){
    assert.ok(i<2000,'cache did not settle')
    const last=geometry[0].attributes.root.data.version
    meadow.update(eye,walk,site)
    if(i>64&&geometry[0].attributes.root.data.version===last)break
  }
  assert.ok(group.visible)
  const before=queries
  eye.position.y+=.02
  meadow.update(eye,walk,site)
  assert.equal(queries,before,'idle eye forced another collision query')
  return meshes.map((mesh,k)=>{
    assert.equal(group.children[k],mesh)
    const g=mesh.geometry,{root}=g.attributes
    assert.equal(g,geometry[k])
    assert.ok(g.instanceCount<=root.count)
    assert.equal(mesh.visible,g.instanceCount>0)
    for(let i=0;i<g.instanceCount;i++){
      const x=-root.getX(i),z=root.getZ(i),y=root.getY(i),h=root.getW(i)
      const q=paths.sample(x,z)
      assert.ok(q.kind==='grass'||k===1&&q.kind==='path',`${q.kind} at ${x} ${z}`)
      assert.ok(y>q.wet+.124)
      assert.ok(h>.001&&h<=.3)
      error=Math.max(error,Math.abs(y-q.h))
      assert.ok(!overlookMask(x,z))
      if(k===0)assert.ok(driveEdge(x,z)>=0,'tall grass on the farm bend')
      if(site){
        const [u,v]=local(site,x,z)
        assert.ok(!underHouse(site,u,v))
        if(v< -7.4&&v> -site.end)assert.ok(Math.abs(u-threshold)>.9)
      }
      if(x> -130&&x< -43&&z>560&&z<673){
        const t=2*(Math.floor((z-367)*4)*768+Math.floor((x+196)*4))
        assert.ok(data[t]<=76,'covered cottage driveway')
      }
      if(x> -7&&x<70&&z>259&&z<339){
        const t=2*((1536+Math.floor((114-.54*x)*4))*768+Math.floor((z-155)*4))
        assert.ok(data[t]<=131&&data[t+1]<=109,'covered farm entry')
      }
      checked++
    }
    return root.data.array.slice(0,8*g.instanceCount)
  })
}
const {e,n,yaw}=berths[0],site=tryMooring(paths,e,n,yaw)
assert.ok(site)
const start=visit(e,n+10,site)
assert.ok(start[0].length/8>2400)
assert.ok(visit(.85,-27.29,site)[1].length/8>250)
visit(-10.38,-1.92,site)
visit(80,-5.5,site)
visit(9.5,289,site)
for(let n=321;n<=435;n+=.5){
  const [e,w,unit]=driveAt(n)
  for(const r of [-.8,0,.8]){
    const x=e+w*r/unit
    assert.ok(driveEdge(x,n)<0)
    assert.notEqual(paths.sample(x,n).kind,'grass','wrong steps on farm drive at '+[x,n])
  }
}
for(let n=328;n<=434;n+=13){
  const [e]=driveAt(n)
  const [turf,gravel]=visit(e,n,site)
  assert.ok(turf.length>4000&&gravel.length>240,'missing verge or gravel')
}
visit(-125,583,site)
visit(-93.6,629,site)
visit(-66,630,site)
meadow.update(eye,null,site)
assert.equal(group.visible,false)
assert.deepEqual(visit(e,n+10,site),start)
const empty=visit(e,n+10,undefined)
assert.ok(empty[0].length>start[0].length)
assert.deepEqual(visit(e,n+10,site),start)
assert.ok(error<.0001,'floating roots')
let released=0
for(const mesh of meshes)for(const resource of [mesh.geometry,mesh.material]){
  resource.addEventListener('dispose',()=>released++)
}
meadow.dispose()
assert.equal(released,4)
assert.equal(group.parent,null)
console.log('hiker meadow',JSON.stringify({checked,queries,maxGroundError:error}))

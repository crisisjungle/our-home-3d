// CPU-only walk and ray checks. Keep the actual interior() geometry,
// including fittings.js; the older isolated floor check cannot see the
// non-surveyed gold bar that formerly ran through both arrivals.
const assert=require('node:assert/strict'),path=require('node:path')
const T=require('three'),{build}=require('esbuild')
const inside=path.resolve(__dirname,'../../../web/europe/inside')

async function assemble(){
  const data=await build({
    stdin:{resolveDir:inside,contents:`
      export {interior} from './index.js'
      export {axis,leo} from './meridian/profile.js'
    `},bundle:true,write:false,
    platform:'node',target:'node18',format:'cjs',external:['three'],
    loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.gz':'binary'},
    plugins:[{name:'skip-canvas-shaders',setup(b){
      b.onLoad({filter:/[/\\]inside[/\\]shade\.js$/},()=>({contents:'export function ambient(){}'}))
    }}]
  })
  const local={exports:{}}
  new Function('module','exports','require',data.outputFiles[0].text)(local,local.exports,require)
  const load=T.TextureLoader.prototype.loadAsync
  T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
  try{return {model:await local.exports.interior(),axis:local.exports.axis,leo:local.exports.leo}}
  finally{T.TextureLoader.prototype.loadAsync=load}
}

// Limit the repeated downward casts to actual ground triangles of the
// first four bays. Eye and clearance rays use the complete room.
function pavement(meshes){
  const items=[],mat=new T.MeshBasicMaterial({side:T.DoubleSide})
  for(const object of meshes){
    if(!/\/ (floor|runner|dialStone|grate|iron|gold)$/.test(object.name))continue
    const {attributes:{position:p},index}=object.geometry
    if(!index||object.isInstancedMesh)continue
    const points=[]
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
      if(Math.min(p.getX(a),p.getX(b),p.getX(c))>40.5||
         Math.min(p.getY(a),p.getY(b),p.getY(c))>.05)continue
      for(const k of [a,b,c])points.push(p.getX(k),p.getY(k),p.getZ(k))
    }
    if(!points.length)continue
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    const o=new T.Mesh(g,mat)
    o.matrixWorld.copy(object.matrixWorld)
    o.name=object.name
    items.push(o)
  }
  return items
}

async function main(){
  const {model,axis,leo}=await assemble(),meshes=[]
  model.group.updateMatrixWorld(true)
  model.group.traverseVisible(o=>{if(o.isMesh)meshes.push(o)})
  const paving=pavement(meshes),ray=new T.Raycaster()
  function hit(x,y,z,dx,dy,dz,list=meshes){
    ray.set(new T.Vector3(x,y,z),new T.Vector3(dx,dy,dz).normalize())
    const [h]=ray.intersectObjects(list,false)
    assert(h,'No surface at '+[x,y,z,dx,dy,dz])
    return h
  }
  const floor=(x,z)=>hit(x,.06,z,0,-1,0,paving)
  const dial=meshes.filter(o=>o.name.endsWith(' / dialStone'))
  const [[u,v,du,dv],[l,r,a,b]]=require(path.join(inside,'meridian/blocks.json')).scallop
  // Cross the original camera join, a joint in the black strip, and
  // both ends of the new patch, in the actual rendered UV coordinates.
  for(const d of [a+.001,.266,.699,.701,.751,.861,b-.001]){
    const [x,y,z]=axis(leo+d)
    for(const dx of [l+.001,.49,.878,r-.001]){
      const h=hit(x+dx,.06,z,0,-1,0,dial)
      assert(Math.abs(h.point.y-y)<.00001)
      assert(Math.abs((h.uv.x-u)/du-(dx-l)/(r-l))<.00001)
      assert(Math.abs((h.uv.y-v)/dv-(d-a)/(b-a))<.00001)
    }
  }
  for(const z of [-13.819,13.659]){
    assert(!model.canWalk(2.78,z)&&model.canWalk(2.79,z))
    const report={z,positions:0,min:Infinity,max:-Infinity,shortest:Infinity}
    for(let n=0;n<=3721;n++){
      const x=(279+n)/100
      for(const step of [-.36,0,.36]){
        const lane=z+step
        assert(model.canWalk(x,lane),'Walk blocked '+[x,lane])
        assert.equal(model.ground(x,lane),0)
        if(n%10!==0&&x!==5.26)continue
        const h=floor(x,lane)
        assert(!h.object.name.endsWith('gold'),'Extra bar at '+[x,lane])
        assert(Math.abs(h.point.y)<.015,'Ground out of range '+h.point.toArray())
        report.min=Math.min(report.min,h.point.y)
        report.max=Math.max(report.max,h.point.y)
        report.positions++
      }
    }
    for(const step of [-.36,0,.36])for(const y of [.078,.72,1.63,1.93]){
      const distance=hit(2.79,y,z+step,1,0,0).distance
      assert(distance>40)
      report.shortest=Math.min(report.shortest,distance)
    }
    // At 8 degrees the centre ray can hit a seasonal painting frame
    // in the southern aisle. Look just above it from all three stations.
    for(const x of [2.79,3.15,3.5]){
      const forward=hit(x,1.63,z,1,Math.tan(8.7*Math.PI/180),0)
      assert(forward.object.name.endsWith(z<0?'testamentRose':'gospelRose'))
      report.rose=forward.object.name
    }
    report.behind=hit(2.79,1.63,z,-1,0,0).point.x
    report.above=hit(2.79,1.63,z,0,1,0).point.y
    assert(report.behind<2.45&&report.above>2)
    report.levels=[2.79,3.15,5.26,7.065].map(x=>floor(x,z).point.y)
    console.log(JSON.stringify(report))
  }
  for(const x of [5,8])for(let j=-139;j<139;j++)assert(model.canWalk(x,j/10))
  // A transverse sample at 5.26 m catches even a narrow strip intersecting
  // only one end of the former line. Do not sample the engaged wall piers.
  for(let n=0;n<541;n++)assert(!floor(5.26,-27.003+n/10).object.name.endsWith('gold'))
}
main().catch(e=>{console.error(e);process.exitCode=1})

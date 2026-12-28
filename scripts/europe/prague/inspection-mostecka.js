import * as T from 'three'
import {inspectPalace} from './kinsky_inspection.js'
import {arcades,axis,arcadePier,arcadeBack} from '../../../web/europe/prague/mostecka/passage.js'
import {prepareSlopes,roofing} from '../../../web/europe/fabric/index.js'
import {rows,electric} from '../../../web/europe/prague/mostecka/posts.js'
import {createPrague} from '../../../web/europe/prague/index.js'
import {mosteckaAt,mosteckaSeconds,mosteckaLength} from '../../../web/europe/prague/mostecka/path.js'
function passages(city){
  const route=(u,d)=>axis.plan(u,-d)
  const allowed=(u,d)=>{
    const [x,z]=route(u,d)
    const h=city.approach(x,z)
    if(h==null||Math.abs(city.walk(x,z)-h)>.001)throw Error('Arcade blocked at '+[u,d,x,z])
    return [x,h,z]
  }
  const solid=(u,d)=>{
    if(city.approach(...route(u,d))!=null)throw Error('Missing arcade obstacle '+[u,d])
  }
  const lamps=city.group.userData.lampCentres
  const gas=rows.reduce((s,r)=>s+(r[3]||1),0)
  if(lamps.length!==3*(gas+electric.length)||!lamps.every(Number.isFinite))throw Error('Incorrect lamp centres')
  let previous=null,worst=0
  const walking=[]
  for(let u=.3;u<axis.w-.21;u+=.1){
    const [x,h,z]=allowed(u,3.13)
    solid(u,arcadeBack)
    if(previous!=null)worst=Math.max(worst,Math.abs(h-previous))
    previous=h
    walking.push([x,h,z])
  }
  let openings=0
  for(const site of arcades){
    let start=site.a
    for(const [l,r] of site.arches){
      solid((start+l)*.5,.44)
      solid((start+l)*.5,arcadePier*.97)
      for(let d=-.21;d<=4.8;d+=.15)allowed(.5*(l+r),d)
      openings++
      start=r
    }
    solid((start+site.b)*.5,.56)
  }
  // Cast along the occupied route at eye height. This catches an old
  // municipal party wall left across the new openings, even if the
  // navigation mask itself still reports a clear covered walkway.
  const blocking=city.group.children.filter(m=>m.isMesh&&
    (/^Praha · wall/.test(m.name)||m.name.startsWith('Praha · Mostecká · ')))
  const ray=new T.Raycaster()
  const cast=(u,v,U,V)=>{
    const from=new T.Vector3(...allowed(u,v)),to=new T.Vector3(...allowed(U,V))
    from.y+=1.6;to.y+=1.6
    ray.far=from.distanceTo(to)
    ray.set(from,to.sub(from).normalize())
    const hit=ray.intersectObjects(blocking,false)[0]
    if(hit)throw Error('Arcade obstacle '+hit.object.name+' '+hit.point.toArray())
  }
  for(const d of [2.05,3.13,4.24])cast(.35,d,axis.w-.32,d)
  for(const site of arcades)for(const [l,r] of site.arches)cast(.5*(l+r),-.24,.5*(l+r),4.68)
  for(const d of [3.071,3.91,4.633]){
    cast(-1.886,d,3.108,d)
    cast(3.108,d,-1.886,d)
  }
  solid(-.716,2.33)
  solid(-1.419,1.107)
  return {openings,eastPasses:6,coveredStations:walking.length,worst,gas,electric:electric.length}
}

async function inspect(){
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(1152,680)
  const camera=new T.PerspectiveCamera(62,1152/680,.073,4300)
  const scene=new T.Scene()
  const sun=new T.DirectionalLight(0xfff1d6,2.5)
  sun.position.set(250,450,160)
  const ambient=new T.HemisphereLight(0xffffff,0xb1967d,1.7)
  const city=await createPrague({prepare:prepareSlopes})
  const finishRoofs=await roofing(city)
  const arcade=passages(city)
  scene.add(sun,ambient,city.group)
  const water=new T.Mesh(city.waterGeometry,new T.MeshBasicMaterial({color:0x476783,side:T.DoubleSide}))
  scene.add(water)
  const positions=[]
  let worstStep=0,nearest=1e6
  const additions=city.group.children.filter(m=>m.name.includes('Praha · Mostecká · '))
  const vertices=additions.reduce((s,m)=>s+m.geometry.attributes.position.count,0)
  const triangles=additions.reduce((s,m)=>s+(m.geometry.index?.count??0)/3,0)
  const maps=[...new Set(additions.map(m=>m.material.map).filter(Boolean))]
  const texels=maps.reduce((s,t)=>s+t.image.width*t.image.height,0)
  for(let i=0;i<=mosteckaSeconds*30;i++){
    const t=i/30
    const {eye:[x,y,z]}=mosteckaAt(t,city.walk)
    const h=city.height(x,z),a=city.approach(x,z)
    if(![x,y,z,h].every(Number.isFinite))throw Error('Non-finite station '+i)
    if(h>y-.7&&a==null)throw Error('Obstructed at '+[i,x,y,z,h,city.lookup(x,z).id])
    if(i)worstStep=Math.max(worstStep,Math.abs(positions[i-1][1]-y))
    for(const [,a,c,n] of rows)if(n)nearest=Math.min(nearest,Math.hypot(x-a,z-c))
    positions.push([x,y,z])
  }
  const measure=([x,z,X,y,Z,fov=61])=>({eye:[x,city.walk(x,z)+1.63,z],target:[X,y,Z],fov})
  const detail={
    returnArch:[-478.33,-116.25,-486.42,13.26,-115.45,60],
    returnVault:[-490.9,-115.84,-484.46,11.72,-114.75,73],
    alley:[-382.27,-92.5,-388.5,11.61,-81.94,65],
    lane:[-387.21,-87.54,-388.15,11.97,-77.32,65],
    marker:[-424.38,-101.94,-431.74,9.0,-104.3,66],
    ground:[-358.83,-82.23,-374.81,8.28,-86.4,61],
    saxony:[-354.2,-88.7,-359.3,12.2,-79.9],
    bear:[-353.6,-80.6,-353.9,11.5,-90.4,69],
    return:[-376.9,-87.64,-340.1,15.03,-81.8],
    gable:[-378.28,-84.6,-372,12.8,-96.2,69],
    eagle:[-408.94,-102.9,-411.37,13.1,-91.32,69],
    palace:[-431.25,-111.63,-430.04,14.1,-97.81,67],
    shop:[-389.7,-94.25,-394.6,10.22,-86.5,62],
    house:[-405.37,-92.9,-401.55,12.56,-102.86,63],
    east:[-445.9,-110.35,-407.51,13.11,-96.64,59],
    west:[-449.13,-110.9,-552.4,24.97,-140.7,60],
    end:[-475.8,-116.94,-565.04,33.7,-138.28,54],
    roofs:[-410.35,-66.18,-395.38,20.2,-102.05,58],
  }
  const cameras=Object.fromEntries(Object.entries(detail).map(([k,row])=>[k,measure(row)]))
  cameras.roofs.eye[1]=47.4
  Object.assign(cameras,{
    laneFloor:{eye:[-385,8.66,-83.62],target:[-388.96,7.41,-72.53],fov:62},
    laneReverse:{eye:[-389.54,8.14,-69.12],target:[-384.88,9.21,-85.8],fov:61},
    square:{"eye":[-502.78,12.53,-143.41],"target":[-497.77,18.8,-120.01],"fov":59},
    pet:{"eye":[-481.47,11.24,-125.97],"target":[-487.88,17.04,-118.76],"fov":62},
    art:{"eye":[-497.33,12.45,-126.28],"target":[-497,12.91,-115.64],"fov":59},
    inside:{"eye":[-490.72,11.71,-115.96],"target":[-517.96,12.62,-120.44],"fov":70},
    pass:{"eye":[-524.09,12.63,-121.44],"target":[-495.83,12.09,-117.93],"fov":68},
    cafe:{"eye":[-515.46,12.5,-141.4],"target":[-518.19,18,-123.67],"fov":59},
    key:{"eye":[-537.34,13.03,-145.81],"target":[-529.51,18.1,-125.03],"fov":57},
    kino:{"eye":[-480.16,11.12,-120.8],"target":[-469.62,14.69,-109.9],"fov":65},
    en:{"eye":[-495.09,11.34,-126.12],"target":[-459.16,15.48,-112.29],"fov":61},
    bank:{"eye":[-508,12,-134],"target":[-486,22,-132],"fov":60},
    corners:{"eye":[-493,11.5,-124.1],"target":[-479,16,-128],"fov":65},
    copper:{"eye":[-510,39,-118],"target":[-486,31,-130],"fov":45},
    kinoWest:{"eye":[-482,11.63,-119.18],"target":[-481.6,13.31,-112],"fov":64},
    cinema:{"eye":[-472.1,11.46,-118.02],"target":[-470.37,13.31,-110],"fov":67},
    attics:{"eye":[-503.1,34.1,-138.5],"target":[-497.52,28.67,-118.03],"fov":48},
    housetops:{"eye":[-533.1,32.73,-141.51],"target":[-529.27,27.38,-121.92],"fov":48},
    dormers:{"eye":[-402.65,30.12,-78.57],"target":[-384.61,25.02,-69.93],"fov":53},
    southroof:{"eye":[-477.1,36.11,-128.88],"target":[-473.42,25.28,-106.49],"fov":51},
    northroof:{"eye":[-463.6,35.11,-97.88],"target":[-469.42,24.79,-127.49],"fov":51},
    entrance:{"eye":[-493.89,11.64,-121.37],"target":[-488.79,12.33,-128.68],"fov":55},
  })
  const pose=t=>mosteckaAt(t,city.walk)
  const shots=Array.from({length:20},(_,i)=>String(i*4))
  const views=[...shots,...Object.keys(cameras),'n16','n24','n36','n52','n72','n_inside','n_cafe','n_corners','n_cinema','n_lane','n_laneFloor']
  if(nearest<.57)throw Error('The route is too close to a post')
  window.check={views,arcade,palace:inspectPalace(city),stations:positions.length,worstStep,length:mosteckaLength,nearest,vertices,triangles,texels}
  window.trace=(x,y)=>{
    const ray=new T.Raycaster()
    camera.updateMatrixWorld()
    ray.setFromCamera({x:x/576-1,y:1-y/340},camera)
    return ray.intersectObjects(city.group.children,false)
      .filter(hit=>hit.object.visible&&hit.distance<60.)
      .map(h=>[h.object.name,...h.point.toArray().map(v=>+v.toFixed(3)),h.uv?.toArray().map(v=>+v.toFixed(3)),h.faceIndex]).slice(0,5)
  }
  window.more=views=>Object.assign(cameras,views)
  window.view=(name,interactive=false)=>{
    const night=/^n[0-9_]/.test(name)
    const id=night?name.replace(/^n_?/,''):name
    const {eye,target,fov,roll=0}=cameras[id]||pose(+id)
    if(!eye.every(Number.isFinite))throw Error('Invalid camera '+name)
    sun.intensity=night?.13:2.5
    ambient.intensity=night?.22:1.7
    scene.background=new T.Color(night?0x091834:0xc2e0ed)
    scene.fog=new T.FogExp2(night?0x121c3c:0xf3ece1,night?.00072:.00065)
    camera.position.set(...eye);camera.lookAt(...target);camera.rotateZ(roll*Math.PI/180);camera.fov=fov;camera.updateProjectionMatrix()
    city.update(0,night?1:0,camera)
    finishRoofs(camera)
    renderer.render(scene,camera)
    if(renderer.getContext().isContextLost())throw Error('WebGL context lost')
    return {eye,target,fov,url:interactive?'':renderer.domElement.toDataURL('image/jpeg',.93)}
  }
  window.finish=()=>{city.dispose();water.material.dispose();renderer.dispose()}
}
inspect().catch(e=>window.failure=e.stack||e.message)

import churchesChart from './maps/churches.webp'
import pragueChart from './maps/prague.webp'
import {vitusObstacle} from './prague/vitus/exterior.js'
import {quayBarrier} from './prague/gates.js'
import {streetLamps} from './lamps/index.js'
import {southObstacle} from './prague/southRow/index.js'
import {bellThreshold} from './prague/cupola/door.js'
import {belfryTop} from './prague/cupola/clockStreet.js'
import {karmelitskaBlocked} from './prague/karmelitska/index.js'
import {malaObstacle} from './prague/mala/index.js'
import {hillObstacle} from './prague/hill/index.js'
import {storchObstacle} from './prague/storch/index.js'
import {oldNicholas,oldEntrance,removeFlatWall} from './oldSquare/nicholas.js'
import {northRow,northDoor,maskSlopes} from './oldSquare/row.js'
import * as T from 'three'
import {prepareSlopes,roofing} from './fabric/index.js'
import {gardenTop} from './prague/cupola/innStreet.js'
import {cafeTop} from './prague/mostecka/patio.js'
import {parkingPostTop} from './prague/mostecka/stops.js'
import {parkedTop,trafficDate} from './prague/cupola/parking.js'
import {winterObstacle} from './prague/cupola/winter.js'
import {terraceTop} from './prague/cupola/veranda.js'
import {precinctBlocked} from './prague/cupola/precinct.js'
import {trinityBlocked} from './prague/cupola/trinity.js'
import {entryBlocked} from './prague/cupola/professed.js'
import {westFront} from './westgate/index.js'
import {southRail} from './prague/svSouth/entrance.js'
import {westBase,doorstep,obstacle as westObstacle} from './westgate/grade.js'
import {openPassage,passage} from './tyn/entry.js'
import {createPrague} from './prague/index.js'
import {interior as vitus} from './prague/vitus/index.js'
import {interior as tyn} from './tyn/index.js'
import {interior as nicholas} from './prague/nicholas/index.js'
import {createMilan} from './milan/index.js'
import {vestibule} from './milan/vestibule.js'
import {inOpening} from './milan/threshold.js'
import {apronAt,apronBlocked,piazzaRise} from './milan/apron.js'
import {domes} from './domes/index.js'
import {interior} from './inside/index.js'
import {squares} from './place/index.js'
import {crowd} from './people/index.js'
import {atmosphere} from './sky.js'
import {river} from './river.js'
import {statues} from './statuary/index.js'
import {maskQuay,createQuay} from './quay/index.js'
import {salvator,maskSalvator} from './salvator/index.js'
import {interior as francis} from './prague/francis/interior.js'
import {interior as salvatorNave} from './salvator/interior/index.js'
import {charles} from './cross/index.js'
import {surroundings as galleria} from './galleria/index.js'
import {fora} from './domes/fora.js'
import {fountains} from './place/fountains.js'
import {excavation} from './place/excavation.js'
import {lens} from './lens.js'

// These are the only four changed areas. Their survey geometry stays in
// memory to allow an instantaneous return to Prague, including original roofs.
// The southeast court meets the east paving at z=361. A 17 m
// interruption here used to expose the Prague terrain across V19.
export const parcels=[
  [190,260,497,380,5.61],[326,-587,651,-412,5.6],[715,140,969,318,9.46],[571,27,715,376,9.46],
  [169,215,347,420,5.61],[221,140,340,215,5.61],[291,379,455,535,5.61],[345,169,385,254,5.61],
  // Via San Raffaele and the two passages to Berchet. Preserve the
  // original Prague blocks in the other map, including their terrain.
  [336,124,419,175,5.61],[383,166,421,187,5.61],[351,84,400,128,5.61],
  [416,128,431,161,5.61],[336,102,360,129,5.61],
  [227,72,336,141,5.61],[223,49,294,72,5.61],
  [126,262,169,357,5.61],[126,388,169,418,5.61],
  [385,186,456,260,5.61],[461,210,537,260,5.61],[497,252,556,361,5.61],[449,361,555,451,5.61]
]
const localRooms={castle:vitus,tyn,nicholas,francis,salvator:salvatorNave}
const doors={milan:[331,320],fiore:[412,-500],agnese:[667,201],loreto:[847,195],nome:[827.5,260.7]}
const cathedrals=[{id:'milan',name:'米兰大教堂',bounds:[-31,-48,156,48],create:createMilan,interior},...domes]
export async function city(canvas,status=()=>{},testing=false){
  const low=matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<5
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:testing})
  renderer.autoClear=false
  renderer.info.autoReset=false
  const scene=new T.Scene(),changed=new T.Group(),camera=new T.PerspectiveCamera(59,1,.15,4930)
  camera.layers.enable(1)
  const output=lens(renderer,low,camera)
  const parkingDate=()=>trafficDate(camera)
  status(20,'正在拼合伏尔塔瓦河两岸的实景')
  const [prague,light,landmarks]=await Promise.all([
    createPrague({exclude:parcels,prepare(meshes,header){
      prepareSlopes(meshes,header)
      openPassage(meshes,header)
      westBase(meshes,header)
    },maskFacades(meshes,header){
      removeFlatWall(meshes)
      maskSlopes(meshes,header)
      maskQuay(meshes,header)
      maskSalvator(meshes,header)
    }}),atmosphere(scene,renderer,low),Promise.all(cathedrals.map(b=>b.create()))
  ])
  scene.add(prague.group,changed)
  const [details,northEnd,north]=await Promise.all([roofing(prague),oldNicholas(prague),northRow(prague)])
  status(61,'铺设石板、花岗岩与大理石嵌线')
  const sites=cathedrals.map((site,i)=>{
    const [x,z]=doors[site.id],y=prague.ground(x,z),base=y+(site.id==='milan'?1:0)
    const output=landmarks[i]
    output.group.position.set(x,base,z)
    changed.add(output.group)
    return {...site,x,y,z,base,output}
  })
  const byId=Object.fromEntries(sites.map(v=>[v.id,v]))
  light.northRoof.add(byId.milan.output.group.position)
  const [plazas,people,saints,school,westPortals,lamps,king,quay,saviour]=await Promise.all([
    squares(prague.sites,sites,prague),crowd(prague,sites),statues(prague),passage(prague.ground),westFront(prague),streetLamps(prague),charles(prague),createQuay(prague),salvator(prague)
  ])
  changed.add(plazas.group)
  const [courts,arcades,ends]=await Promise.all([fora(),galleria(),fountains()])
  const surroundings=[...courts,ends,{...arcades,id:'milan',bounds:[-208,-273,228,217]}]
  const neighbours=surroundings.map(output=>{
    const {x,y,z}=byId[output.id]
    output.group.position.set(x,y,z)
    changed.add(output.group)
    return {x,z,base:y,output,id:output.id,bounds:output.bounds,approach:output.approach}
  })
  const buildings=sites.concat(neighbours)
  const forum=neighbours.some(s=>s.id==='loreto')?excavation(prague,plazas,byId.loreto,byId.milan):null
  scene.add(people.group,saints.group,school.group,westPortals,lamps.group,king.group,saviour.group)
  const water=river(scene,prague,light,low)
  status(82,'校正太阳、拱影和水面的倒影')
  let original=false,indoor=null,cut=true
  function reset(){cut=true;light.refresh()}
  function setOriginal(on){
    original=Boolean(on);prague.setOriginal(original);lamps.setOriginal(original);changed.visible=!original
    if(forum)forum.active.value=!original
    reset()
  }
  function surface(x,z){
    let y=Math.max(prague.height(x,z),cafeTop(x,z,camera.userData.calendar),belfryTop(x,z,camera.userData.calendar),gardenTop(x,z,camera.userData.ridge),parkedTop(x,z,parkingDate()),parkingPostTop(x,z,camera.userData.calendar),terraceTop(x,z,camera.userData.ridge),winterObstacle(x,z,camera.userData.ridge,0,prague.walk),saints.height(x,z),king.height(x,z),quay.height(x,z),saviour.height(x,z))
    y=Math.max(y,oldEntrance(x,z)??-Infinity,school.height(x,z))
    if(!original){
      y=Math.max(y,plazas.height(x,z))
      const rise=piazzaRise(x-sites[0].x,z-sites[0].z)
      if(rise>0)y=Math.max(y,sites[0].y+rise)
      for(const s of buildings){
        const a=x-s.x,b=z-s.z,[l,n,r,d]=s.bounds
        if(a>=l&&a<=r&&b>=n&&b<=d)y=Math.max(y,s.base+s.output.height(a,b))
      }
    }
    return y
  }
  function stair(x,z){
    const entry=school.approach(x,z)??doorstep(x,z)??oldEntrance(x,z)??king.ground(x,z)??quay.ground(x,z)??saviour.ground(x,z)
    if(entry!=null)return entry
    if(original)return null
    for(const s of buildings){
      const h=s.approach?.(x-s.x,z-s.z)
      if(h!=null)return s.base+h
    }
    return null
  }
  function ground(x,z){
    const step=stair(x,z)
    if(step!=null)return step
    const ground=prague.walk(x,z)
    if(!original){
      const a=x-sites[0].x,b=z-sites[0].z
      if(inOpening(a,b))return sites[0].base+.0055
      const level=apronAt(a,b)
      if(level!==null)return sites[0].base+level
      const rise=piazzaRise(a,b)
      if(rise>0)return sites[0].y+rise
    }
    return ground
  }
  function land(x,z){
    if(cafeTop(x,z,camera.userData.calendar,.18)>0||belfryTop(x,z,camera.userData.calendar,.181)>0||gardenTop(x,z,camera.userData.ridge,.183)>0||parkedTop(x,z,parkingDate(),.183)>0||parkingPostTop(x,z,camera.userData.calendar,.183)>0||winterObstacle(x,z,camera.userData.ridge,.147,prague.walk)>0||terraceTop(x,z,camera.userData.ridge,.138)>0||precinctBlocked(x,z)||trinityBlocked(x,z)||entryBlocked(x,z)||karmelitskaBlocked(x,z,camera.userData.calendar)||king.blocks(x,z)||quay.blocks(x,z)||saviour.blocks(x,z))return null
    const tower=bellThreshold(x,z)
    if(tower!==undefined)return tower
    // The recessed west doorway has a measured canopy directly overhead.
    const west=prague.approach?.(x,z,camera.userData.calendar)
    if(west!=null)return west
    const y=ground(x,z)
    if(prague.bankBlocks(x,z)||quayBarrier(x,z)||vitusObstacle(x,z)||lamps.obstacle(x,z)||southObstacle(x,z)||storchObstacle(x,z)||hillObstacle(x,z)||malaObstacle(x,z)||forum?.contains(x,z)||school.obstacle?.(x,z)||westObstacle(x,z)||southRail(x,z)||northDoor(x,z))return null
    if(stair(x,z)!=null)return y
    if(prague.river(x,z)!=null&&prague.walk(x,z)<2.4)return null
    // Ignore the tree crown for walking, never an actual building.
    if(prague.lookup(x,z).y-y>1.09||saints.height(x,z)>y+1)return null
    if(!original){
      if(plazas.height(x,z)>y+.41)return null
      for(const s of buildings){
        const a=x-s.x,b=z-s.z,[left,north,right,south]=s.bounds
        if(a<left||a>right||b<north||b>south)continue
        if(s===sites[0]){
          if(apronBlocked(a,b))return null
          if(inOpening(a,b)||apronAt(a,b)!==null||a<-4.55&&Math.abs(b)<43)continue
        }
        if(s.output.height(a,b)+s.base>y+.85)return null
      }
    }
    return y
  }
  function resize(w=innerWidth,h=innerHeight,scale){
    const p=scale||Math.min(devicePixelRatio||1,low?1.35:1.85,Math.sqrt((low?1340000:2740000)/(w*h)))
    renderer.setPixelRatio(p);renderer.setSize(w,h,false)
    camera.aspect=w/h;camera.updateProjectionMatrix();reset()
  }
  resize()
  people.setGround(ground)
  people.setLamps(lamps.field)
  byId.fiore?.output?.terraceVisitors?.(people,byId.fiore)
  const rooms=new Map()
  const westGate=vestibule(renderer,byId.milan,room,people,low)
  async function room(id){
    if(!roomAvailable(id))throw Error('尚无该堂室内')
    if(!rooms.has(id))rooms.set(id,(async()=>{
      const model=await (localRooms[id]||byId[id].interior)(),scene=new T.Scene()
      scene.background=new T.Color(0x151311)
      scene.add(model.group)
      const result={...model,id,scene}
      if(id==='milan')westGate.prepared(result)
      return result
    })().catch(e=>{rooms.delete(id);throw e}))
    return rooms.get(id)
  }
  function roomAvailable(id){return Object.hasOwn(localRooms,id)||Boolean(byId[id]?.interior)}
  function setRoom(model){
    indoor=model
    if(people.group.parent!==(indoor?.scene||scene))(indoor?.scene||scene).add(people.group)
    reset()
  }
  function render(dt,t,sky,force=false){
    renderer.info.reset()
    const p=camera.position
    camera.near=indoor?.043:(camera.userData.plateNear||T.MathUtils.clamp((p.y-prague.ground(p.x,p.z))*.004,.135,1.2))
    camera.far=indoor?440:4930
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const n=light.update(dt,t,camera,sky,force||cut)
    westGate.update(camera,t,n,light,force||cut,!indoor&&!original)
    people.update(t,camera,original,light,indoor)
    if(indoor){
      renderer.shadowMap.needsUpdate=false
      indoor.update?.(t,n,camera)
      indoor.reflect?.(renderer,indoor.scene,camera,t,low,force||cut)
    }else{
      prague.update(t,n,camera)
      details(camera)
      northEnd(n,camera)
      north(n,camera)
      westPortals.update(n)
      lamps.update(n,camera)
      if(!original){
        for(const s of buildings)s.output.update?.(t,n,camera)
        plazas.update(t,n)
      }
      school.update?.(t,n,camera)
      saints.update(t,n,camera)
      king.update(n,camera)
      quay.update(n,camera)
      saviour.update(n,camera)
      water.render(renderer,camera,t,cut||force)
      if(!original)arcades.renderShop(scene,renderer,camera,t,low,cut||force)
    }
    output.render(indoor?.scene||scene,camera,n,!!indoor)
    cut=false
  }
  // Static geography, live pins. Compiling the whole exterior on the first
  // indoor map click stalls the main thread. Only the offline chart tool
  // should ever request a fresh readback. Rows follow WebGL (CSS flips Y).
  function chart(refresh=false){
    if(!refresh||!testing)return original?pragueChart:churchesChart
    const bird=new T.OrthographicCamera(-1280,1280,800,-800,20,980)
    bird.position.set(0,660,0);bird.up.set(0,0,-1);bird.lookAt(0,0,0);bird.updateMatrixWorld()
    const rt=new T.WebGLRenderTarget(1152,720,{texture:new T.Texture()})
    rt.texture.colorSpace=T.SRGBColorSpace
    const buf=new Uint8Array(rt.width*rt.height*4)
    const fog=scene.fog.density,old=renderer.getRenderTarget(),material=water.water.material
    const surface=new T.MeshBasicMaterial({color:0x315764,side:T.DoubleSide})
    scene.fog.density=0
    water.water.material=surface;people.group.visible=false
    try{
      // Direct links can start indoors. In that case there is no depth
      // texture for the outdoor sun yet. Populate it before rendering
      // materials that sample a sampler2DShadow on the overhead map.
      renderer.shadowMap.needsUpdate=true
      renderer.setRenderTarget(rt);renderer.clear()
      renderer.render(scene,bird)
      renderer.readRenderTargetPixels(rt,0,0,rt.width,rt.height,buf)
      const canvas=document.createElement('canvas')
      canvas.width=rt.width;canvas.height=rt.height
      canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buf.buffer),rt.width,rt.height),0,0)
      return canvas.toDataURL('image/webp',.89)
    }finally{
      renderer.setRenderTarget(old);rt.dispose();scene.fog.density=fog
      water.water.material=material;surface.dispose();people.group.visible=true
      reset()
    }
  }
  return {chart,scene,renderer,camera,output,light,render,resize,reset,prague,sites,neighbours,forum,byId,surface,ground,land,people,room,roomAvailable,
    setRoom,setOriginal,get indoor(){return indoor},get original(){return original},low}
}

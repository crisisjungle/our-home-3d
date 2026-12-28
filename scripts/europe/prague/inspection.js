// Browser half of verify.cjs. Keep the fixture deterministic and independent
// of the sky, water, churches, people, and separate bridge sculpture package.
import * as T from 'three'
import { createPrague } from '../../../web/europe/prague/index.js'

const parcels = PRAGUE_PARCELS
const cameras = {
  river: [92,29,283,-424,50,-237,52],
  roofs: [-364,88,38,-676,98,-350,49],
  bridge: [48,14.58,12.2,-295,17,-66,63],
  bridgePhoto: [-131.241868,14.4313084,-19.0696007,-38.1051097,14.8031014,-6.3650322,17.7338361],
  bridgeRows: [-110.5,14.67,-13.49,-109.61,13.01,-13.25,58],
  bridgeFans: [-110.5,14.67,-15.10,-107.41,13.01,-14.33,61],
  quay: [-91.2,14.65,-13.4,-89.31,15.96,-19.44,48],
  oldGate: [136,13.76,32.6,145.05,15.12,35.05,65],
  oldGateReturn: [172,10.98,42.3,147,14,35.5,64],
  oldGateInterior: [149.7,12.52,36.38,174,13,43,66],
  oldGateVault: [149.7,12.52,36.38,152,19.9,37.13,72],
  lesserGate: [-314.6,9.67,-75.6,-331.1,12.2,-81.01,57],
  lesserGateReturn: [-357,8.73,-83.1,-329.9,13,-81.4,63],
  lesserStraight: [-315.6,9.63,-78.66,-329.52,13.4,-81.025,58],
  lesserOuter: [-296.54,10.3,-69.5,-329.52,22.01,-82.54,60],
  lesserArches: [-340.35,8.61,-80.94,-328.89,12.5,-81.19,76],
  lesserSky: [-332.8,8.64,-81.02,-334.04,19.5,-81.025,69],
  oldExterior: [173,11.2,41.4,155.8,21.8,38.7,65],
  partyBefore: [761,35,198,823,20,162,65],
  composedWall: [761,35,198,823,20,162,65],
  composedWallNear: [851,11.09,175,859,24,148,61],
  composedWallDetail: [887,11,152,888,19,122,55],
  composedMilan: [448,27.4,271,520,16,208,64],
  composedFiore: [511,29,-441,657,21,-536,53],
  composedNavona: [611,31,118,607,16,23,65],
  partyAfter: [761,35,198,823,20,162,65],
  oldApproach: [187,9.7,39.43,149.47,17.42,36.69,53],
  oldRamp: [174,10.63,42.68,158.2,10.66,43.24,63],
  customsFront: [-318.49,9.94,-79.71,-320.61,11.17,-73.65,62],
  customsDoor: [-319.94,9.66,-75.87,-320.48,9.3,-73.66,67],
  customsWalk: [-309.32,10.31,-74.13,-325.17,11.5,-78.23,55],
  meridian: [703.12,8.99,-119,703.3,12.1,-96.5,63],
  southWall: [716.1,9.66,-103.3,729.1,15.76,-72.4,58],
  northArch: [-60,16,-45,-94,15,-17,50],
  southArch: [-35,13.6,8.41,-58.84,15.74,-13.38,50],
  westSteps: [-842.3,74.33,-463.77,-835.6,74.5,-466.27,61],
  orloj: [665.05743,9.08,-41.37174,659.1129,13.72,-53.84792,57],
  clockClose: [660.60979,15.56,-50.7063,659.31937,15.53,-53.41459,56],
  clockMosaic: [661.63,8.91,-49.19,660.26,7.2,-51.97,58],
  oldTown: [586,60,-77,804,39,-133,54],
  tyn: [690,36,-97,788,46,-137,49],
  westGate: [-856.57,74.30,-458.40,-832.24,85,-467.56,65],
  castleCourt: [-833.6,74.15,-400.,-655.,418.,-715.8,34.8],
  branches: [-427,38,-524,-429,21,-468,51],
  branchesRear: [-400,32,-455,-390,23,-472,49],
  castle: [-371,182,-141,-782,117,-484,38],
  statueView: [51,35,163,-86,13,-10,42],
  milanSite: [338,301,526,333,4,272,41],
}

function requireCheck(ok, message) {
  if (!ok) throw Error(message)
}

async function inspect() {
  const renderer = new T.WebGLRenderer({ antialias:true, preserveDrawingBuffer:true })
  renderer.setSize(innerWidth,innerHeight)
  document.body.append(renderer.domElement)
  const camera = new T.PerspectiveCamera(53,innerWidth / innerHeight,.25,6500)
  const scene = new T.Scene()
  scene.background = new T.Color()
  const sun = new T.DirectionalLight(0xfff1d6,2.5)
  sun.position.set(250,450,160)
  const ambient = new T.HemisphereLight(0xffffff,0xb1967d,1.7)
  scene.add(sun,ambient)
  let prepared = false
  const city = await createPrague({exclude:parcels, prepare(meshes,header) {
    requireCheck(meshes.roofs.geometry.index && header.features.length===3010,'Mesh preparation hook')
    requireCheck(JSON.stringify(header.refinedSites)===JSON.stringify(parcels),'Rebuild Prague terrain for changed host sites')
    prepared = true
  }})
  requireCheck(prepared,'Mesh preparation hook not called')
  const water = new T.Mesh(city.waterGeometry, new T.MeshBasicMaterial({ side:T.DoubleSide }))
  scene.add(city.group,water)
  const {sites} = city
  const checks = [
    [0,3,'1000484'], [-785,-480,'70215'], [790,-132,'79878'], [622,-60,'80697'], [146,35,'81184'],
    // Both street corners beside Old Town Hall survive the final insertion.
    [595.1,-21.28,'81163'], [608.89,-23.89,'81166'], [696.5,-23.47,'81191'],
    [712.89,-26.74,'81322'], [691.9,-10.04,'81371'], [719.11,-23.05,'81504'],
    [681.8,-7.24,'81515'],
  ]
  for (const [x,z,id] of checks) {
    const a = city.lookup(x,z)
    requireCheck(a.id===id && a.url.includes('arcgis.com/'), 'Survey reference mismatch at ' + [x,z])
  }
  requireCheck(city.stats.objects===3010 && city.stats.removed>150, 'Unexpected city coverage')
  requireCheck(city.stats.partyWalls>460,'Lost measured material on exposed party walls')
  const repaired=city.group.children.filter(m=>/^Praha · wall[0-9]+$/.test(m.name))
  requireCheck(repaired.length===8&&repaired.every(m=>m.geometry.getAttribute('gableUv')),'Missing secondary wall UVs')
  requireCheck(city.lamps.length===30,'Charles Bridge lamp count')
  requireCheck(Math.abs(city.river(0,0)-.04)<.02 && city.river(622,-60)===null, 'Water extent')
  requireCheck(city.walk(0,3)>12.8 && city.walk(0,3)<13.3, 'Bridge deck altitude')
  // Test the western flight from the courtyard through the south leaf.
  const steps=[[8.4,null],[7.18,72.834],[6.74,73.006],[5.35,73.178],[4.05,73.336],[3.55,null]]
  for (const [d,h] of steps) {
    const x=-832.24-.935876*d+.35233*.99,z=-467.56+.35233*d+.935876*.99
    requireCheck(city.approach(x,z)===h && (h===null || city.walk(x,z)===h),'West step at '+d)
  }
  const clock=city.lookup(659.29,-53.474)
  requireCheck(clock.id==='80697' && city.height(659.29,-53.474)>20.,'Clock case and spindle alignment')
  const rose=city.lookup(660.199,-51.943)
  requireCheck(rose.layer!=='building','Clock rosette must remain walkable')
  // Neither tower interrupts the bridge route. Camera clearance still
  // includes the arch above the person. Test the passage and both jambs.
  let tunnelSamples=0
  for(const [x,z,a,b,rise] of [[145.05,35.05,156.325,38.15,19],[-329.51,-81.025,-336.04,-80.835,16]]){
    const n=Math.hypot(a-x,b-z),dx=(a-x)/n,dz=(b-z)/n
    for(const lateral of [-2.16,0,2.16]){
      let last
      for(let i=0;i<=48;i++){
        const u=x+dx*n*i/48-dz*lateral,v=z+dz*n*i/48+dx*lateral
        const y=city.approach(u,v)
        requireCheck(y!==null&&y>5.9&&Math.abs(city.walk(u,v)-y)<.001,'Inaccessible gate at '+[u,v])
        requireCheck(last===undefined||Math.abs(last-y)<.14,'Step in gate at '+[u,v])
        if(i>0&&i<48&&(x>0||i<8||i>40))requireCheck(city.height(u,v)>rise,'Missing gate ceiling at '+[u,v])
        if(x<0&&i===24)requireCheck(city.height(u,v)<12,'Lesser Town passage must be open to the sky')
        last=y
        tunnelSamples++
      }
    }
    for(const wall of [-3.54,3.54]){
      requireCheck(city.approach((x+a)/2-dz*wall,(z+b)/2+dx*wall)===null,'Jamb must stay solid')
    }
  }
  // The 2024 bare-earth TIN passes below the old quay. Check that an
  // eye-level walk remains on the measured 2023 ramp into the square.
  for(const z of [38.3,40.75,42.56]){
    let last
    for(let i=0;i<=68;i++){
      const x=158+.5*i
      const level=city.walk(x,z)
      requireCheck(level>7.5&&(!last||Math.abs(last-level)<.168),'Gap in ramp '+[x,z,level,last])
      last=level
    }
  }
  const road=city.group.children.find(m=>m.name==='Praha · deck').geometry
  const dots=road.getAttribute('position'),ramp=road.getAttribute('uv')
  for(let i=0;i<dots.count;i++)if(dots.getX(i)>169)
    requireCheck(ramp.getX(i)>.1&&ramp.getX(i)<.99,'Clamped UV on approach')
  // A walking query must see the same crossfall as the visible deck.
  // This also catches old closure faces that once protruded through it.
  const sections=new Map()
  let deckChecks=0
  for(let i=0;i<dots.count;i++){
    const x=dots.getX(i),cross=Math.abs(ramp.getY(i)-.5)*16
    if(x< -300||x>138||x%2!==0)continue
    if(!sections.has(x)||cross<sections.get(x).cross){
      sections.set(x,{cross,y:dots.getY(i),z:dots.getZ(i)})
    }
  }
  requireCheck(sections.size===220,'Incomplete bridge cross-sections')
  for(const [x,{y,z}] of sections){
    for(let j=-7;j<=7;j++){
      const drop=city.walk(x,z+j*.5)-y
      requireCheck(drop>-.065&&drop<.009&&(Math.abs(j)<6||drop<-.009),
        'Unexpected walking height on the bridge at '+[x,z+j*.5,drop])
      deckChecks++
    }
  }
  for(const [x,z] of [[-323.9,-90.7],[-323.3,-86.47]])
    requireCheck(city.lookup(x,z).id==='78444','Missing canvas at '+[x,z])
  requireCheck(city.group.children.some(m=>m.name==='Praha · frontage0'),'Missing forecourts')
  const groups = city.group.children.filter(m=>m.name.startsWith('Praha · survey'))
  const displayed = () => groups.reduce((a,m)=>a+Math.min(m.geometry.drawRange.count,m.geometry.index.count),0)
  const total = displayed()
  const suppressed = []
  for (let i=1;i<=30;i++) {
    city.setHiddenStatues([i])
    suppressed.push((total-displayed())/3)
    requireCheck(suppressed.at(-1)>0, 'Missing bridge group '+i)
  }
  city.setHiddenStatues(Array.from({length:30},(_,i)=>i+1))
  requireCheck((total-displayed())/3===suppressed.reduce((a,b)=>a+b), 'Overlapping bridge groups')
  city.setHiddenStatues([])
  requireCheck(displayed()===total, 'Could not restore the original bridge')
  let readings=0
  for (const [left,top,right,bottom,grade] of sites) {
    for (let z=top+.25;z<bottom;z+=5) for (let x=left+.25;x<right;x+=5) {
      requireCheck(Math.abs(city.ground(x,z)-grade)<.001, 'Non-level site at '+[x,z])
      requireCheck(city.lookup(x,z).layer!=='building', 'Unremoved building at '+[x,z])
      readings++
    }
  }
  let restored=0
  city.setOriginal(true)
  const sample=[]
  for (let z=265;z<380;z+=12) for (let x=200;x<495;x+=12) {
    const {id,layer} = city.lookup(x,z)
    if (layer==='building') restored++
    sample.push([x,z,id,city.ground(x,z)])
  }
  requireCheck(restored>10, 'Original Prague was not restored')
  city.setOriginal(false)
  city.setOriginal(true)
  for (const [x,z,id,h] of sample) {
    requireCheck(city.lookup(x,z).id===id && city.ground(x,z)===h,'Non-repeatable city switch')
  }
  const ground = city.group.children.find(m=>m.name==='Praha · terrain')
  requireCheck(ground.geometry.attributes.uv,'The steep quays lack their measured UVs')
  const lookout = city.group.children.find(m=>m.name==='Praha · outlook0')
  requireCheck(city.outlook && lookout && !lookout.visible,'Missing or unmasked southern view')
  cameras.outlook=[...city.outlook.p,...city.outlook.look,city.outlook.fov]
  cameras.nightOrloj=cameras.orloj
  cameras.nightWest=cameras.lesserStraight
  cameras.nightOldGate=cameras.oldExterior
  cameras.nightCastle=[156.06,8.92,-107.89,-296.71,21.58,-319.66,16.49]
  const views = [...Object.keys(cameras),'nightRiver','nightRoofs','clearedMilan']
  window.view = name => {
    const night = name.startsWith('night')
    const cut = name==='clearedMilan'||name.startsWith('composed')
    const key = ({nightRiver:'river',nightRoofs:'roofs',clearedMilan:'milanSite'})[name] || name
    const [x,y,z,X,Y,Z,fov] = cameras[key]
    city.setOriginal(!cut)
    city.setHiddenStatues(key==='quay' ? Array.from({length:30},(_,i)=>i+1) : [])
    sun.intensity = night ? .13 : 2.5
    ambient.intensity = night ? .22 : 1.7
    scene.background.set(night ? 0x091834 : 0xc2e0ed)
    scene.fog = new T.FogExp2(night ? 0x121c3c : 0xf3ece1,night ? .00072 : .00065)
    if (key==='outlook') scene.fog.density=.000115
    if (key==='nightCastle') scene.fog.density=.00028
    water.material.color.set(night ? 0x16253c : 0x507a86)
    camera.up.set(...(key==='outlook' ? city.outlook.up : [0,1,0]))
    if(key==='bridgePhoto')camera.up.set(-.00326768,.99998057,-.0053087)
    camera.position.set(x,y,z)
    camera.lookAt(X,Y,Z)
    camera.fov=fov
    camera.updateProjectionMatrix()
    city.update(0,night ? 1 : 0,camera)
    requireCheck(lookout.visible===(key==='outlook'),'Bad distant camera visibility')
    renderer.render(scene,camera)
    requireCheck(!renderer.getContext().isContextLost(),'WebGL context lost')
    const {triangles,calls} = renderer.info.render
    requireCheck(triangles>1000000,'Incomplete Prague geometry in '+name+' ('+triangles+')')
    return {triangles,calls,url:renderer.domElement.toDataURL('image/jpeg',.93)}
  }
  window.finish = () => {
    city.dispose()
    water.material.dispose()
    renderer.dispose()
  }
  window.check = {deckChecks,tunnelSamples,partyWalls:city.stats.partyWalls,steps,objects:city.stats.objects,removed:city.stats.removed,sites,readings,restored,
    statueTriangles:suppressed.reduce((a,b)=>a+b),views}
}
inspect().catch(e=>{window.failure=e.stack || e.message})

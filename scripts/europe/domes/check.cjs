// Render the same physical lights and contact pass as the city. No server is
// started. Output and the transient bundle live outside the working tree.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const { chromium } = require('playwright-core')

const root = path.resolve(__dirname, '../../..')
const out = process.env.EUROPE_DOMES_OUT || '/tmp/ai-runs/home/europe/domes/renders'
const options = new Set(process.argv.slice(2))
const ids = ['fiore', 'agnese', 'loreto', 'nome']
const selected = ids.filter(name => options.has(name))
const stations = options.has('--stations')
const roomPlates = (options.has('--plates') || stations) && options.has('--inside')
const plates = stations
  ? ['roman_stations','fiore_stations','choir_stations','intarsia','quarto','agnese_stations','agnese_altars','lorenesi','bernardo','nomein_15','loreto_bays','vele','crossing_ag'].flatMap(name=>JSON.parse(fs.readFileSync(path.join(__dirname,name+'.json'),'utf8'))).filter(row=>row.inside===roomPlates)
  : options.has('--plates') && JSON.parse(fs.readFileSync(process.env.PLATES || path.join(__dirname,roomPlates?'ceilings.json':'views.json'),'utf8'))
const surroundings = options.has('--fora') || (!!plates && !roomPlates)
const paving = surroundings && (plates || options.has('--pavers'))
const terrace = paving && options.has('--terrace')
// Read the same first four parcel positions as the full city without
// bundling Prague or a second copy of the distant houses into the QA page.
const citySource = paving ? fs.readFileSync(path.join(root,'web/europe/city.js'),'utf8') : ''
const levels = paving ? JSON.parse(citySource.match(/export const parcels=([\s\S]*?\n\])/)[1]).slice(0,4) : []
const doors = paving ? JSON.parse(citySource.match(/const doors=(\{.*?\})/)[1].replace(/(\w+):/g,'"$1":')) : {}
const models = (selected.length ? selected : ids).filter(s=>!surroundings || s!=='nome')
const height = options.has('--small') ? 438 : 756
const width = Math.round(height * 16 / 9)
const survey = options.has('--survey')
const probe = options.has('--probe') || survey
const inspect = !options.has('--test-only')
const sky = !options.has('--inside')
const rooms = !options.has('--outside') && !surroundings
const approaches = {
  fiore: [108,116,-1.35,.451],
  agnese: [16,68.6,-1.35,1.8675],
  loreto: [10,43,-.43,.6],
  nome: [12.41,52,-.42,.684],
}
const outside = {
  fiore: [
    [-64,4.4,.06,0,25,0,46.7],
    [-22.11,1.63,.14,0,12.94,0,65.7],
    [242,155,87,108,42,0,47.5],
    [-125,102,126,65,45,0,38],
    [52.1,93,-29,108,72,0,58],
    [25,7.1,44,54,15.8,13,62],
    [-8,1.63,.3,0,4.8,.02,71],
    [103,75,138,93,45,0,49],
    [-154,309,-13,64,0,0,39],
  ],
  agnese: [
    [-48,2.05,0,7.7,24.11,0,60.7],
    [-79,82,72,12,31,0,43],
    [52,49,-68,15,31,0,48],
    [-15,1.65,3.09,3,12,0,73],
    [-85,64,17,6,25,0,38,2],
    [-25,45,12,13,39,0,53],
  ],
  loreto: [
    [-46,1.73,3.48,8,18,0,50],
    [-32,8.76,-45,10,19,0,44],
    [35,56,47,10,23,0,44],
    [-10,1.71,-1,0,5,0,65],
  ],
  nome: [
    [-49,2.1,1.02,11.4,23.05,0,53],
    [-28,8.54,-51,14,23,0,49],
    [53,61,34,12,28,0,45],
    [-12,1.75,-1.41,0,6,0,65],
    [-88,28,97,11,32,0,18],
  ],
  pair: [
    [-151,37,-19,4,22,31,29],
    [-122,21,-10,4,25,31,26],
    [-61,77,74,5,22,31,58,1],
  ],
}
const plazas = {
  loreto:[
    [-160.65,26.14,-91.87,-82.63,23.87,-29.32,17.8],
    [-100,9.62,61.16,-20,15,49.95,42.68],
    [-66,76,-51,-54,2,34,57],
    [-9,1.65,32,-36,12,31,62],
    [-41.24,16,29.9,-28.05,17.3,31.75,43],
    [-22.3,36.09,22.06,-28.05,33.21,31.75,38],
    [-115,2.8,74,-32.91,11.7,19.4,52],
    [-121.12,1.52,39.32,-22.79,16.44,57.54,44.19],
    [-121.12,5.87,52.33,-21.63,3.19,62.44,43.63],
    [-66,97,38,-66,0,38.9,44],
    [-71.32,1.656,15.24,-64,-1.39,36,49],
    [-54.2,1.63,72.71,-59.5,10.169,88.5,65],
  ],
  agnese:[
    [-76,38,32,-16.4,15.97,8.34,59],
    [-49,1.65,21,-23,9,15,70],
    [-15,2,23,-28.5,3.73,17.4,63],
    [-24,3.88,4,-28.5,4.98,17.4,63],
    [-85,64,17,-8,20,0,50,2],
    [-28,2.13,-39,-30,9.54,-109,57],
    [-27,1.71,-64,-55,8.579,-64,47],
    [-28,2.68,-87,-40,8.12,-113,50],
    [-8.21,1.73,-89,-12.49,12.59,-118,65],
    [-28,2.67,45,-29,8.749,138,47],
    [-23.63,1.65,62,-55,7.39,58,54],
    [-26.9,2.54,93,-17,9.53,137,49],
    [-27,1.73,94,-54,7.83,112,58],
    [-32,1.78,67,-2.36,8.35,72,52],
    [38.22,1.676,120,30.17,5.53,120,72],
    [-152,114,-87,-22,9.5,19,49],
  ],
  fiore:[
    [-5,2,14,-44,11,1,55],
    [-16,1.64,1.25,-31.9,7.18,1.25,64],
    [-65.2,41.08,-68,-23,11,4,53],
    [-91,3.1,-22,-36,13,5,46],
    [-21.5,1.73,1.26,-28,3.61,1.25,64],
    [-16.64,1.648,-5.91,-37.055,9.887,36.336,50],
    [-13.094,1.637,32.82,-3.749,11.036,-42.22,42],
    [77.326,1.644,28.414,76.135,8.731,60.048,44],
    [78.672,1.646,49.951,76.431,3.529,60.349,48],
    [161.1,1.641,38.03,161.01,10.473,-29.56,61],
    [128.221,66.189,-119.735,52.533,23.467,17.876,62],
    [-6.144,1.654,26.03,-19.273,7.639,41.829,57],
    [121.456,1.659,55.057,167.381,7.234,7.344,61],
    [-119.22,1.88,-34.95,-24.69,36.63,-2.35,28.35],
    [-16,1.638,1.24,-28.355,11.87,1.246,39.96],
    [-23.027,1.74,-13.481,6.735,42.351,16.634,54],
    [-11.171,1.628,-3.86,4.932,43.453,29.452,56],
    [101.77,1.643,-53.422,132.41,9.672,-51.838,53],
    [15.96,28.26,30.74,115.51,-14.41,39.82,46],
    [-3.14,23.49,-33.62,-26.99,-12.85,63.5,32.2],
    [-4.86,9.07,52.22,-2.061,3.71,14.761,38.16],
    [24.49,1.636,31.16,15.12,4.782,31.16,61],
    [54.37,1.63,25.62,82.166,5.04,24.593,61],
    [75.087,1.638,31.284,77.254,4.135,20.094,56],
    [-26.01,1.648,2.23,-28.231,1.741,1.81,70],
    [41.63,1.642,-28.97,31.328,4.97,-20.72,58],
    [-6.051,1.614,-17.196,-1.81,1.141,-6.19,54],
    [8.253,1.627,44.112,-0.578,2.224,39.902,58],
    [100.31,1.623,49.023,93.763,3.311,39.018,67],
    [151.98,24.32,39.62,121.26,5.618,23.169,56],
    [8.83,31.738,18.61,80.71,45.218,18.487,54],
    [28.246,34.46,18.567,30.37,31.74,10.08,51],
    [103.524,59.728,29.744,112.485,64.911,11.544,56],
    [46.781,1.627,54.039,34.292,11.487,20.179,67],
    [59.88,2.12,27.238,51.16,2.52,20.318,54],
    [11.24,1.632,-29.76,14.768,4.583,-41.553,50],
    [-21.91,1.75,-18.44,67.07,17.92,-64.08,37.89],
    [-23.34,1.643,-35.31,-12.081,8.39,-44.25,65],
    [42.12,1.655,-28.08,46.12,6.236,-41.452,61],
    [24.97,1.62,-34.11,113.77,17.97,-80.1,28.13],
    [23.61,34.57,-21.73,60.37,-20.36,-114.73,62.26],
    [47.16,42.64,-24.81,37.09,21.37,-48.664,50],
    [86.697,1.712,46.55,87.917,2.982,60.19,43],
    [62.803,1.635,49.732,86.097,4.654,56.667,44],
  ],
}
const browserCode = `
import * as T from 'three'
${terrace?"import {verifyVisitors} from './scripts/europe/domes/lanterna-check.js'":''}
import {verifyAgone,verifyCrossing} from './scripts/europe/domes/agone-check.js'
import {domes} from './web/europe/domes/index.js'
import {regions} from './web/europe/domes/photos.js'
import {fora} from './web/europe/domes/fora.js'
import {fountains} from './web/europe/place/fountains.js'
import {pit} from './web/europe/domes/pit.js'
import {atmosphere} from './web/europe/sky.js'
import {lens} from './web/europe/lens.js'
${paving?"import {squares} from './web/europe/place/index.js'":''}
const w=${width},h=${height}
const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
renderer.info.autoReset=false
renderer.setSize(w,h);renderer.autoClear=false
document.body.appendChild(renderer.domElement)
const camera=new T.PerspectiveCamera(70,w/h,.043,440)
const indoor=new T.Scene(),outdoor=new T.Scene()
indoor.background=new T.Color(0x151311)
const pass=lens(renderer,false)
const ground=new T.Mesh(new T.PlaneGeometry(2000,2000),new T.MeshLambertMaterial({color:0x908e89}))
ground.rotation.x=-Math.PI/2;ground.position.y=${surroundings? -5.47 : -.011};ground.receiveShadow=true
outdoor.add(ground)
const sites = {}
const check=(ok,msg)=>{if(!ok)throw new Error(msg)}
let light
let interior
let current
let key
const g=renderer.getContext()
function position(row) {
  const [x,y,z,a,b,c,F]=row
  camera.near=interior?.043:Math.max(.135,Math.min(1.2,y*.004))
  camera.far=interior?440:4930
  camera.position.set(x,y,z);camera.fov=F
  camera.up.set(0,1,0)
  if(row.length>=11)camera.up.fromArray(row,8)
  camera.lookAt(a,b,c);camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
window.openModel=async (name,inRoom,reference)=>{
  key=name;interior=inRoom
  const place=domes.find(d=>d.id===key)
  if(!inRoom&&!light)light=await atmosphere(outdoor,renderer,false)
  if(!inRoom&&${surroundings}){
    const start=performance.now(),all=await fora()
    const ancillary=all.find(o=>o.id===name)
    for(const o of all)if(o!==ancillary)o.dispose()
    if(!ancillary)throw new Error('No site '+name)
    const box=new T.Box3().setFromObject(ancillary.group)
    const [l,n,r,s]=ancillary.bounds
    check(box.min.x>=l&&box.min.z>=n&&box.max.x<=r&&box.max.z<=s,'site extent '+name+' '+JSON.stringify(box))
    if(name==='loreto'){
      check(ancillary.height(-28.05,31.75)>35,'missing Column')
      check(ancillary.height(-75.128,61.146)>17,'upper shaft lost')
    }
    if(name==='fiore'){
      check(ancillary.height(-27.341,1.25)>3,'east gate bars')
      check(ancillary.height(-44.65,18.571)>2.95,'south gate bars')
      check(ancillary.height(-44.65,-16.051)>2.95,'north gate bars')
      check(ancillary.height(-22,1.23)<.85,'east gate visitor')
    }
    if(name==='agnese'){
      const h=(x,z)=>ancillary.height(x,z)
      check(h(-73.8,-73.61)>19.1&&h(-73.8,-56.04)>19.1,'Sacro Cuore eaves')
      check(h(-73.8,-64.71)<17.85,'lost roof recess between the slopes')
      check(h(-75.21,-89.16)<.85,'new roof spans the courtyard south of Sacro Cuore')
      check(h(-66.46,-20.11)>20&&h(-58.91,-23.12)>20,'no. 93 terrace or roof lost')
      check(h(2,-73)>30&&h(1,-99)<27,'Palazzo Pamphilj wing profile')
      check(h(16.45,120.32)>12.02&&h(16.45,117.25)<11.67,'San Nicola roof profile')
      check(h(23,120.21)>11.49&&h(35,120.21)<.87,'San Nicola nave roof or blocked street')
      for(const [u,v] of [[45.16,115.47],[39.48,116.17],[32.4,115.23],[28,115.1],[23,114.73],[15,114.55]])
        check(h(u,v)<.87,'Largo Febo or side lane blocked at '+u+','+v)
      check(h(-1,-144)<.84&&h(14,-120)>33,'Palazzo Braschi court or ridge')
    }
    let tri=0,calls=0
    ancillary.group.traverse(o=>{
      if(!o.isMesh)return
      calls++;tri+=o.geometry.index.count/3
      for(const attr of Object.values(o.geometry.attributes))check(attr.array.every(Number.isFinite),'broken mesh '+o.name)
    })
    const ms=Math.round(performance.now()-start)
    current=[ancillary,await place.create()]
    if(name==='agnese')current.push(await fountains())
    if(name==='loreto'){
      const nome=await domes.find(o=>o.id==='nome').create()
      nome.group.position.set(-19.5,0,65.7)
      current.push(nome)
    }
    if(${!!paving}){
      const levels=${JSON.stringify(levels)},doors=${JSON.stringify(doors)}
      const markers=Object.entries(doors).map(([id,[x,z]])=>{
        const y=levels.find(([l,t,r,d])=>x>l&&x<r&&z>t&&z<d)[4]
        const output=id===name?current[1]:name==='loreto'&&id==='nome'&&current[2]?current[2]:{height:()=>0}
        return {id,name:id,x,y,z,output}
      })
      const rows=await squares(levels,markers)
      const {x,y,z}=markers.find(o=>o.id===name)
      if(name==='agnese')verifyCrossing(rows,{x,y,z},current,check,
        ${JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'crossing_ag.json'),'utf8')))})
      rows.group.position.set(-x,-y,-z)
      rows.dispose=()=>{
        rows.group.traverse(o=>{
          if(!o.isMesh)return
          o.geometry.dispose()
          o.material.map?.dispose()
          o.material.dispose()
        })
        rows.group.clear()
      }
      current.push(rows)
      if(${!!terrace}&&name==='fiore')current.push(await verifyVisitors(current[1],markers,light))
    }else{
    const path=new T.Shape([[-203,-194],[271,-194],[271,193],[-203,193]].map(([x,z])=>new T.Vector2(x,-z)))
    if(name==='loreto')path.holes.push(new T.Path(pit.map(([x,z])=>new T.Vector2(x,-z))))
    const floor=new T.Mesh(new T.ShapeGeometry(path),new T.MeshLambertMaterial({color:0x77716d,side:T.DoubleSide}))
    floor.rotation.x=-Math.PI/2;floor.position.y=-.016;floor.receiveShadow=true
    current.push({group:floor,dispose(){floor.geometry.dispose();floor.material.dispose()},update(){}})
    }
    for(const obj of current)outdoor.add(obj.group)
    return {ms,tri,calls,min:box.min.toArray(),max:box.max.toArray(),views:[]}
  }
  if(name==='pair'){
    const a=sites.loreto,b=sites.nome
    b.group.position.set(-19.5,0,65.7)
    outdoor.add(a.group,b.group)
    current=[a,b]
    return {views:[]}
  }
  const start=performance.now(),obj=await(inRoom?place.interior():place.create())
  const ms=Math.round(performance.now()-start)
  const bounds=new T.Box3().setFromObject(obj.group)
  const [l,n,r,s]=place.bounds
  let tri=0,bytes=0,calls=0
  obj.group.traverse(o=>{
    if(!o.isMesh)return
    const geom=o.geometry
    calls++;tri+=geom.index.count/3
    for(const attr of Object.values(geom.attributes)){
      check(attr.array.every(Number.isFinite),'nonfinite '+o.name)
      bytes+=attr.array.byteLength
    }
    bytes+=geom.index.array.byteLength
  })
  const [center,peak,stepX,stepH]=reference
  if(inRoom){
    check(obj.canWalk(...[obj.views[0].eye[0],obj.views[0].eye[2]]),name+' first view outside walking area')
    check(!obj.canWalk(-8,0)&&!obj.canWalk(250,0)&&!obj.canWalk(2,99),name+' unbounded floor')
    if(name==='fiore'){
      check(!obj.canWalk(31.599,0),'collection vessel collision')
      for(const z of [-.69,.69]){
        for(let x=30;x<33;x+=.01)check(obj.canWalk(x,z),'blocked route beside the vessel')
      }
      const floorShots=${JSON.stringify(['intarsia','quarto'].flatMap(name=>JSON.parse(fs.readFileSync(path.join(__dirname,name+'.json'),'utf8'))))}
      for(const [i,plate] of floorShots.entries()){
        const v=obj.views[i+12],q=[...v.eye,...v.target,v.fov,0,...v.up]
        check(plate.index==null||plate.index===i+12,'station order '+plate.key)
        check(q.every((w,j)=>w===plate.camera[j]),'floor shot '+plate.key+' has moved')
        check(obj.canWalk(v.eye[0],v.eye[2]),'inaccessible ground view '+plate.key)
      }
      // Both longitudinal visitor lanes, including their lateral drift,
      // must miss the timber casing, rope stanchions and the X barrier.
      for(const side of [-1,1]){
        for(let i=0;i<=680;i++){
          const x=9+i*.1
          for(const z of [12.88,13.19,13.5,15.14,15.45,15.76]){
            check(obj.canWalk(x,z*side),'side aisle blocked at '+x+', '+z*side)
          }
        }
        for(let i=0;i<=168;i++){
          const x=78+i*.1
          check(obj.canWalk(x,side*14.41),'diagonal passage blocked at '+x)
        }
        check(!obj.canWalk(74,8.874*side),'missing barrier collision')
      }
      check(!obj.canWalk(76.36,-16.45)&&!obj.canWalk(58.812,-16.57),'north wall collision')
      check(obj.canWalk(obj.views[5].eye[0],obj.views[5].eye[2]),'Dante view is blocked')
    }
    if(name==='loreto'){
      const targets=${JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'loreto_bays.json'),'utf8')))}
      for(const [j,r]of targets.entries()){
        const v=obj.views[r.index],q=[...v.eye,...v.target,v.fov,0,...v.up]
        check(r.index===7+j&&q.every((u,k)=>u===r.camera[k]),'changed side chapel camera '+r.key)
        check(obj.canWalk(v.eye[0],v.eye[2]),'blocked chapel camera '+r.key)
      }
      // The centre aisle continues on the flat inlaid floor. No camera
      // may pass through either balustrade or under the connecting cord.
      for(let i=130;i<=2030;i++){
        for(const z of [-.822,0,.822])check(obj.canWalk(i/100,z),'Loreto aisle blocked '+i+','+z)
      }
      for(let j=-171;j<=171;j++){
        const z=j/100
        for(const x of [16.81,17.992,19.161,20.209,20.30]){
          check(obj.canWalk(x,z)&&obj.ground(x,z)===0,'inaccessible inlay '+x+','+z)
        }
        for(const x of [20.316,20.724,20.789,21.64,22.32])check(!obj.canWalk(x,z),'rail or cord collision missed '+x+','+z)
      }
      for(const side of [-1,1])for(let i=1684;i<=2030;i++){
        check(!obj.canWalk(i/100,1.81*side),'Loreto wall clearance '+side+','+i)
      }
      // Probe the drawn meshes as well as the logical limits. In
      // particular the absence of a riser before the gate is observable.
      obj.group.updateMatrixWorld(true)
      const probe=(x,y,z,a,b,c,far)=>{
        const ray=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(a,b,c),0,far)
        return ray.intersectObject(obj.group,true)[0]?.distance
      }
      for(const x of [15.15,16.83,17.992,19.161,20.209,20.30])for(const z of [-1.69,-.408,0,.408,1.69]){
        const clearance=probe(x,1.63,z,0,-1,0,1.72)
        check(Math.abs(1.63-clearance-.0034)<.001,'missing floor or obstruction '+x+','+z)
      }
      for(const z of [-.692,-.408,0,.408,.692]){
        const distance=probe(20.30,z===0?.49:.42,z,1,0,0,.59)
        check(distance>.30&&distance<.55,'missing stone post or cord at '+z)
      }
      check(Math.abs(probe(21.84,1,0,0,-1,0,1)-.87)<.003,'first riser behind gate')
      // Trace each crossing from the outer aisle to the other side of
      // the rail. A second trace lies on the step, beyond the walking area.
      for(const i of [1,3,5,7]){
        const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a)
        for(let j=-180;j<=180;j++){
          const v=j/100
          const test=u=>obj.canWalk(10+(7.36+u)*c-v*s,(7.36+u)*s+v*c)
          check(test(-.676),'blocked aisle in Loreto bay '+i+' at '+v)
          check(!test(-.164),'rail collision missed in Loreto bay '+i+' at '+v)
        }
      }
    }
    if(name==='nome'){
      const targets=${JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'bernardo.json'),'utf8')))}
      for(const [j,r]of targets.entries()){
        const v=obj.views[r.index],q=[...v.eye,...v.target,v.fov,0,...v.up]
        check(r.index===7+j&&q.every((u,k)=>u===r.camera[k]),'changed photo station '+r.key)
        check(obj.canWalk(v.eye[0],v.eye[2]),'blocked photo station '+r.key)
      }
      // The free-standing prie-dieu occupies the centre of 011. Check the
      // two approaches around it, the outer aisles and the gap between the
      // oblique rows of loose chairs, including the turns between segments.
      const follow=(points)=>{
        for(let j=1;j<points.length;j++){
          const [x,z]=points[j-1],[a,b]=points[j]
          const n=Math.ceil(Math.hypot(a-x,b-z)*100)
          for(let i=0;i<=n;i++){
            const u=x+(a-x)*i/n,v=z+(b-z)*i/n
            check(obj.canWalk(12.41+u,-v),'blocked chapel passage '+u+','+v)
          }
        }
      }
      follow([[0,0],[0,4.19],[-.404,4.38],[-.404,4.59],[-.89,4.84],[-4.17,4.84]])
      follow([[0,4.19],[.728,4.42],[.728,4.84],[4.17,4.84]])
      for(const s of [-1,1])follow([[2.04*s,4.84],[2.04*s,7.24]])
      follow([[-1.01,4.84],[-.603,5.82],[.39,7.155]])
      for(const [u,v]of [[-2.095,-1.228],[-2.234,.398]]){
        for(let i=0;i<5;i++){
          check(!obj.canWalk(12.41+v+i*.204,-7.81-u-i*.332),'can walk through chair '+i)
        }
      }
      for(const [x,z]of [[0,-5.24],[-.294,-5.251],[.031,-7.254],[-3.026,-6.641],[3.147,-6.454]]){
        check(!obj.canWalk(12.41+x,z),'crosses knee rest, confessional or front chairs')
      }
    }
    if(name==='agnese'){
      const plate=${JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'agnese_stations.json'),'utf8'))[0])}
      const v=obj.views[11],q=[...v.eye,...v.target,v.fov,0,...v.up]
      check(q.every((w,j)=>w===plate.camera[j]),'vault shot '+plate.key+' has moved')
      check(obj.canWalk(v.eye[0],v.eye[2]),'inaccessible vault shot '+plate.key)
      const altar=${JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'agnese_altars.json'),'utf8'))[0])}
      const side=obj.views[altar.index],camera=[...side.eye,...side.target,side.fov,0,...side.up]
      check(camera.every((w,j)=>w===altar.camera[j]),'altar shot '+altar.key+' has moved')
      check(obj.canWalk(side.eye[0],side.eye[2]),'inaccessible altar shot '+altar.key)
      for(let x=3.35;x<=23.39;x+=.025){
        check(obj.canWalk(x,0),'stopped inside the central aisle at '+x)
      }
      for(const s of [-1,1]){
        check(obj.canWalk(23.227,s*2.816),'blocked sightline along the chancel rope')
        for(const [x,z] of [[23.683,1.122],[24.228,.744],[23.974,0],
                          [24.734,1.762],[25.26,2.014],[25.186,3.47]]){
          check(!obj.canWalk(x,z*s),'can pass through chancel furnishings at '+x+','+z*s)
        }
      }
    }
    for(const {eye,target,name}of obj.views){
      check([...eye,...target].every(Number.isFinite),'bad camera '+name)
      if(eye[1]===1.63)check(obj.canWalk(eye[0],eye[2]),'blocked view '+name)
    }
    indoor.add(obj.group)
  }else{
    const min=bounds.min,max=bounds.max
    check(min.x>=l&&min.z>=n&&max.x<=r&&max.z<=s,'out of bounds '+name+' '+JSON.stringify(bounds))
    check(Math.abs(max.y-peak)<.04&&Math.abs(obj.height(center,0)-peak)<.1,'peak '+name)
    check(obj.height(l-1,0)===0&&obj.height(r+1,0)===0,'unbounded map '+name)
    check(Math.abs(place.approach(stepX,0)-stepH)<.01&&place.approach(-14,0)==null&&place.approach(12,0)==null,'steps '+name)
    if(name==='agnese')verifyAgone(place,obj,check)
    check(Math.abs(obj.height(0,0))>=.6,'front '+name)
    if(name==='fiore'){
      for(const x of [-4.341,-3.905,-3.439,-3.011]){
        const n=1+Math.floor((x+4.41)/.444)
        check(Math.abs(place.approach(x,.1)-n*.451/4)<.003,'west rise '+x)
        check(Math.abs(place.approach(-2.713,22.9-x-4.41)-n*.451/4)<.003,'south return '+x)
      }
      for(const sign of [-1,1]){
        const d=sign>0?77.25:76.36
        check(place.approach(d,21.5*sign)>.44&&place.approach(d,23.65*sign)<.09,'east ramp')
        check(place.approach(26.69,21.31*sign)>.55,'west flank threshold')
        for(let j=37;j<72;j+=.108){
          check(obj.height(j,23.97*sign)>.91,'broken rail '+j)
          check(place.approach(j,23.97*sign)==null,'rail walk '+j)
        }
      }
      check(obj.height(24.49,31.16)<.85&&place.approach(15.711,31.16)>.38,'tower door')
      check(obj.height(8.83,18.61)<31.77,'terrace visitor')
      check(obj.height(-5,20.26)<.85&&obj.height(-4.6,21.53)<.85,'west visitor')
    }
    outdoor.add(obj.group);sites[name]=obj
  }
  current=[obj]
  return {ms,tri,bytes,calls,min:bounds.min.toArray(),max:bounds.max.toArray(),views:obj.views?.map(v=>[...v.eye,...v.target,v.fov||70,...(v.up?[0,...v.up]:[])])||[]}
}
window.inventory=()=>{
  const images={}
  current[0].group.traverse(o=>{
    if(!o.isMesh||!o.material.map)return
    const mat=o.material,name=mat.name.split(' · ').at(-1),t=mat.map
    const row=images[name] ||= {size:[t.image.width,t.image.height],wrap:t.wrapS!==T.ClampToEdgeWrapping,batches:[],material:mat.type}
    row.batches.push([o.userData.level,o.geometry.index.count/3])
    let over=0
    for(const uv of o.geometry.attributes.uv.array)over=Math.max(over,uv-1,-uv)
    row.over=Math.max(over,row.over||0)
  })
  return images
}
// Export actual triangle vertices in local metres with the corresponding
// normalized photo coordinates. Exclude other images sharing the atlas.
window.chart=(selected)=>{
  const name=selected||{fiore:'judgement',agnese:'glory',loreto:'mariani',nome:'stucco'}[key]
  const [page,l,t,w,h]=regions[name]||[name,0,0,1,1],rows=[]
  current[0].group.traverse(o=>{
    if(!o.isMesh||o.material.name.split(' · ').at(-1)!==page)return
    const {index,attributes:{position:p,uv}}=o.geometry
    for(let i=0;i<index.count;i+=3){
      const face=[]
      for(let j=i;j<i+3;j++){
        const k=index.array[j],u=(uv.getX(k)-l)/w,v=1-(uv.getY(k)-t)/h
        if(u<-.0001||u>1.0001||v<-.0001||v>1.0001)break
        face.push(u,v,p.getX(k),p.getY(k),p.getZ(k))
      }
      if(face.length===15)rows.push(...face)
    }
  })
  check(rows.length>0,'no projected ceiling '+key)
  return rows
}
window.paint=(row,capture,width=w,height=h,walk=false,nearClip=0,orthoWidth=0,hShift=0,shift=0)=>{
  if(walk)check(current[0].canWalk(row[0],row[2]),'blocked camera '+key+' '+row.slice(0,3))
  camera.clearViewOffset()
  camera.aspect=width/height
  position(row)
  if(hShift||shift)camera.setViewOffset(width,height,hShift*width*.5,shift*height*.5,width,height)
  if(nearClip>0){
    camera.near=nearClip
    camera.updateProjectionMatrix()
  }
  let observer=camera
  // Local roof surveys specify a world span rather than a pinhole lens.
  // Keep this opt-in on diagnostic plates, never on photo comparisons.
  if(orthoWidth>0){
    const r=orthoWidth*.5,t=r*height/width
    observer=new T.OrthographicCamera(-r,r,t,-t,camera.near,camera.far)
    observer.position.copy(camera.position)
    observer.quaternion.copy(camera.quaternion)
    observer.up.copy(camera.up)
    observer.layers.mask=camera.layers.mask
    observer.updateMatrixWorld()
  }
  renderer.setSize(width,height)
  const n=interior?(row[7]||0):light.update(0,0,observer,row[7]||0,true)
  if(interior)renderer.shadowMap.needsUpdate=false
  current.forEach(c=>c.update(0,n,observer))
  renderer.info.reset()
  pass.render(interior?indoor:outdoor,observer,n,interior)
  check(g.getError()===g.NO_ERROR,'WebGL error '+key)
  const {calls,triangles}=renderer.info.render
  return {calls,triangles,frame:capture?renderer.domElement.toDataURL('image/jpeg',.948):null}
}
// Render against pure magenta for a low-resolution leak scan. Printed values
// are counts of exposed background pixels, not an automated fidelity score.
window.scan=(survey)=>{
  let a=key==='fiore'?[4,12,13,37,67,85,91,94,108,122,141]:key==='agnese'?[4,13,16,22]:[3,7,10,13,16]
  let zz=[0,5.7,-6.25,11.73,-11.75,12.26,14.24,-14.41]
  if(survey){
    // Extra stations beneath the diagonal aisles and their return walls.
    // Include east and west transepts, the organ galleries and dome rims.
    a=key==='fiore'?
      [3,6,9,13,15,20,26,33,38,40,42,47,53,58,62,71,79,80,82.4,84,86,88,90,91,92,93,94,95,96,97,98,99,101,103,105,108,111,114,115,117,119,121,123,125,128,130,136,142]:
      Array.from({length:39},(_,i)=>i*.813+.4)
    zz=key==='fiore'?
      [0,2.56,-4.66,6.98,-7.08,9.038,-10.71,11.59,-11.87,12.26,-12.85,13.01,-13.49,14.89,-15.06,15.56,-15.67,16.73,-17.45,18.91,-19.37,20.45,-21.34,25,-26.76,31.22,-32.82,34.96]:
      Array.from({length:37},(_,i)=>(i-18)*.951)
  }
  const origin=indoor.background
  const defects=[],w=survey?186:174,h=survey?134:130
  let frames=0,maximum=0
  renderer.setSize(w,h)
  const data=new Uint8Array(w*h*4)
  indoor.background=new T.Color(0xff00ff)
  for(const x of a)for(const z of zz){
    if(!current[0].canWalk(x,z))continue
    for(const [u,v,t]of [[1,.38,0],[-1,.38,0],[0,.3,-1],[0,.3,1],[.09,1,0],[.09,-1,0]]){
      const eyeY=1.63+(current[0].ground?.(x,z)??0)
      position([x,eyeY,z,x+u,eyeY+v,z+t,98])
      renderer.clear()
      renderer.render(indoor,camera)
      g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,data)
      let count=0,pixel
      for(let i=0;i<w*h;i++)if(data[4*i]===255&&!data[4*i+1]&&data[4*i+2]===255){
        count++;pixel=[i%w,h-1-Math.floor(i/w)]
      }
      maximum=Math.max(maximum,count)
      frames++
      if(count>0)defects.push({count,pixel,eye:[x,eyeY,z],aim:[x+u,eyeY+v,z+t]})
    }
  }
  indoor.background=origin
  check(frames>0,'no valid test stations '+key)
  return {holes:defects.sort((a,b)=>b.count-a.count),frames,maximum}
}
window.closeModel=(hold)=>{
  for(const m of current){
    m.group.removeFromParent()
    if(hold)continue
    m.dispose()
    check(m.group.children.length===0,'dispose failed '+key)
  }
  return {...renderer.info.memory}
}
window.ready=true
`
async function run(){
  const output=buildSync({stdin:{contents:browserCode,resolveDir:root},loader:{'.webp':'dataurl','.gz':'binary','.bin':'binary'},
    format:'iife',bundle:true,write:false}).outputFiles[0].text
  fs.mkdirSync(out,{recursive:true})
  const file=path.join(out,'check-'+process.pid+'.html')
  const errors=[]
  fs.writeFileSync(file,'<!doctype html><meta charset="utf-8"><body style="margin:0"><script>'+output.replace(/<\/script/gi,'<\\/script')+'</script>')
  const report={}
  let browser
  try{
    browser=await chromium.launch({channel:'chrome',headless:true})
    const p=await browser.newPage({viewport:{width,height}})
    p.on('pageerror',e=>errors.push(e.stack))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await p.goto('file://'+file)
    await p.waitForFunction(()=>window.ready)
    for(const inside of [false,true]){
      if((!inside&&!sky)||(inside&&!rooms))continue
      const pair=!surroundings&&!inside&&models.includes('loreto')&&models.includes('nome')
      for(const id of pair?[...models,'pair']:models){
        const key=id+(inside?'-inside':surroundings?'-site':'')
        const rec=await p.evaluate(([name,room,ref])=>window.openModel(name,room,ref),[id,inside,approaches[id]])
        const rows=inside?rec.views:surroundings?plazas[id]:outside[id]
        report[key]=rec
        if(options.has('--inventory')&&id!=='pair')rec.images=await p.evaluate(()=>window.inventory())
        if(inside&&options.has('--charts')){
          const chart=await p.evaluate(()=>window.chart())
          fs.writeFileSync(path.join(out,'chart-'+id+'.f32'),Buffer.from(new Float32Array(chart).buffer))
          if(id==='agnese')for(const tile of ['gaSanctuary','gaOrgan','gaSAgnes','gaSebastian']){
            const patch=await p.evaluate(name=>window.chart(name),tile)
            fs.writeFileSync(path.join(out,'chart-'+tile+'.f32'),Buffer.from(new Float32Array(patch).buffer))
          }
        }
        rec.samples=[]
        const selected=plates?plates.filter(s=>s.id===id):[]
        const unique=plates?selected.map(v=>v.camera):process.env.CAM? [JSON.parse(process.env.CAM)] :rows
        for(const [i,row] of unique.entries()){
          if(!inspect&&i>0)continue
          const plate=selected[i]
          const [w,h]=plate?plate.size.map(v=>Math.round(v*(options.has('--small')?.5:1))):[width,height]
          const shot=inside&&options.has('--evening')?[...row.slice(0,7),1,...row.slice(8)]:row
          const {frame,...sample}=await p.evaluate(args=>window.paint(...args),[shot,inspect,w,h,stations&&inside&&plate.walkable!==false,plate?.nearClip,plate?.orthoWidth,plate?.hShift,plate?.shift])
          rec.samples.push(sample)
          const basename=plate?'view-'+plate.key:key+'-'+i
          if(frame)fs.writeFileSync(path.join(out,basename+'.jpg'),Buffer.from(frame.split(',')[1],'base64'))
        }
        if(probe&&inside)Object.assign(rec,await p.evaluate(dense=>window.scan(dense),survey))
        if(!inside&&!process.env.CAM){
          const far=await p.evaluate(()=>window.paint([-1121,124,92,23,18,0,42],false))
          rec.far=far.triangles
        }
        const hold=pair&&['loreto','nome'].includes(id)
        rec.after=await p.evaluate(hold=>window.closeModel(hold),hold)
        if(!hold)assert.ok(rec.after.geometries<6,'unreleased geometry '+key)
        console.log(key,...(rec.tri==null?['paired scene']:[rec.ms+'ms',rec.tri+' triangles']),rec.far?'far '+rec.far:'',
          rec.holes?'scanned '+rec.frames+' frames, max '+rec.maximum+' pixels, visible gaps '+rec.holes.length+' '+JSON.stringify(rec.holes.slice(0,2)):'')
      }
    }
    assert.deepEqual(errors,[])
    fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify(report,null,2)+'\n')
    for(const [key,model]of Object.entries(report)){
      if(model.holes)assert.equal(model.holes.length,0,'interior background exposed in '+key)
    }
  }finally{
    await browser?.close()
    fs.rmSync(file,{force:true})
  }
}
run().catch(err=>{console.error(err);process.exitCode=1})

/* Offline camera and collision regression. File output is always temporary. */
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright-core'),esbuild=require('esbuild')
const root=path.resolve(__dirname,'../../..')
const out='/tmp/ai-runs/home/europe/galleria/qa'
const views=[
  ['carminati',[-103,1.9,-2],[-173.23,12,-4],34],
  ['carminatiDoor',[-149.7,1.94,.7],[-174,6.65,.2],48],
  ['carminatiAerial',[-39,29,-3],[-177,14,22],41],
  ['corner',[-140,2.02,38],[-178,15.94,79],42],
  ['fabbrica',[127,2.1,.35],[176.29,11.93,.331],44],
  ['clock',[161,18.08,8.71],[176.19,24.2,.31],39],
  ['endEast',[147.3,2,35],[186,11.96,29],48],
  ['archbishop',[149,2,22],[152,6.94,59.81],41],
  ['rina',[94,2.14,-14],[93,12.16,-66],47],
  ['underEast',[74,1.85,-69.21],[113,2.85,-70.2],60],
  ['duomo31',[145,1.91,-23],[163,14,-66],53],
  ['apseSquare',[147,32.15,1.63],[177,9,6],77],
  ['aerialEast',[102,114,31],[128,9,-22],66],
  ['north',[-54,7,49],[-54,13,-66],47],
  ['door',[-51,1.8,-23],[-50,16.86,-66],51],
  ['exit',[-51.12,1.85,-217],[-51.3,9,-252],67],
  ['scala',[-24,2.36,-292],[-51,14,-260],63],
  ['interior',[-50.43,1.85,-87],[-50.66,11,-156],67],
  ['octagon',[-50.6,1.76,-135],[-50.69,22,-158],68],
  ['dome',[-50.69,1.76,-158.2],[-50.69,47,-158],65],
  ['south',[-108,2,1],[-109,14,62],43],
  ['under',[-107,1.84,65.97],[-140,3,65.98],75],
  ['twin',[-40,2.18,14],[-49,11.72,71],48],
  ['steps',[12,1.91,71],[-25,7.73,83],49],
  ['court',[10,1.84,69],[37,9.72,113],55],
  ['campanile',[155,23,203],[111,26,156],58],
  ['northaerial',[-132,63,50],[-39,6,-86],48],
  ['roof',[-206,104,16],[-53,16,-93],47],
  ['plaza',[-115,126,-89],[-43,12,48],59],
  ['palace',[25,113,17],[52,4,128],52],
  ['evening',[-109,49,51],[-56,10,-51],48,1],
  ['late',[-50.32,1.75,-115],[-50.55,9,-159],62,1],
  ['upper',[-42,65,-72],[-51,28,-154],52],
  ['vista',[-130,21,-8],[-2,26,-9],44],
  ['plan',[-23,281,19],[-23,0,18],73]
]
async function run(){
  fs.mkdirSync(out,{recursive:true})
  const src=esbuild.buildSync({
    stdin:{contents:`
import * as T from 'three'
import {createMilan} from './web/europe/milan/index.js'
import {surroundings} from './web/europe/galleria/index.js'
import {squares} from './web/europe/place/index.js'
import {monumentHeight} from './web/europe/place/equestrian.js'
import {atmosphere} from './web/europe/sky.js'
import {lens} from './web/europe/lens.js'
window.check=async options=>{
  const renderer=new T.WebGLRenderer({antialias:!options.composite,preserveDrawingBuffer:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,options.w/options.h,.08,1800)
  renderer.setSize(options.w,options.h)
  renderer.shadowMap.enabled=options.shadow
  renderer.shadowMap.type=T.PCFShadowMap
  document.body.appendChild(renderer.domElement)
  scene.background=new T.Color(0x9dc6ec)
  const hemi=new T.HemisphereLight(0xffffff,0xb1967e,1.7),sun=new T.DirectionalLight(0xffefda,2.5)
  sun.position.set(-55,145,86)
  sun.target.position.set(64,21,1)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-111,right:111,top:111,bottom:-111,near:5,far:440})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias=-.00022;sun.shadow.normalBias=.08
  let finish=null,light=null
  if(options.composite){
    renderer.autoClear=false
    renderer.info.autoReset=false
    light=await atmosphere(scene,renderer,false)
    finish=lens(renderer,false)
  }else scene.add(hemi,sun,sun.target)
  const plane=new T.Mesh(new T.PlaneGeometry(1300,1300),new T.MeshLambertMaterial({color:0xada69c}))
  plane.position.y=options.place?-2:-.031
  plane.rotation.x=-Math.PI/2
  plane.receiveShadow=true
  scene.add(plane)
  const t=performance.now()
  const duomo=await surroundings()
  const church=options.church?await createMilan():null
  if(church){
    church.group.position.y=1
    scene.add(church.group)
  }
  const plaza=options.place?await squares([[-207,-272,227,216,0]],[
    {id:'milan',x:0,y:0,z:0,output:church||duomo},{id:'galleria',x:0,y:0,z:0,output:duomo},
    ...[['fiore',81,-820],['agnese',336,-119],['loreto',516,-125],['nome',496.5,-59.3]]
      .map(([id,x,z])=>({id,x,y:0,z,output:{height:()=>null}}))
  ]):null
  if(plaza)scene.add(plaza.group)
  scene.add(duomo.group)
  let monumentProbes=0
  if(plaza&&options.monument){
    const work=[],ray=new T.Raycaster()
    plaza.group.updateMatrixWorld()
    plaza.group.traverse(mesh=>{
      if(!mesh.isMesh||!mesh.name.startsWith('维托里奥·埃马努埃莱二世纪念像'))return
      work.push(mesh)
      for(const a of Object.values(mesh.geometry.attributes)){
        if(!a.array.every(Number.isFinite))throw Error('Invalid monument geometry '+mesh.name)
      }
    })
    if(!work.length)throw Error('Missing monument')
    for(const s of [-1,1])for(const t of [-1,1]){
      // Surveyed horizontal levels. Use exposed treads and all four
      // re-entrant corners, away from the overhanging sculptural elements.
      for(const [u,v] of [[7.36,.07],[.063,7.73],[7.075,1.17],[.087,7.23],
        [5.11,.92],[4.32,.883],[3.94,.743],[3.47,.743],[5.17,4.9],
        [4.802,4.46],[3.877,3.26],[3.498,2.984],[3.352,2.303],
        [7.52,.061],[.061,7.91],[8.3,8.44]]){
        const x=-107.5+u*s,z=v*t
        ray.set(new T.Vector3(x,20,z),new T.Vector3(0,-1,0))
        const measured=ray.intersectObjects(work,false)[0]?.point.y
        const expected=monumentHeight(x,z)
        if(expected===null?measured!==undefined:
          !(Math.abs(measured-expected)<.006&&Math.abs(plaza.height(x,z)-expected)<.006))
          throw Error('Monument step '+[x,z,measured,expected])
        monumentProbes++
      }
    }
  }
  const elapsed=Math.round(performance.now()-t)
  function view([id,from,focus,fov,night=0,up=[0,1,0]]){
    const start=performance.now()
    camera.position.set(...from)
    camera.up.set(...up)
    camera.lookAt(...focus)
    camera.fov=fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    scene.background.setHex(night?0x223453:0x9dc6ec)
    sun.intensity=night?.06:2.5
    hemi.intensity=night?.38:1.7
    duomo.update(0,night,camera)
    church?.update(0,night,camera)
    plaza?.update(0,night)
    if(finish){
      renderer.info.reset()
      light.update(0,0,camera,night===1?2:night>0?1:0,true)
      finish.render(scene,camera,night,false)
    }else renderer.render(scene,camera)
    return {id,triangles:renderer.info.render.triangles,draws:renderer.info.render.calls,ms:Math.round(performance.now()-start)}
  }
  window.view=view
  window.end=()=>{church?.dispose();duomo.dispose();plane.material.dispose();plane.geometry.dispose();renderer.dispose()}
  const probes=[[0,0],[-50.22,-65],[-50.32,-115],[-50.67,-158],[-125,65.9],[-120,-69.3],[12,-70],[31,105],[111.87,156.6]]
  return {ms:elapsed,monumentProbes,heights:probes.map(([x,z])=>+duomo.height(x,z).toFixed(3)),paths:probes.map(([x,z])=>duomo.approach(x,z)?.toFixed(3))}
}`,resolveDir:root},
    loader:{'.webp':'dataurl','.jpg':'dataurl','.gz':'binary','.bin':'binary'},bundle:true,format:'iife',target:'es2022',minify:true,write:false
  }).outputFiles[0].text
  const browser=await chromium.launch({channel:'chrome',headless:true})
  const w=Number(process.env.WIDTH)||1280,h=Number(process.env.HEIGHT)||768
  const page=await browser.newPage({viewport:{width:w,height:h}})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  try{
    await page.setContent('<style>body{margin:0}canvas{display:block}</style>')
    await page.addScriptTag({content:src})
    const info=await page.evaluate(options=>check(options),{w,h,shadow:!process.env.NO_SHADOW,church:!!process.env.CHURCH,place:!!process.env.PLACE,monument:!!process.env.VIEWS?.endsWith('equestrian.json'),composite:!!process.env.COMPOSITE})
    console.log(info)
    assert.equal(info.heights[0],0)
    assert.ok(info.heights[1]>36)
    assert.ok(info.heights[3]>47)
    assert.ok(info.paths.slice(1,8).every(Boolean))
    const ids=process.argv.slice(2)
    const all=process.env.VIEWS?JSON.parse(fs.readFileSync(process.env.VIEWS,'utf8')):views
    for(const view of all){
      if(ids.length&&!ids.includes(view[0]))continue
      const stats=await page.evaluate(v=>window.view(v),view)
      console.log(stats)
      await page.screenshot({path:path.join(out,view[0]+'.jpg'),quality:94,type:'jpeg'})
      assert.ok(!errors.length)
    }
    await page.evaluate(()=>window.end())
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

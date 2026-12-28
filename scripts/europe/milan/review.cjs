/* Offline camera and collision regression. File output is always temporary. */
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright-core'),esbuild=require('esbuild')
const root=path.resolve(__dirname,'../../..')
const out=process.env.MILAN_OUTPUT||'/tmp/ai-runs/home/europe/milan/qa'
const views=[
  ['front127',[-132.372,20.041,-8.808],[-32.426,23.03,-10.135],39.583],
  ['square',[-88,1.69,0],[0,25.7,0],46],
  ['doors',[-23,5.7,6],[0,10.2,1],60],
  ['sw',[-48,71,130],[57,31,-5],48],
  ['flank',[-24,7,74],[26,28,6],51],
  ['east',[218,29,40],[131,30,0],49],
  ['sun',[171,17,1],[151,21.9,0],47],
  ['northeast',[149,71,-115],[103,32,-7],52],
  ['crossing',[165,102,93],[95,49,1],52],
  ['buttresses',[54,35.1,17.54],[19,35.93,17.1],58],
  ['lowerwalk',[56,27.6,28.49],[25,28.88,28.64],52],
  ['angle',[47,38.35,28.35],[36,38.1,16],47],
  ['ridge',[43,49.98,0],[0,51,0],48],
  ['mary',[85,106,5],[97.6,106.33,0],36],
  ['crown',[90.34,106.55,.06],[97.6,106.49,0],46],
  ['sunset',[-34,48,-113],[34,22,-5],52,.15],
  ['night',[-90,14,-20],[1,24,3],54,1],
  ['far',[-250,182,391],[73,35,0],34],
  ['plan',[75,185,.01],[75,0,0],31]
]
async function run(){
  fs.mkdirSync(out,{recursive:true})
  const src=esbuild.buildSync({
    stdin:{contents:`
import * as T from 'three'
import {createMilan} from './web/europe/milan/index.js'
import {sites} from './web/europe/milan/church.js'
import {atmosphere} from './web/europe/sky.js'
import {lens} from './web/europe/lens.js'
${process.env.PLAZA?"import {surroundings} from './web/europe/galleria/index.js'":"const surroundings=null"}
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
  plane.position.y=-1.012
  plane.rotation.x=-Math.PI/2
  plane.receiveShadow=true
  scene.add(plane)
  const t=performance.now()
  const duomo=await createMilan()
  scene.add(duomo.group)
  const elapsed=Math.round(performance.now()-t)
  const plaza=surroundings&&await surroundings()
  if(plaza){
    plaza.group.position.y=-1
    scene.add(plaza.group)
    plaza.group.updateMatrixWorld()
  }
  function view([id,from,focus,fov,night=0,up=[0,1,0],crop]){
    const start=performance.now()
    camera.position.set(...from)
    camera.up.set(...up)
    camera.lookAt(...focus)
    camera.userData.calendar=id.startsWith('FMc')?'FMc':null
    camera.fov=fov
    if(crop){
      camera.setViewOffset(options.w,options.h,options.w*crop[0],options.h*crop[1],options.w,options.h)
    }else camera.clearViewOffset()
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    scene.background.setHex(night?0x223453:0x9dc6ec)
    sun.intensity=night?.06:2.5
    hemi.intensity=night?.38:1.7
    duomo.update(0,night,camera)
    plaza?.update(0,night,camera)
    if(finish){
      renderer.info.reset()
      light.update(0,0,camera,night===1?2:night>0?1:0,true)
      // Atmosphere initialisation may have re-enabled the shadow map.
      if(!options.shadow)renderer.shadowMap.enabled=false
      finish.render(scene,camera,night,false)
    }else renderer.render(scene,camera)
    const stats={id,triangles:renderer.info.render.triangles,draws:renderer.info.render.calls,ms:Math.round(performance.now()-start)}
    if(options.probe){
      const lamps=[]
      scene.traverse(o=>{
        if(o.isHemisphereLight)lamps.push({type:o.type,intensity:o.intensity})
        if(!o.isDirectionalLight)return
        const direction=o.getWorldPosition(new T.Vector3()).sub(o.target.getWorldPosition(new T.Vector3())).normalize()
        const {camera:box,mapSize,normalBias}=o.shadow
        lamps.push({type:o.type,intensity:o.intensity,direction:direction.toArray(),
          span:box.right-box.left,mapSize:mapSize.x,normalBias})
      })
      stats.illumination=JSON.stringify({shadow:renderer.shadowMap.enabled,lamps})
    }
    return stats
  }
  // The city's chart and river have cameras of their own and may render
  // between two frames of a roof walk. They must see the entire monument.
  window.otherPasses=()=>{
    const map=new T.OrthographicCamera(-95,95,57,-57,3,500)
    map.position.set(75,206,0)
    map.up.set(0,0,-1)
    map.lookAt(75,0,0)
    map.updateMatrixWorld()
    const mirror=camera.clone()
    mirror.position.set(-82,-12,-14)
    mirror.lookAt(59,27,0)
    mirror.updateMatrixWorld()
    const layers=duomo.group.children.filter(o=>o.isInstancedMesh&&o.visible)
    const front=layers.map(o=>o.count)
    const counters=[]
    for(const eye of [mirror,map,camera]){
      renderer.info.reset()
      renderer.setRenderTarget(null)
      renderer.clear()
      renderer.render(scene,eye)
      if(!layers.every((o,i)=>o.count===front[i]))throw Error('Secondary camera leaked into the primary view')
      counters.push(renderer.info.render.triangles)
    }
    return counters
  }
  window.view=view
  window.end=()=>{duomo.dispose();plaza?.dispose();plane.material.dispose();plane.geometry.dispose();renderer.dispose()}
  const probes=[[-8,0],[-5.64,0],[3.5,0],[45,0],[97.6,0],[156,0],[97.6,45.15],[152,8.6],[-30.3,0],[-28.3,0]]
  return {ms:elapsed,sites:new Set(sites.map(p=>p.id)).size,heights:probes.map(([x,z])=>+duomo.height(x,z).toFixed(3))}
}`,resolveDir:root},
    loader:{'.webp':'dataurl','.jpg':'dataurl','.gz':'binary','.bin':'binary'},bundle:true,format:'iife',target:'es2022',minify:true,write:false
  }).outputFiles[0].text
  const browser=await chromium.launch({channel:'chrome',headless:true})
  const w=Number(process.env.WIDTH)||1280,h=Number(process.env.HEIGHT)||768
  const probe=!!process.env.MILAN_LIGHT
  const page=await browser.newPage({viewport:{width:w,height:h}})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  try{
    await page.setContent('<style>body{margin:0}canvas{display:block}</style>')
    await page.addScriptTag({content:src})
    const info=await page.evaluate(options=>check(options),{w,h,shadow:!process.env.NO_SHADOW,composite:!!process.env.COMPOSITE,probe})
    console.log(info)
    assert.equal(info.sites,118)
    assert.ok(Math.abs(info.heights[0])<.01&&Math.abs(info.heights[1])<.01)
    assert.equal(info.heights[8],-1)
    assert.ok(info.heights[9]>-.6&&info.heights[9]<-.1)
    assert.equal(info.heights[5],-1)
    const {ridgeWalk}=await import('../../../web/europe/milan/nave-frame.js')
    assert.ok(Math.abs(info.heights[3]-ridgeWalk)<.08)
    assert.ok(Math.abs(info.heights[4]-108.5)<1.1)
    const ids=process.argv.slice(2)
    const all=process.env.VIEWS?JSON.parse(fs.readFileSync(process.env.VIEWS,'utf8')):process.env.CLOSE?require('./close.json'):views
    for(const view of all){
      if(ids.length&&!ids.includes(view[0]))continue
      const stats=await page.evaluate(v=>window.view(v),view)
      console.log(stats)
      const file=path.join(out,view[0]+'.jpg')
      if(probe){
        // Capture the native framebuffer for dark and narrow stone bands.
        const data=await page.evaluate(()=>document.querySelector('canvas').toDataURL('image/jpeg',.991).split(',')[1])
        fs.writeFileSync(file,Buffer.from(data,'base64'))
      }else await page.screenshot({path:file,quality:94,type:'jpeg'})
      assert.ok(!errors.length)
    }
    if(process.env.CHECK_CULL){
      const counts=await page.evaluate(()=>window.otherPasses())
      console.log('Auxiliary passes',counts)
      assert.ok(counts.every(n=>n>20000))
      assert.ok(!errors.length)
    }
    await page.evaluate(()=>window.end())
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

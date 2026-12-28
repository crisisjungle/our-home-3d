// Isolated, one-shot Playwright check. No web server or persistent profile.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const { chromium } = require('playwright-core')

const root = path.resolve(__dirname, '../../..')
const out = '/tmp/ai-runs/home/europe/domes/salvator'
const args = new Set(process.argv.slice(2))
const city = args.has('--city')
const plates = JSON.parse(fs.readFileSync(process.env.PLATES || path.join(__dirname,'views.json'),'utf8'))
const views = [
  ...plates,

  {key:'full',pos:[0,9.46,43.15,0,18.77,0,44],size:[920,1112]},
  {key:'day',pos:[-5.51,9.441,24.156,.03,14.691,.4,53],size:[1230,942]},
  {key:'night',pos:[-5.51,9.441,24.156,.03,17.771,.4,59],phase:2,size:[1007,1128]},
  {key:'dusk',pos:[12.55,8.751,24.531,0,16.175,.187,53],phase:1,size:[960,1024]},
  {key:'door',pos:[-.46,8.77,6.26,0,10.126,.624,66],size:[1010,1049]},
  {key:'walk',pos:[-7.74,8.735,1.71,2.72,8.83,2.334,61]},
  {key:'walkL',pos:[9.143,8.76,2.219,2.77,11.856,2.016,75]},
  {key:'central',pos:[.112,8.754,3.481,.104,12.67,.68,86]},
  {key:'college',pos:[-11.879,9.321,17.486,-14.703,15.914,-.143,68],size:[841,1112]},
  {key:'collegeNight',pos:[-8.488,8.579,15.316,-12.116,11.992,-.481,51],phase:2},
  {key:'collegeDoor',pos:[-13.112,8.461,7.067,-14.811,10.267,-.481,53]},
  {key:'left',pos:[-11.348,8.523,8.61,-6.745,12.202,.79,67]},
  {key:'right',pos:[11.678,8.561,13.345,6.635,12.764,1.109,62]},
  {key:'floor',pos:[.32,9.144,5.606,-.114,7.718,.47,38]},
  {key:'plinth',pos:[3.971,8.883,7.034,4.275,8.181,3.927,43]},
  {key:'arch',pos:[3.323,12.851,11.927,3.145,15.271,3.04,42]},
  {key:'frieze',pos:[4.19,17.168,7.615,4.372,16.974,3.876,29]},
  {key:'sky',pos:[0,8.869,2.063,0,15.28,1.81,81]},
  {key:'figures',pos:[-5.332,20.67,8.413,-4.116,21.318,3.763,43]},
  {key:'crown',pos:[.53,32.49,5.996,0,33.681,.524,43]},
  {key:'mary',pos:[1.061,23.765,6.875,0,24.761,.688,47]},
  {key:'wing',pos:[6.51,20.881,10.649,7.984,22.841,.561,46]},
  {key:'pediment',pos:[-1.37,27.211,11.819,0,29.152,.748,32]},
  {key:'balusters',pos:[9.818,19.995,7.462,6.214,19.864,3.867,34]},
  {key:'side',pos:[14.711,15.934,1.78,9.496,17.033,.926,72]},
  {key:'spire',pos:[0,35.3,-7.53,.79,36.212,-47.84,49]},
  {key:'east',pos:[35.341,38.18,-76.813,1.645,29.541,-39.43,53]},
  {key:'vista',pos:[31.641,47.563,39.183,.692,26.932,-23.922,46]},
  {key:'aerial',pos:[9,76,-30,0,20,-30,55],size:[1259,937]},
]
const only=[...args].filter(o=>!o.startsWith('--'))
const file=path.join(out,'salvator-'+process.pid+'.html')
const stem=city?'city-':'isolated-'
const browserCode=`
import * as T from 'three'
import {salvator,maskSalvator} from './web/europe/salvator/index.js'
import {world,local,G} from './web/europe/salvator/frame.js'
import {atmosphere} from './web/europe/sky.js'
import {lens} from './web/europe/lens.js'
${city?"import {createPrague} from './web/europe/prague/index.js'; import {prepareSlopes,roofing} from './web/europe/fabric/index.js'":""}
const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
renderer.info.autoReset=false
renderer.autoClear=false
document.body.appendChild(renderer.domElement)
const camera=new T.PerspectiveCamera(58,1,.08,9000)
const scene=new T.Scene()
const pass=lens(renderer,false)
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
let light,prague,mark,roof
window.launch=async()=>{
  light=await atmosphere(scene,renderer,false)
  prague=${city?"await createPrague({prepare:prepareSlopes,maskFacades:maskSalvator})":"{walk:(x,z)=>6.941,group:new T.Group()}"} 
  ${city?"roof=await roofing(prague)":""}
  mark=await salvator(prague)
  scene.add(prague.group,mark.group)
  mark.group.updateMatrixWorld(true)
  let report={meshes:0,triangles:0,instances:0,faces:{},surface:[],rim:[],rays:{}}
  mark.group.traverse(m=>{
    if(!m.isMesh)return
    report.meshes++
    const count=m.count||1
    const g=m.geometry
    for(const attr of Object.values(g.attributes))check(attr.array.every(Number.isFinite),m.name+' invalid entries')
    check(g.index.array.every(v=>v<g.attributes.position.count),m.name+' invalid indices')
    if(m.material.map?.wrapS===T.ClampToEdgeWrapping)for(let i=0;i<g.attributes.uv.count;i++){const uv=g.attributes.uv;check(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1,'uv '+m.name)}
    report.instances+=count
    report.triangles+=g.index.count/3*count
    report.faces[m.name]=(report.faces[m.name]||0)+g.index.count/3*count
  })
  const bounds=new T.Box3().setFromObject(mark.group)
  report.box=[...bounds.min.toArray(),...bounds.max.toArray()]

  check(mark.ground(...world(-4.68,6.26))===null,'street excluded')
  check(mark.height(...world(0,8))===-Infinity,'overhead')
  check(mark.blocks(221.041,23.67)&&!mark.blocks(219.848,23.67),'college entrance')
  check(mark.height(221.53,23.74)>28,'college ridge')
  check(Math.abs(mark.height(280.82,32.411)-50.092)<.01,'north tip')
  check(Math.abs(mark.height(280.288,48.673)-50.103)<.01,'south tip')
  check(Math.abs(mark.height(259.336,40.112)-43.075)<.01,'drum tip')
  check(mark.blocks(...world(0,.76)),'closed screen')
  for (const u of [-9.65,-4.12,4.16,9.64])check(mark.blocks(...world(u,3.26)),'solid pier')
  for(const u of [-7.48,0,7.48]){
    for(let d=1.1;d<=4.65;d+=.07){
      const pt=world(u,d)
      const y=mark.ground(...pt)
      check(y>7&&y<7.26&&y>prague.walk(...pt),'tread elevation')
      check(!mark.blocks(...pt),'clear passage')
      report.surface.push([u,d,y,prague.walk(...pt)])
    }
  }
  for(let u=-10.36;u<10.37;u+=.041)check(!mark.blocks(...world(u,1.724)),'cross route')
  if(prague.setOriginal){
    prague.setOriginal(true)
    for(const [x,z,y,walk] of report.surface){
      check(Math.abs(walk-prague.walk(...world(x,z)))<.0001&&mark.ground(...world(x,z))===y,'street moved')
    }
    prague.setOriginal(false)
    report.old=prague.group.getObjectByName('Praha · frontage0').geometry.index.count/3
    check(report.old===3843,'retained café triangles')
  }
  report.walkCount=report.surface.length
  report.surface=[report.surface[0],report.surface.at(-1)]
  const porch=mark.group.children.flatMap(g=>g.children).filter(c=>/podloubí/.test(c.name))
  function ray(key,x,y,z,range,blocked){
    const eye=new T.Vector3(x,y,z).applyMatrix4(mark.group.matrixWorld)
    const dir=new T.Vector3(0,0,-1).applyQuaternion(mark.group.quaternion)
    const hits=new T.Raycaster(eye,dir,0,range).intersectObjects(porch,false)
    report.rays[key]=hits.length
    check(!!hits.length===blocked,key+' obstruction '+hits.length)
  }
  for(const x of [-7.511,0,7.511]){
    ray('clear'+x,x,8.79,5.677,4.6,false)
    ray('crown'+x,x,x?14.923:16.221,5.677,2.49,false)
    ray('key'+x,x,x?15.314:16.72,5.677,2.49,true)
  }
  ray('pier',4.574,8.74,5.677,3.8,true)
  return report
}
window.render=view=>{
  const [w,h]=view.size||[987,718]
  camera.aspect=w/h
  if(view.pos){
    const [x,y,z,u,v,b,angle]=view.pos
    camera.fov=angle
    camera.up.set(0,1,0)
    camera.position.set(x,y,z).applyMatrix4(mark.group.matrixWorld)
    camera.lookAt(new T.Vector3(u,v,b).applyMatrix4(mark.group.matrixWorld))
  }else{
    camera.fov=view.fov
    camera.up.fromArray(view.up)
    camera.position.fromArray(view.eye)
    camera.lookAt(...view.target)
  }
  camera.updateProjectionMatrix()
  renderer.setSize(w,h)
  const n=light.update(0,0,camera,view.phase||0,true)
  prague.update?.(0,n,camera)
  mark.update(n,camera)
  roof?.(camera)
  renderer.info.reset()
  pass.render(scene,camera,n,false)
  const gl=renderer.getContext()
  check(gl.getError()===gl.NO_ERROR,'webgl '+view.key)
  const {calls,triangles}=renderer.info.render
  return {calls,triangles,frame:renderer.domElement.toDataURL('image/jpeg',.953)}
}
window.cleanup=()=>{mark.dispose();prague.dispose?.();renderer.dispose()}
`
async function run(){
  const output=buildSync({stdin:{contents:browserCode,resolveDir:root},loader:{'.webp':'dataurl','.gz':'binary','.bin':'binary','.jpg':'dataurl','.png':'dataurl'},
    format:'iife',bundle:true,write:false}).outputFiles[0].text
  fs.mkdirSync(out,{recursive:true})
  fs.writeFileSync(file,'<!doctype html><meta charset="utf-8"><body style="margin:0"><script>'+output.replace(/<\/script/gi,'<\\/script')+'</script>')
  const errors=[]
  let browser
  try{
    browser=await chromium.launch({channel:'chrome',headless:true})
    const p=await browser.newPage({viewport:{width:1280,height:1060}})
    p.on('pageerror',e=>errors.push(e.stack))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await p.goto('file://'+file)
    const report=await p.evaluate(()=>window.launch())
    console.log(JSON.stringify(report))
    report.frames=[]
    if(!args.has('--test-only'))for(const view of views){
      if(only.length&&!only.includes(view.key))continue
      const {calls,triangles,frame}=await p.evaluate(v=>window.render(v),view)
      fs.writeFileSync(path.join(out,stem+view.key+'.jpg'),Buffer.from(frame.split(',')[1],'base64'))
      report.frames.push({key:view.key,calls,triangles})
    }
    assert.equal(errors.length,0,errors.join('\n'))
    await p.evaluate(()=>window.cleanup())
    fs.writeFileSync(path.join(out,stem+'check.json'),JSON.stringify(report,null,2)+'\n')
    console.log('WebGL OK',report.frames.length,'frames')
  }finally{
    await browser?.close()
    fs.unlinkSync(file)
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})

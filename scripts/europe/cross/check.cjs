// Isolated, one-shot Playwright check. No web server or persistent profile.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const { chromium } = require('playwright-core')

const root = path.resolve(__dirname, '../../..')
const out = '/tmp/ai-runs/home/europe/domes/cross'
const args = new Set(process.argv.slice(2))
const city = args.has('--city')
const plates = JSON.parse(fs.readFileSync(process.env.PLATES || path.join(__dirname,'views.json'),'utf8'))
const views = [
  ...plates,
  ...Array.from({length:8},(_,i)=>({
    key:'az'+i,pos:[6.2*Math.sin(i*Math.PI/4),2.42,6.2*Math.cos(i*Math.PI/4),0,2.97,0,38],
  })),
  ...Array.from({length:8},(_,i)=>({
    key:'king'+i,pos:[4.18*Math.sin(i*Math.PI/4),6.925,4.18*Math.cos(i*Math.PI/4),0,7.39,0,57],size:[645,846],
  })),
  {key:'letter',pos:[-.614,4.19,3.289,0,4.944,.74,27]},
  {key:'rails',pos:[1.83,1.41,5.511,.82,1.18,3.15,39]},
  {key:'treads',pos:[4.33,3.99,5.98,.51,.198,2,31]},
  {key:'plaza',pos:[0,13.48,6.435,0,.098,.377,42]},
  {key:'steps',pos:[-3.82,.56,-2.564,-3.666,.163,.334,45]},
  {key:'near',pos:[1.44,1.686,4.128,0,2.911,.671,45]},
  {key:'night',pos:[-5.4,1.852,10.75,0,4.176,0,51],phase:2,size:[649,862]},
  {key:'west',pos:[-9.505,1.817,-4.885,0,4.03,0,57],phase:1,size:[649,862]},
]
const only=[...args].filter(o=>!o.startsWith('--'))
const file=path.join(out,'cross-'+process.pid+'.html')
const stem=city?'city-':'isolated-'
const browserCode=`
import * as T from 'three'
import {charles} from './web/europe/cross/index.js'
import {world,origin,oct,local,d,mix} from './web/europe/cross/shape.js'
import {atmosphere} from './web/europe/sky.js'
import {lens} from './web/europe/lens.js'
${city?"import {createPrague} from './web/europe/prague/index.js'":""}
const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
renderer.info.autoReset=false
renderer.autoClear=false
document.body.appendChild(renderer.domElement)
const camera=new T.PerspectiveCamera(58,1,.08,9000)
const scene=new T.Scene()
const pass=lens(renderer,false)
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
let light,prague,mark
window.launch=async()=>{
  light=await atmosphere(scene,renderer,false)
  prague=${city?"await createPrague()":"{walk:(x,z)=>8.684-.023*(x-origin[0]),group:new T.Group()}"} 
  mark=await charles(prague)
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
    if(m.material.map)for(let i=0;i<g.attributes.uv.count;i++){const uv=g.attributes.uv;check(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1,'uv '+m.name)}
    report.instances+=count
    report.triangles+=g.index.count/3*count
    report.faces[m.name]=(report.faces[m.name]||0)+g.index.count/3*count
  })
  const bounds=new T.Box3().setFromObject(mark.group)
  report.box=[...bounds.min.toArray(),...bounds.max.toArray()]
  check(Math.abs(bounds.max.y-origin[1]-9.48)<.001,'crown height')
  check(mark.blocks(...world(0,0)),'centre should block')
  check(mark.ground(...world(10,0))===null,'outer ground')
  check(mark.height(...world(8,1))===-Infinity,'outer height')
  check(!mark.blocks(...world(4,1)),'street blocked')
  const outer=oct(d.curb,d.straight),inner=oct(d.iron,d.half)
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    for(let t=0;t<20;t++){
      const [x,_,z]=mix(outer[i],outer[j],t/20)
      const [u,y,v]=mix(inner[i],inner[j],t/20)
      const inside=world(u*.6+x*.4,v*.6+z*.4)
      const street=world(x*1.082,z*1.082)
      const above=prague.walk(...street)
      const foot=mark.ground(...street)
      check(Math.abs(foot-above-.021)<1e-6,'street gap')
      check(mark.blocks(...world(u,v)),'iron gap')
      check(!mark.blocks(...inside),'curb blocked')
      report.rim.push(mark.ground(...inside)-foot)
      if(t===0)report.surface.push([x,z,prague.walk(...world(x,z)),above,foot])
    }
  }
  if(prague.setOriginal){
    prague.setOriginal(true)
    for(const [x,z,walk] of report.surface){
      check(Math.abs(walk-prague.walk(...world(x,z)))<1e-6,'original shifted')
    }
    prague.setOriginal(false)
  }
  report.rim=[Math.min(...report.rim),Math.max(...report.rim)]
  // Check piercings at human scale. Only test the enclosure; behind it
  // the monument is expected to occlude some of these rays.
  const rail=mark.group.children.flatMap(c=>c.children).filter(m=>/zábradlí|čtyřlist|pruty/.test(m.name))
  const eye=new T.Vector3()
  const direction=new T.Vector3(0,0,-1).applyQuaternion(mark.group.quaternion)
  for(const [tag,x,y,blocked] of [['rod',0,.6,true],['open',.071,.6,false],['foil',.071,.153,false],['joint',.071,.224,true],['upper',.071,1.08,true]]){
    eye.set(x,d.lip+y,d.iron+.3).applyMatrix4(mark.group.matrixWorld)
    const hits=new T.Raycaster(eye,direction,0,.55).intersectObjects(rail,false)
    report.rays[tag]=hits.length
    check(Boolean(hits.length)===blocked,tag+' ray')
  }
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

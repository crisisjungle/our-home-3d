// Isolated, one-shot Playwright check. No web server or persistent profile.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const { chromium } = require('playwright-core')

const root = path.resolve(__dirname, '../../../..')
const out = process.env.SALVATOR_OUT||'/tmp/ai-runs/home/europe/domes/salvator/nave'
const args = new Set(process.argv.slice(2))
const plates = JSON.parse(fs.readFileSync(process.env.PLATES || path.join(__dirname,'views.json'),'utf8'))
const names=['nave','high','dome','cross','pulpit','ignatius','francis','organ','gate','reverse']
const views=[
  ...plates,
  ...names.map((key,view)=>({key,view})),
  {key:'night',view:0,phase:1},
  {key:'aisle',eye:[13.12,1.63,-7.986],target:[55.34,4.41,-8.289],fov:49},
  {key:'aisleS',eye:[18.23,1.63,7.896],target:[50.305,3.288,8.044],fov:52},
  {key:'ceiling',eye:[19.699,1.63,.112],target:[19.718,17.94,.112],up:[0,0,-1],fov:47},
  {key:'octagon',eye:[38.52,1.63,5.026],target:[38.52,25.148,0],fov:46},
  {key:'gospel',eye:[40.215,1.63,-6.732],target:[38.21,3.39,-10.55],fov:69},
  {key:'return',eye:[38.623,1.63,7.127],target:[9.953,5.181,-3.913],fov:65},
  {key:'stage',eye:[31.888,1.63,-.028],target:[44.225,3.324,0],fov:62},
  {key:'threshold',eye:[2.531,1.63,-.191],target:[34.943,7.166,-.04],fov:59},
  {key:'vestibule',eye:[9.186,1.63,.078],target:[.194,4.629,0],fov:67},
  {key:'pew',eye:[31.568,1.63,.872],target:[28.134,.778,2.866],fov:37},
  {key:'step',eye:[45.057,1.63,-8.198],target:[49.132,.266,-8.417],fov:57},
]
if(args.has('--drum'))views.push(
  {key:'centreUp',eye:[38.524,2.041,.033],target:[38.524,25.96,0],up:[1,0,0],size:[940,940],fov:40},
  {key:'upper',eye:[37.56,10.91,-.203],target:[43.66,22.489,.055],fov:28},
  {key:'balconyCross',eye:[27.68,9.41,2.025],target:[42.04,15.34,.08],fov:41},
  {key:'chair',eye:[31.412,1.63,-.428],target:[45.313,15.78,1.081],fov:66},
  {key:'nor',eye:[40.23,1.63,-6.87],target:[37.32,15.47,1.025],fov:71},
  {key:'galleryLeft',eye:[22.962,1.63,-.117],target:[25.84,10.351,-5.897],fov:58},
  {key:'crossNight',view:3,phase:1},{key:'domeNight',view:2,phase:1},{key:'returnNight',view:7,phase:1},
  ...plates.filter(q=>['in27L','in34L'].includes(q.key)).map(q=>({...q,key:q.key+'Night',phase:1})))
const only=[...args].filter(o=>!o.startsWith('--'))
const file=path.join(out,'salvator-'+process.pid+'.html')
const stem='room-'
const browserCode=`
import * as T from 'three'
import {interior} from './web/europe/salvator/interior/index.js'
import {lens} from './web/europe/lens.js'
const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
renderer.info.autoReset=false
renderer.autoClear=false
document.body.appendChild(renderer.domElement)
const camera=new T.PerspectiveCamera(58,1,.08,9000)
const scene=new T.Scene()
const pass=lens(renderer,false)
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
let mark
// Sample the real mesh, including both faces of the crossing arches.
// First sight of the drum is the back edge of the entrance soffit.
function study(mark,stations){
  const ray=new T.Raycaster(),objects=mark.group.children.filter(q=>q.isMesh)
  for(const object of objects)object.geometry.computeBoundingBox()
  const first=()=>ray.intersectObjects(objects,false)[0]
  const levels=[]
  for(const view of stations){
    const markXY={in6L:[558,61],in27L:[569,258],in34L:[307,421]}[view.key]
    if(!markXY)continue
    const [w,h]=view.size,[x,y]=markXY
    const cam=new T.PerspectiveCamera(view.fov,w/h,.043,440)
    cam.position.fromArray(view.eye)
    cam.up.fromArray(view.up)
    cam.lookAt(...view.target)
    cam.updateMatrixWorld()
    const pick=v=>{
      ray.setFromCamera({x:2*x/w-1,y:1-2*v/h},cam)
      return first()
    }
    let a=y-12,b=y+58
    for(let i=0;i<12;i++){
      const v=(a+b)*.5
      if(pick(v).point.x>34.1)b=v
      else a=v
    }
    const crown=pick(a),behind=pick(b)
    check(Math.abs(b-y)<2.5&&behind.object.material.name==='glass',view.key+' blocked lantern')
    levels.push({key:view.key,x,y,model:+b.toFixed(3),height:+crown.point.y.toFixed(4)})
  }
  let lights=0,bars=0
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4,c=Math.cos(angle),s=Math.sin(angle)
    const across=(x,y)=>{
      ray.set(new T.Vector3(38.52422-x*s,y,x*c),new T.Vector3(c,0,s))
      return first()
    }
    for(const x of [-.824,0,.824]){
      for(const y of [21.813,22.663,23.563,24.58]){
        const hit=across(x,y)
        check(hit.object.material.name==='glass'&&Math.abs(hit.distance-5.35)<.002,'pane '+i)
        lights++
      }
      for(const y of [22.227,23.16,24.097]){
        const hit=across(x,y)
        check(hit.distance<5.316&&hit.distance>5.21&&hit.object.material.name==='plaster','rail '+i)
        bars++
      }
    }
    for(const x of [-.412,.412]){
      const hit=across(x,22.47)
      check(hit.distance<5.316&&hit.distance>5.21&&hit.object.material.name==='plaster','bar '+i)
      bars++
    }
    check(across(0,21.251).distance<4.89,'sill '+i)
  }
  return {levels,lights,bars}
}
window.launch=async stations=>{
  mark=await interior()
  scene.background=new T.Color(0x171219)
  scene.add(mark.group)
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

  report.walkCount=0
  for(let j=0;j<mark.views.length;j++){
    const [x,y,z]=mark.views[j].eye
    check(mark.canWalk(x,z),'view '+j+' outside public area')
    check(Math.abs(y-mark.ground(x,z)-1.63)<.01,'view '+j+' eye height')
  }
  let steps=0,prev=0
  for(let x=1.511;x<35.712;x+=.084){
    check(mark.canWalk(x,0),'blocked centre aisle')
    const level=mark.ground(x,0)
    if(level!==prev){
      check(Math.abs(level-prev-.137)<.001,'central stair height')
      steps++
    }
    prev=level
    report.walkCount++
  }
  check(steps===3&&!mark.canWalk(36.5,0),'altar boundary')
  for(const s of [-1,1]){
    check(!mark.canWalk(6.849,3.161*s)&&!mark.canWalk(5.783,1.469*s),'screen collision')
    for(let x=5.011;x<7.502;x+=.047)check(mark.canWalk(x,1.117*s),'screen clearance')
  }
  for(const s of [-1,1]){
    for(let x=7.261;x<54.031;x+=.079){
      const z=s*(7.662+.631*Math.min(1,Math.max(0,x-41.236)))
      check(mark.canWalk(x,z),'blocked side aisle '+x+' '+z)
      report.walkCount++
    }
  }
  for(const [x,z] of mark.piers)check(!mark.canWalk(x,z),'pier collision')
  report.publicViews=mark.views.length
  report.indirect=mark.group.userData.indirect
  report.windows=mark.group.userData.windows
  check(report.indirect,'stale room occlusion')
  check(report.windows===59,'unexpected number of clerestory and aisle panes')
  if(stations)report.drum=study(mark,stations)
  return report
}
window.render=view=>{
  const [w,h]=view.size||[987,718]
  camera.aspect=w/h
  if(Number.isInteger(view.view))view={...mark.views[view.view],...view}
  camera.fov=view.fov
  camera.up.fromArray(view.up||[0,1,0])
  camera.position.fromArray(view.eye)
  camera.lookAt(...view.target)
  camera.near=.043
  camera.far=440
  camera.updateProjectionMatrix()
  renderer.setSize(w,h)
  const n=view.phase||0
  mark.update(0,n,camera)
  renderer.info.reset()
  pass.render(scene,camera,n,true)
  const gl=renderer.getContext()
  check(gl.getError()===gl.NO_ERROR,'webgl '+view.key)
  const {calls,triangles}=renderer.info.render
  return {calls,triangles,frame:renderer.domElement.toDataURL('image/jpeg',.953)}
}
const probe=new T.MeshBasicMaterial({color:0x000000,side:T.DoubleSide})
// Draw every actual triangle with the same opaque diagnostic material.
// Any white pixel is a sight line that misses all the room geometry.
window.coverage=()=>{
  const restore=scene.background
  scene.background=new T.Color(0xffffff)
  scene.overrideMaterial=probe
  renderer.clear()
  renderer.render(scene,camera)
  scene.overrideMaterial=null
  scene.background=restore
  const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
  const bytes=new Uint8Array(w*h*4)
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
  let count=0,l=w,r=0,t=h,b=0
  const bins={}
  for(let p=0;p<w*h;p++){
    if(bytes[p*4]<128)continue
    const x=p%w,y=h-1-Math.floor(p/w)
    count++;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
    const code=(x>>5)+','+(y>>5);bins[code]=(bins[code]||0)+1
  }
  return count?{count,bounds:[l,t,r,b],bins}:null
}
window.cleanup=()=>{probe.dispose();mark.dispose();renderer.dispose()}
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
    const report=await p.evaluate(stations=>window.launch(stations),args.has('--drum')?plates:null)
    console.log(JSON.stringify(report))
    report.frames=[]
    if(!args.has('--test-only'))for(const view of views){
      if(only.length&&!only.includes(view.key))continue
      const {calls,triangles,frame}=await p.evaluate(v=>window.render(v),view)
      fs.writeFileSync(path.join(out,stem+view.key+'.jpg'),Buffer.from(frame.split(',')[1],'base64'))
      const holes=args.has('--seal')?await p.evaluate(()=>window.coverage()):undefined
      if(holes)console.log(view.key,'uncovered pixels',holes.count,holes.bounds)
      report.frames.push({key:view.key,calls,triangles,holes})
    }
    assert.equal(errors.length,0,errors.join('\n'))
    await p.evaluate(()=>window.cleanup())
    fs.writeFileSync(path.join(out,stem+'check.json'),JSON.stringify(report,null,2)+'\n')
    if(args.has('--seal'))assert(!report.frames.some(q=>q.holes),'Uncovered pixels in the interior')
    console.log('WebGL OK',report.frames.length,'frames')
  }finally{
    await browser?.close()
    fs.unlinkSync(file)
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})

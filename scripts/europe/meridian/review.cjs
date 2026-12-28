const path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const esbuild=require('esbuild'),{chromium}=require('playwright-core')
const root=path.resolve(__dirname,'../../..')
const output=process.env.MERIDIAN_QA||'/tmp/ai-runs/home/europe/milan/meridian/qa'
const pairs=[...require('./pairs.json')]
const reference=require('../pairs.cjs').find(p=>p.key==='meridian')
for(const key of ['dialSun','dialZenith','dialPast','nightAla']){
  pairs.push({key,frame:reference.frame,options:{...reference,camera:{
    eye:[6.6487915,1.2150679,14.3586096],target:[7.0495028,-.002081,15.1132084]},
    roll:.0799579}})
}
const shots=process.argv.slice(2)
const poses={...require('./views.json'),
 finalBore:[[7.173,1.066,-26.934],[7.063,-.0095,-27.50],4.8],
 frontBore:[[7.015,1.439,25.358],[7.061,0,26.356],7.8],
 wall:[[7.044,1.611,-27.495],[7.06,2.495,-28.71],36],
 hole:[[7.61,1.615,14.712],[6.99,23.819,26.365],43],
 east:[[9.582,1.554,13.757],[6.764,0,13.439],62],
 libra:[[5.733,1.296,2.177],[7.067,0,2.176],25],
 scorpio:[[5.708,1.296,-10.15],[7.061,0,-10.154],25],
 sagittarius:[[5.742,1.296,-26.071],[7.061,0,-26.074],25],
 sweep:[[7.88,1.779,24.52],[7.03,.07,19.95],55]
}
async function run(){
 fs.mkdirSync(output,{recursive:true})
 const code=(await esbuild.build({
  stdin:{resolveDir:root,contents:`
      import * as T from 'three'
      import {interior} from './web/europe/inside/index.js'
      import {meridian,sunlight} from './web/europe/inside/meridian/profile.js'
      window.start=async()=>{
        const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
        document.body.appendChild(renderer.domElement)
        const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.04,200)
        scene.background=new T.Color(0x201f1f)
        const shell=await interior()
        scene.add(shell.group)
        shell.update(0,0)
        scene.updateMatrixWorld(true)
        const blockers=[]
        for(const t of [0,129.6,351]){
          const {x,y,z}=sunlight(t)
          const origin=new T.Vector3(x,y,z)
          const dir=new T.Vector3(...meridian.hole).sub(origin)
          const far=dir.length()
          const ray=new T.Raycaster(origin,dir.normalize(),.008,far-.004)
          const hits=ray.intersectObject(shell.group,true).filter(i=>i.object.visible)
          if(hits.length)blockers.push([t,hits[0].object.name,hits[0].point.toArray()])
        }
        const names=['dialStone','naveNorth']
        const totals=Object.fromEntries(names.map(n=>[n,0]))
        let invalid=0
        scene.traverse(o=>{
          if(!o.isMesh)return
          for(const n of names)if(o.name.endsWith('/ '+n))totals[n]+=o.geometry.index.count/3
          for(const a of Object.values(o.geometry.attributes))
            for(const v of a.array)if(!Number.isFinite(v)){invalid++;break}
        })
        const canvas=document.createElement('canvas')
        canvas.width=64;canvas.height=48
        const ctx=canvas.getContext('2d',{willReadFrequently:true})
        window.pose=(name,pose,w,h,reference)=>{
          let eye
          camera.clearViewOffset()
          camera.up.set(0,1,0)
          camera.near=.04
          if(reference){
            const {frame:[W,H],options:{camera:{eye:p,target},roll,fov,shift,hShift}}=reference
            w=W;h=H;eye=p
            camera.position.set(...p);camera.lookAt(...target)
            camera.rotateZ(roll)
            camera.aspect=W/H;camera.fov=fov
            camera.setViewOffset(W,H,hShift*W*.5,shift*H*.5,W,H)
            camera.updateProjectionMatrix()
          }else{
            const [p,t,v]=pose
            eye=p
            camera.position.set(...p);camera.lookAt(...t)
            camera.aspect=w/h;camera.fov=v;camera.updateProjectionMatrix()
          }
          shell.exhibition.visible=!reference?.options?.hideExhibition
          const t=name==='dialZenith'?129.6:name==='dialPast'?351:0
          shell.resetMeridian()
          shell.update(0,name.startsWith('night')?1:0,camera)
          shell.update(t,name.startsWith('night')?1:0,camera)
          renderer.setSize(w,h)
          camera.updateMatrixWorld()
          shell.reflect(renderer,scene,camera,t,false,true)
          renderer.render(scene,camera)
          ctx.drawImage(renderer.domElement,0,0,64,48)
          const buf=ctx.getImageData(0,0,64,48).data
          let min=255,max=0
          for(let i=0;i<buf.length;i+=4){
            const lum=(buf[i]+buf[i+1]+buf[i+2])/3
            min=Math.min(min,lum)
            max=Math.max(max,lum)
          }
          return {name,walk:shell.canWalk(eye[0],eye[2]),range:Math.round(max-min),tris:renderer.info.render.triangles}
        }
        const clear=[-26,-11,-1,15,24].every(z=>shell.canWalk(7.06,z))
        const pier=!shell.canWalk(11.2,9.6)&&!shell.canWalk(1.6,-9.6)
        return {totals,invalid,clear,pier,blockers}
      }
    `},
    bundle:true,minify:true,write:false,format:'iife',target:'es2022',
    loader:{'.webp':'dataurl','.bin':'binary','.jpg':'dataurl','.gz':'binary'}
  })).outputFiles[0].text
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const w=Number(process.env.WIDTH)||960,h=Number(process.env.HEIGHT)||750
    const page=await browser.newPage({viewport:{width:Math.max(w,1320),height:Math.max(h,1520)}})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.setContent('<style>body{margin:0}canvas{display:block}</style>')
    await page.addScriptTag({content:code})
    const stats=await page.evaluate(()=>window.start())
    console.log(stats.totals,stats.clear,stats.pier)
    assert.ok(stats.clear&&stats.pier,'Check the aisle and the west half pier')
    assert.equal(stats.invalid,0)
    assert.deepEqual(stats.blockers,[],'There is geometry on the solar ray')
    for(const [material,n] of Object.entries(stats.totals))assert.ok(n>=50,material)

    for(const tag of ['twins','corridor','initial','solstice','hole'])poses['night'+tag]=poses[tag]
    const blocked=[]
    for(const name of shots.length?shots:[...Object.keys(poses),...pairs.map(q=>q.key)]){
      const q=pairs.find(p=>p.key===name)
      assert.ok(poses[name]||q,'Unknown camera '+name)
      const info=await page.evaluate(args=>window.pose(...args),[name,poses[name],w,h,q])
      console.log(info)
      if(!info.walk)blocked.push(name)
      assert.ok(info.range>12,'Blank or obscured frame '+name)
      await page.locator('canvas').screenshot({path:path.join(output,name+'.jpg'),type:'jpeg',quality:94})
    }
    assert.deepEqual(errors,[])
    assert.deepEqual(blocked,[],'Camera inside collision geometry')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

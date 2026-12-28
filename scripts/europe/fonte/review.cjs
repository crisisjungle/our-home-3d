const path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const esbuild=require('esbuild'),{chromium}=require('playwright-core')
const root=path.resolve(__dirname,'../../..')
const output=process.env.FONTE_QA||'/tmp/ai-runs/home/europe/milan/fonte/qa'
const pairs=require('./pairs.json')
const shots=process.argv.slice(2)
const poses=require('./views.json')
async function run(){
 fs.mkdirSync(output,{recursive:true})
 const code=(await esbuild.build({
  stdin:{resolveDir:root,contents:`
      import * as T from 'three'
      import {interior} from './web/europe/inside/index.js'
      window.start=async()=>{
        const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
        document.body.appendChild(renderer.domElement)
        const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.04,200)
        scene.background=new T.Color(0x201f1f)
        const shell=await interior()
        scene.add(shell.group)
        shell.update(0,0)
        const names=['veronaReliefs','mixedLight','davidColours']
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
          shell.update(0,name.startsWith('night')?1:0,camera)
          renderer.setSize(w,h)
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
        const clear=[14.592,16,17.32].every(x=>shell.canWalk(x,-25.31))
        const pier=!shell.canWalk(16,-19.42)
        scene.updateMatrixWorld()
        const walls=shell.group.children.filter(o=>o.name.startsWith('拱券与铁拉杆 / '))
        function sight(tags,start,direction,far){
          const ray=new T.Raycaster(new T.Vector3(...start),new T.Vector3(...direction),0,far)
          const hits=ray.intersectObjects(walls.filter(o=>tags.includes(o.name.split(' / ')[1])),false)
          return hits[0]?.object.name.split(' / ')[1]
        }
        const rods=[11.2,20.8].every(x=>
          sight(['respond'],[x,16.54,-26.8],[0,0,-1],1.86)==='respond'&&
          sight(['iron'],[x-.15,16.54,-28.61],[1,0,0],.3)==='iron'
        )
        const withoutTie=sight(['iron','mixedLight'],[16,16.54,-26.8],[0,0,-1],3)==='mixedLight'
        return {totals,invalid,clear,pier,rods,withoutTie,views:shell.views.map(v=>[v.eye,v.target,v.fov])}
      }
    `},
    bundle:true,minify:true,write:false,format:'iife',target:'es2022',
    loader:{'.webp':'dataurl','.bin':'binary','.jpg':'dataurl','.gz':'binary'}
  })).outputFiles[0].text
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const w=Number(process.env.WIDTH)||960,h=Number(process.env.HEIGHT)||750
    const page=await browser.newPage({viewport:{width:Math.max(w,1560),height:Math.max(h,1520)}})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.setContent('<style>body{margin:0}canvas{display:block}</style>')
    await page.addScriptTag({content:code})
    const stats=await page.evaluate(()=>window.start())
    console.log(stats.totals,stats.clear,stats.pier)
    assert.ok(stats.clear&&stats.pier,'Check the aisle and the font')
    assert.ok(stats.rods&&stats.withoutTie,'Check the tie ends and uninterrupted V38 opening')
    assert.equal(stats.invalid,0)
    for(const [material,n] of Object.entries(stats.totals))assert.ok(n>=50,material)

    assert.deepEqual(stats.views[65],poses.existing,'Existing wide view')
    for(const [idx,tag] of require('./tour.json')){
      assert.deepEqual(stats.views[idx],poses[tag], 'Main entry camera '+idx)
    }
    for(const tag of ['existing','keys','mixed','sails','carpi'])poses['night'+tag]=poses[tag]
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

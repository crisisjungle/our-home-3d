const path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const esbuild=require('esbuild'),{chromium}=require('playwright-core')
const root=path.resolve(__dirname,'../../..')
const output=process.env.BART_QA||'/tmp/ai-runs/home/europe/milan/bart/qa'
const pairs=require('./pairs.json')
const shots=process.argv.slice(2)
const poses={
  aperture:[[132.515,1.637,12.784],[135.201,2.711,17.84],60],
  statue:[[134.481,1.649,14.441],[135.944,2.911,16.889],46],
  head:[[134.738,1.638,14.892],[135.911,3.712,16.831],11],
  book:[[135.194,1.601,15.637],[135.662,2.887,16.972],16.2],
  stamp:[[135.056,1.618,15.266],[135.816,1.979,16.697],10.5],
  reveal:[[136.814,1.625,15.556],[136.012,2.953,16.81],58],
  reverse:[[137.904,1.624,17.082],[135.965,3.083,16.883],43],
  base:[[134.395,1.504,14.529],[135.956,1.15,16.89],38],
  dragon:[[137.164,1.62,14.698],[138.621,2.787,17.437],36],
  all:[[132.981,1.616,12.506],[133.859,3.224,18.823],75],
  tomb:[[133.124,1.623,12.488],[133.05,3.68,18.85],65],
  figures:[[133.03,1.612,15.475],[133.05,3.316,18.731],38],
  wall:[[135.365,1.638,13.834],[134.161,3.52,18.117],67],
  solari:[[110.045,1.618,28.72],[113.76,2.837,28.87],42],
  gobbo:[[111.126,1.652,30.309],[113.585,2.716,28.838],44.8],
  faceLevel:[[110.085,3.179,29.58],[113.41,3.436,28.73],8.5],
  nimbus:[[110.26,1.668,30.36],[113.429,3.425,28.734],8.3],
  linen:[[111.59,1.605,29.374],[113.506,2.673,28.86],18.3],
  lettering:[[111.753,1.686,28.929],[113.71,2.127,28.855],25.5],
  bindings:[[114.37,1.648,27.154],[113.97,2.953,28.834],25.5],
  movie18:[[105.3028,1.5807,25.8896],[111.0801,2.9957,25.1019],35.723],
  movie38:[[111.1053,1.5142,23.7275],[114.1898,3.1906,28.5933],36.78],
  middle:[[109.832,1.633,28.815],[114.84,3.914,28.79],70]
}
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
        const names=['bartCarving','bartMarble','solariCut']
        const totals=Object.fromEntries(names.map(n=>[n,0]))
        let invalid=0
        scene.traverse(o=>{
          if(!o.isMesh)return
          for(const n of names)if(o.name.endsWith('/ '+n)||n==='bartMarble'&&o.name.includes('达格拉泰')||n==='solariCut'&&o.name.includes('索拉里'))totals[n]+=o.geometry.index.count/3
          for(const a of Object.values(o.geometry.attributes))
            for(const v of a.array)if(!Number.isFinite(v)){invalid++;break}
        })
        const canvas=document.createElement('canvas')
        canvas.width=64;canvas.height=48
        const ctx=canvas.getContext('2d',{willReadFrequently:true})
        const views={}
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
        return {totals,invalid,views}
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
    console.log(stats.totals)
    assert.equal(stats.invalid,0)
    for(const [material,n] of Object.entries(stats.totals))assert.ok(n>200,material)

    Object.assign(poses,stats.views)
    for(const tag of ['statue','tomb','solari'])poses['night'+tag]=poses[tag]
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

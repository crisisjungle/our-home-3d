const path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const esbuild=require('esbuild'),{chromium}=require('playwright-core')
const root=path.resolve(__dirname,'../../..')
const output=process.env.SOUTHDOOR_QA||'/tmp/ai-runs/home/europe/milan/southdoor/qa'
const pairs=[...require('./pairs.json'),...require('./movie.json'),require('./registration.json')]
const shots=process.argv.slice(2)
const poses={
  corbel:[[103.12,1.66,32.486],[103.58,5.609,37.354],12],
  chancel:[[106.18,1.61,31.7],[103.56,6.511,37.276],28],
  profile:[[94.95,1.576,27.48],[103.56,6.55,37.275],19],
  pair:[[103.339,1.605,25.787],[106.715,6.02,37.683],55],
  chapel:[[100.114,1.58,27.022],[101.99,6.368,38.002],48],
  westHead:[[110.486,1.664,31.154],[107.197,20.657,37.714],22],
  eastHead:[[109.294,1.677,32.416],[116.001,20.635,37.586],18],
  heads:[[111.855,1.64,22.131],[111.9,20.46,39.41],37],
  door:[[112,1.68,29.47],[112,3.59,38.97],57],
  threshold:[[111.84,1.62,33.68],[112,2.105,38.52],43],
  skew:[[108.25,1.53,33.6],[111.73,3.028,38.38],59],
  returns:[[109.48,1.56,36.731],[112.11,4.313,38.469],63],
  aisle:[[111.735,1.63,24.6],[111.997,10.855,38.453],68],
  nave:[[89.655,1.688,21.62],[111.877,4.682,38.366],38],
  screen:[[111.259,1.74,36.42],[111.122,2.774,38.558],38],
  arch:[[111.763,5.964,30.404],[112,25.991,39.491],18],
  rose:[[112,8,29.71],[112,26.734,39.508],10],
  mid:[[111.61,3.719,29.431],[112,14.423,39.398],23],
  lamp:[[109.823,1.63,34.097],[107.938,6.761,37.023],23],
  film38:[[111.1053,1.5142,23.7275],[114.1898,3.1906,28.5933],36.78],
  movie48:[[111.033,1.601,23.984],[111.94,20.293,39.496],36.6]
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
        const names=['exitCatherine','exitPortal','mitreMarble']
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
        const clear=[109.8,110.75,111.7,112.4].every(x=>shell.canWalk(x,36.99))
        const pier=!shell.canWalk(107.45,37.42)
        return {totals,invalid,views,clear,pier}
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
    for(const [material,n] of Object.entries(stats.totals))assert.ok(n>50,material)

    Object.assign(poses,stats.views)
    for(const tag of ['door','threshold','arch','chancel','heads'])poses['night'+tag]=poses[tag]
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

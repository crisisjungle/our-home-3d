const path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const esbuild=require('esbuild'),{chromium}=require('playwright-core')
const root=path.resolve(__dirname,'../../..')
const output=process.env.NORD_QA||'/tmp/ai-runs/home/europe/milan/nord/qa'
const pairs=require('./pairs.json')
const shots=process.argv.slice(2)
const poses={
  filippo:[[81.977,1.733,-33.009],[78.68,2.556,-33.458],53.3],
  portrait:[[81.188,1.76,-33.33],[78.757,3.273,-33.424],20],
  tomb:[[84.692,1.66,-33.42],[78.603,2.539,-33.473],49],
  statueLeft:[[80.636,1.666,-31.049],[78.611,2.361,-33.386],42],
  statueRight:[[80.174,1.667,-35.213],[78.57,2.565,-33.362],51],
  paolo:[[86.13,1.66,-35.329],[78.45,7.80,-35.337],19],
  pair31:[[86.64,1.66,-34.87],[78.45,10.121,-34.827],17],
  aperture:[[84.23,1.66,-35.05],[78.45,9.12,-34.921],38],
  westWall:[[88.731,1.66,-33.75],[78.45,4.56,-34.024],58],
  lower31:[[84.232,1.683,-33.661],[78.45,9.02,-34.787],24],
  marker:[[83.21,1.54,-31.9],[83.168,0,-33.239],57],
  figures:[[82.755,1.69,-32.55],[83.20,3.389,-37.83],29],
  tabernacle:[[84.928,1.66,-34.952],[85.166,2.514,-38.144],35],
  rose:[[82.594,6.55,-26.475],[82.607,26.33,-39.1],11],
  pane:[[82.548,1.6,-29.42],[82.607,8.182,-39.1],24],
  small:[[83.18,1.65,-31.69],[82.607,14.42,-39.1],21],
  corner:[[83.041,1.623,-29.52],[82.607,11.42,-39.1],74],
  across:[[99.03,1.71,-23.15],[82.607,7.211,-39.1],46],
  end:[[80.946,1.61,-34.498],[83.20,4.217,-37.67],80],
  altar:[[83.45,1.66,-30.57],[83.2,2.86,-37.65],60],
  west:[[80.53,1.66,-28.389],[83.2,3.018,-37.68],54]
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
        const names=['sienaLights','sienaMarble','archinto','apostoliLights','filippoMarble']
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
        const clear=[81.59,82.57,83.9,85.05].every(x=>shell.canWalk(x,-34.898))
        const pier=!shell.canWalk(87.8,-37.83)&&!shell.canWalk(83.2,-35.96)
        return {totals,invalid,clear,pier}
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
    for(const [material,n] of Object.entries(stats.totals))assert.ok(n>=(material==='archinto'?2:50),material)

    for(const tag of ['marker','altar','rose','filippo'])poses['night'+tag]=poses[tag]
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

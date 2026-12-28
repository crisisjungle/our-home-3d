const path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const esbuild=require('esbuild'),{chromium}=require('playwright-core')
const root=path.resolve(__dirname,'../../..')
const pairs=require('./pairs.json')
const output=process.env.AGN_QA||'/tmp/ai-runs/home/europe/milan/agnese/qa'
const shots=process.argv.slice(2)
const poses={
  screen:[[111.578,1.134,24.152],[114.86,.825,23.96],18.2],
  kneeler:[[111.917,1.644,21.345],[114.873,.607,21.853],47],
  flank:[[111.973,1.637,20.545],[114.31,.889,22.305],43],
  absida:[[112.142,1.638,24.02],[114.823,.871,24.012],22],
  garland:[[112.338,1.625,24.13],[115.395,6.945,24.018],15],
  soldier:[[109.901,1.647,21.995],[115.956,8.575,21.836],16],
  attendant:[[109.683,1.599,23.014],[115.965,8.762,23.112],15],
  label:[[110.765,1.623,21.988],[115.716,2.732,21.842],5.368],
  satyrus:[[110.626,1.619,25.498],[115.753,2.742,26.188],6.233],
  window15:[[105.932,1.64,34.101],[116.735,13.276,34.303],43],
  crown15:[[105.942,1.632,34.223],[116.749,25.319,34.303],9.742],
  window16:[[103.822,1.641,24.453],[116.726,20.720,24.01],26],
  head16:[[105.913,1.627,24.127],[116.799,25.218,24.01],9.72],
  prophets:[[109.371,1.636,33.823],[116.756,11.436,34.303],19],
  both:[[104.312,1.642,28.741],[116.034,5.125,28.7],67],
 wide:[[106.298,1.629,24],[116.125,4.59,24],53],
 main:[[108.986,1.616,24.07],[116.045,4.241,24],46],
 left:[[110.194,1.605,20.773],[116,3.525,23.819],57],
 right:[[110.402,1.602,27.198],[116,3.728,24.128],55],
 centre:[[111.631,1.64,24.011],[116.12,3.67,24],24],
 angel:[[111.595,1.654,23.452],[116.16,5.264,24],23],
 bishop:[[111.767,1.656,22.642],[115.81,3.612,21.786],27],
 second:[[111.841,1.635,25.356],[115.81,3.74,26.207],29],
 crown:[[109.144,1.64,24.178],[116.01,7.864,24],26],
 agate:[[111.97,1.626,23.153],[113.182,1.011,23.556],56],
 looking:[[112.127,1.653,25.722],[115.482,5.512,24.231],51],
 shared:[[109.399,1.615,28.782],[116.379,4.17,28.8],77],
 steps:[[112.119,1.621,33.419],[116.155,2.753,33.589],22],
 signature:[[112.644,1.839,34.439],[115.046,.454,34.16],7.85],
 date:[[112.682,1.799,34.358],[115.046,.442,34.168],6.32],
 slabMiddle:[[112.674,1.789,33.615],[115.061,.829,33.60],27],
 enthroned:[[110.777,1.618,33.562],[116.274,3.409,33.60],24],
 upper:[[108.812,1.577,24.112],[115.943,8.118,24.003],35],

 slab:[[112.429,1.321,33.68],[115.103,.817,33.613],35],
 roof:[[109.137,1.616,33.694],[115.927,7.214,33.64],24],
 martin:[[111.533,1.638,32.509],[115.887,3.848,32.001],29],
 wheel:[[111.462,1.558,34.654],[115.777,3.872,35.195],28],
 vault:[[111.599,1.611,33.541],[116.272,4.737,33.637],22],
 rightNear:[[112.386,1.594,35.522],[116.088,3.12,33.6],28],
 wide15:[[106.155,1.629,33.603],[116.125,4.821,33.812],53],
 temple:[[108.896,1.622,33.555],[115.988,4.189,33.6],42],
 bride:[[111.479,1.58,33.457],[116.286,3.25,33.6],30],
 left15:[[110.372,1.598,30.18],[115.753,3.566,33.445],56],
 right15:[[111.022,1.611,36.433],[115.883,3.944,33.638],54],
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
        const names=['agneseMarble','agnesCarving','bustiMarble','martinoLights','sacristyLights']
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
        const first=shell.views.findIndex(v=>v.name.includes('南横厅 · 圣依搦斯祭坛'))
        const last=shell.views.findIndex(v=>v.name.includes('彩窗上的三座圆盘'))
        if(first>=0&&last>=first)for(let i=first;i<=last;i++){
          const {eye,target,fov}=shell.views[i]
          views['view'+i]=[eye,target,fov]
        }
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
    assert.ok(Object.keys(stats.views).length>=12,'Registered south transept cameras')
    Object.assign(poses,stats.views)
    for(const tag of ['main','temple','window15','window16'])poses['night'+tag]=poses[tag]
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

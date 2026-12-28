// Actual interior, shader and material loading. In-memory bundle, no HTTP service.
const path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const esbuild=require('esbuild'),{chromium}=require('playwright-core')
const root=path.resolve(__dirname,'../../..')
const output=process.env.TECLA_QA||'/tmp/ai-runs/home/europe/milan/tecla/qa'
const shots=process.argv.slice(2)
const pairs=require('./pairs.json').map(p=>p.key)
// Human-height stations. Annali5 below is the one non-visitor comparison.
const poses={
  wide:[[106.622,1.633,-24],[116,4.64,-24],51],
  front:[[108.87,1.613,-24],[116,4.36,-24],42],
  south:[[109.63,1.616,-21.014],[116.1,4.148,-24.037],53],
  north:[[109.33,1.616,-26.934],[116.1,4.148,-23.971],53],
  side:[[112.15,1.607,-27.987],[115.85,3.485,-24.6],58],
  lions:[[111.93,1.686,-24.254],[116.1,3.204,-24.032],26],
  paolo:[[111.67,1.559,-25.81],[116.082,3.59,-26.203],33],
  stefano:[[111.67,1.559,-22.3],[116.082,3.553,-21.811],33],
  soffit:[[112.36,1.736,-24.003],[115.72,6.306,-24],29],
  face24:[[112.349,1.39,-23.44],[113.079,1.158,-23.435],21],
  face25:[[112.36,1.432,-34.12],[113.073,1.225,-34.08],26],
  gate:[[111.614,1.35,-23.724],[113.097,.933,-23.682],49],
  crown:[[107.334,1.614,-24],[116.1,8.063,-24],24],
  shared:[[109.931,1.586,-28.802],[116.108,3.114,-28.84],74],
  shutter:[[111.49,1.62,-29.483],[116.37,3.91,-26.887],52],
  l25:[[107.933,1.654,-34.113],[116.8,10.617,-34.303],23],
  m25:[[109.733,1.654,-34.166],[116.8,12.448,-34.303],17],
  f25:[[107.505,1.639,-34.303],[116.8,16.565,-34.303],44],
  x25:[[105.988,1.651,-34.196],[116.36,14.19,-34.279],53],
  prassede:[[106.314,1.633,-33.6],[116,4.826,-33.6],55],
  close25:[[108.512,1.653,-33.68],[116.131,4.23,-33.617],43],
  poster:[[110.287,1.655,-34.03],[116.146,3.984,-33.519],36],
  trio25:[[111.61,1.68,-33.702],[116.011,4.253,-33.602],43],
  side25:[[111.635,1.673,-30.04],[116.1,3.392,-33.628],54],
  side25N:[[111.77,1.573,-36.613],[116.1,3.732,-33.9],61],
  pius:[[111.32,1.705,-35.177],[116.14,4.17,-35.22],24],
  card:[[111.249,1.684,-34.245],[116.16,2.816,-33.543],25],
  rail25:[[112.17,1.429,-33.913],[113.137,1.153,-33.451],53],
  crown25:[[107.511,1.642,-33.75],[116.1,8.106,-33.4],26],
  both:[[109.699,1.64,-28.8],[116.313,4.164,-28.69],81],
  top25:[[107.63,1.651,-34.521],[116.36,23.425,-34.303],23],
  header24:[[103.03,1.651,-24.145],[116.36,24.245,-24.003],15],
  rail24:[[112.31,1.622,-22.628],[114.645,1.556,-24.336],44],
  window:[[96.53,1.613,-24],[116.35,20.67,-24],28]
}
async function run(){
  fs.mkdirSync(output,{recursive:true})
  const code=(await esbuild.build({
    stdin:{resolveDir:root,contents:`
      import * as T from 'three'
      import {interior} from './web/europe/inside/index.js'
      import photos from './scripts/europe/tecla/pairs.json'
      import fit from './scripts/europe/tecla/alignment.json'
      import plate from './scripts/europe/tecla/crosscheck.json'
      window.start=async()=>{
        const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
        document.body.appendChild(renderer.domElement)
        const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.04,200)
        scene.background=new T.Color(0x201f1f)
        const shell=await interior()
        scene.add(shell.group)
        shell.update(0,0)
        let total=0,invalid=0,prassede=0
        scene.traverse(o=>{
          if(!o.isMesh)return
          if(o.name.endsWith('/ prassedeMarble'))prassede+=o.geometry.index.count/3
          if(o.name.endsWith('/ teclaMarble'))total+=o.geometry.index.count/3
          for(const a of Object.values(o.geometry.attributes))
            for(const v of a.array)if(!Number.isFinite(v)){invalid++;break}
        })
        window.pose=(name,pose,w,h)=>{
          let eye
          camera.clearViewOffset()
          camera.up.set(0,1,0)
          camera.near=.04
          const reference=photos.find(p=>p.key===name)
          if(reference){
            const {frame:[W,H],options:{camera:{eye:p,target},roll,fov,shift,hShift}}=reference
            w=W;h=H;eye=p
            camera.position.set(...p);camera.lookAt(...target)
            camera.rotateZ(roll)
            camera.aspect=W/H;camera.fov=fov
            camera.setViewOffset(W,H,hShift*W*.5,shift*H*.5,W,H)
            camera.updateProjectionMatrix()
          }else if(name==='Annali5'){
            // The rectified yearbook camera lies in the closed chapel, where
            // visitors cannot stand. Clip out its enclosure here only. This
            // is an elevation comparison, never an in-app visitor viewpoint.
            const {cx,cy,ppm,eye:eyeY,range:D,offset:x,shear:g}=plate.parameters
            const [W,H]=plate.frame
            w=W;h=H
            eye=[116.8-D,eyeY,-33.6+x]
            camera.position.set(...eye)
            camera.lookAt(eye[0]+1,eyeY,eye[2])
            camera.near=D-4.414
            camera.aspect=W/H;camera.fov=2*Math.atan(H*.5/(D*ppm))*180/Math.PI
            camera.updateProjectionMatrix()
            const dx=2*cx/W-1,dy=1-2*(cy-eyeY*ppm)/H
            const A=-camera.projectionMatrix.elements[10],B=camera.projectionMatrix.elements[14]
            camera.projectionMatrix.set(2*D*ppm/W,dx*g,-dx-2*ppm*x/W,0,0,2*D*ppm/H+dy*g,-dy,0,0,A*g,-A,B,0,g,-1,0)
            camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
          }else if(!pose){
            const j=['D3388','D3389','catalog'].indexOf(name)
            const [x,y,d,yaw,pitch,r,f,cx,cy,k,a,s,g,l]=fit.cams[j]
            const [W,H]=[[963,680],[825,646.5],[341,512]][j]
            w=Math.round(W*(j===2?2:1));h=Math.round(H*(j===2?2:1))
            eye=[116.8-d,y,-24+x]
            camera.position.set(...eye)
            camera.lookAt(eye[0]+Math.cos(yaw),eye[1]+Math.tan(pitch),eye[2]+Math.sin(yaw))
            camera.rotateZ(r)
            camera.aspect=W/H;camera.fov=2*Math.atan(H*.5/f)*180/Math.PI
            camera.updateProjectionMatrix()
            const dx=2*cx/W-1,dy=1-2*cy/H
            const A=-(camera.projectionMatrix.elements[10]),B=camera.projectionMatrix.elements[14]
            camera.projectionMatrix.set(2*f/W+dx*g,-dx*l,-dx,0,dy*g-2*s*f/H,2*a*f/H-dy*l,-dy,0,A*g,-A*l,-A,B,g,-l,-1,0)
            camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
          }else{
            const [p,t,v]=pose
            eye=p
            camera.position.set(...p);camera.lookAt(...t)
            camera.aspect=w/h;camera.fov=v;camera.updateProjectionMatrix()
          }
          renderer.setSize(w,h)
          renderer.render(scene,camera)
          return {name,walk:shell.canWalk(eye[0],eye[2]),tris:renderer.info.render.triangles}
        }
        return {total,prassede,invalid}
      }
    `},
    bundle:true,minify:true,write:false,format:'iife',target:'es2022',
    loader:{'.webp':'dataurl','.bin':'binary','.jpg':'dataurl','.gz':'binary'}
  })).outputFiles[0].text
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const w=Number(process.env.WIDTH)||960,h=Number(process.env.HEIGHT)||750
    const page=await browser.newPage({viewport:{width:Math.max(w,1100),height:Math.max(h,1520)}})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.setContent('<style>body{margin:0}canvas{display:block}</style>')
    await page.addScriptTag({content:code})
    const stats=await page.evaluate(()=>window.start())
    console.log(stats)
    assert.equal(stats.invalid,0)
    assert.ok(stats.total>10000&&stats.prassede>10000,'Both chapels must be loaded through interior()')
    for(const name of shots.length?shots:['D3388','D3389','catalog','Annali5',...pairs,...Object.keys(poses)]){
      assert.ok(poses[name]||pairs.includes(name)||['D3388','D3389','catalog','Annali5'].includes(name),'Unknown camera '+name)
      const info=await page.evaluate(args=>window.pose(...args),[name,poses[name],w,h])
      console.log(info)
      if(name!=='Annali5')assert.ok(info.walk,name+' cannot be reached on foot')
      await page.locator('canvas').screenshot({path:path.join(output,name+'.jpg'),type:'jpeg',quality:94})
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

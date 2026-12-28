const path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const esbuild=require('esbuild'),{chromium}=require('playwright-core')
const root=path.resolve(__dirname,'../../..')
const output=process.env.RETROCORO_QA||'/tmp/ai-runs/home/europe/milan/retrocoro/qa'
const pairs=require('./pairs.json')
const measures=require('./survey.json').video
const [focal,cx,cy,k1]=measures.sharedFocalCxCyK1
const [frameW,frameH]=measures.frame
const fit=measures.frames.map(({timestamp,modelEye:eye,localRotationYXZ:[yaw,pitch,roll],edges},j)=>{
 const step=j===0?8.5:-8.5
 const target=[eye[0]-step*Math.sin(yaw)*Math.cos(pitch),eye[1]+8.5*Math.sin(pitch),
   eye[2]-step*Math.cos(yaw)*Math.cos(pitch)]
 return {key:'verify'+timestamp.replace(':',''),index:[296,302,300][j],
    frame:measures.frame,edges,options:{camera:{eye,target},roll,returnToView:true,
    hShift:1-2*cx/frameW,shift:1-2*cy/frameH,fov:360/Math.PI*Math.atan(frameH/(2*focal))}}
})
const shots=process.argv.slice(2)
const poses=require('./views.json')
async function run(){
 fs.mkdirSync(output,{recursive:true})
 const code=(await esbuild.build({
  stdin:{resolveDir:root,contents:String.raw`
      import * as T from 'three'
      import {interior} from './web/europe/inside/index.js'
      import {registerStation,visitorStation} from './web/europe/inside/ambulatory/facets.js'
      window.visit=([eye,target,fov],i)=>{
        const q=visitorStation({eye,target,fov},i)
        return [q.eye,q.target,q.fov]
      }
      window.start=async()=>{
        const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
        document.body.appendChild(renderer.domElement)
        const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.04,200)
        scene.background=new T.Color(0x201f1f)
        const shell=await interior()
        scene.add(shell.group)
        shell.update(0,0)
        const names=['retroStone','stone','iron']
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
        // A second, off-screen pass keeps the complete depth test. ID
        // colours come from the translation of the measured pier instances,
        // so an occluded edge is never treated as a visible silhouette.
        window.shafts=([w,h],markers,[f,cx,cy,k])=>{
          const original=[],rt=new T.WebGLRenderTarget(w,h)
          const dark=new T.MeshBasicMaterial({color:0,side:T.DoubleSide})
          const shaft=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:
             'varying float id;void main(){vec4 p=vec4(position,1.);id=0.;\n'+
             '#ifdef USE_INSTANCING\n'+
             'p=instanceMatrix*p;float x=instanceMatrix[3].x;'+
             'if(abs(x-126.4)<.01)id=1.;if(abs(x-134.4)<.01)id=2.;\n'+
             '#endif\n'+
             'gl_Position=projectionMatrix*modelViewMatrix*p;}',
             fragmentShader:'varying float id; void main(){gl_FragColor=vec4(id==1.?1.:0.,id==2.?1.:0.,0.,1.);}'
          })
          scene.traverse(o=>{
            if(!o.isMesh)return
            original.push([o,o.material])
            o.material=o.name.endsWith('/ shaft')?shaft:dark
          })
          const data=new Uint8Array(w*h*4)
          try{
            renderer.setRenderTarget(rt)
            renderer.render(scene,camera)
            renderer.readRenderTargetPixels(rt,0,0,w,h,data)
          }finally{
            renderer.setRenderTarget(null)
            for(const [o,m]of original)o.material=m
            rt.dispose();dark.dispose();shaft.dispose()
          }
          return markers.map(([x,z,side,row,expected])=>{
            const channel=x<130?0:1
            let edge=null
            for(let col=0;col<w;col++){
              const r=((col-cx)**2+(row-cy)**2)/f**2
              let t=1
              for(let n=0;n<5;n++)t=1/(1+k*r*t*t)
              const u=Math.round(cx+(col-cx)*t),v=Math.round(cy+(row-cy)*t)
              if(u<0||u>=w||v<0||v>=h)continue
              if(data[4*(w*(h-1-v)+u)+channel]<128)continue
              if(edge===null||side*(col-edge)>0)edge=col
            }
            return {x,row,side,expected,edge,error:edge===null?null:edge-expected}
          })
        }
        window.pose=(name,pose,w,h,reference)=>{
          let eye
          camera.clearViewOffset()
          camera.up.set(0,1,0)
          camera.near=.04
          if(reference){
            const {frame:[W,H],options:{camera:source,roll,fov,shift,hShift}}=reference
            const {eye:p,target}=registerStation(source,reference.index)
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
          shell.glassCover.visible=false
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
        return {totals,invalid,views:shell.views.map(v=>[v.eye,v.target,v.fov])}
      }
    `},
    bundle:true,minify:true,write:false,format:'iife',target:'es2022',
    loader:{'.webp':'dataurl','.bin':'binary','.jpg':'dataurl','.gz':'binary'}
  })).outputFiles[0].text
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const w=Number(process.env.WIDTH)||960,h=Number(process.env.HEIGHT)||750
    const page=await browser.newPage({viewport:{width:Math.max(w,1820),height:Math.max(h,1520)}})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.setContent('<style>body{margin:0}canvas{display:block}</style>')
    await page.addScriptTag({content:code})
    const stats=await page.evaluate(()=>window.start())
    console.log(stats.totals)
    assert.equal(stats.invalid,0)
    for(const [material,n]of Object.entries(stats.totals))assert.ok(n>=6,material)
    for(const [idx,tag] of require('./tour.json')){
      poses[tag]=await page.evaluate(a=>window.visit(...a),[poses[tag],idx])
      if(process.env.MAIN_VIEWS)assert.deepEqual(stats.views[idx],poses[tag], 'Main entry camera '+idx)
    }
    for(const tag of ['choirBirth','choirRite','choirEgypt','choirCana','choirCross'])poses['night'+tag]=poses[tag]

    const blocked=[],checks={}
    for(const name of shots.length?shots:[...Object.keys(poses),...pairs.map(q=>q.key),...fit.map(q=>q.key)]){
      const q=[...pairs,...fit].find(p=>p.key===name)
      assert.ok(poses[name]||q,'Unknown camera '+name)
      const info=await page.evaluate(args=>window.pose(...args),[name,poses[name],w,h,q])
      console.log(info)
      if(q?.edges){
        const edges=await page.evaluate(input=>window.shafts(...input),[q.frame,q.edges,[focal,cx,cy,k1]])
        checks[name]=edges
        assert.ok(edges.some(e=>e.edge!==null),'Invisible control piers '+name)
      }
      // A photo may have been shot from the roped side of the stalls.
      // Only isolated plates can use those positions. On closing, the
      // player must restore the evaluated, unobstructed walk camera.
      if(q)assert.equal(q.options.returnToView,true,'Missing return route')
      if(!q&&!info.walk)blocked.push(name)
      assert.ok(info.range>12,'Blank or obscured frame '+name)
      await page.locator('canvas').screenshot({path:path.join(output,name+'.jpg'),type:'jpeg',quality:94})
    }
    if(Object.keys(checks).length)fs.writeFileSync(path.join(output,'visible.json'),JSON.stringify(checks,null,2)+'\n')
    assert.deepEqual(errors,[])
    assert.deepEqual(blocked,[],'Camera inside collision geometry')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

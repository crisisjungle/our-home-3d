// Isolate the east window templates, with the same panel projection but
// neutral QA lighting. Run from the repository root with a temporary
// directory, and optionally a list of camera names. No production bake.
const {chromium}=require('playwright-core')
const {buildSync}=require('esbuild')
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const output=path.resolve(process.argv[2]||'')
if(!process.argv[2]||(output+path.sep).startsWith(path.resolve(__dirname,'../../..')+path.sep))
  throw Error('Specify a temporary directory outside the source tree')
const root=path.resolve(__dirname,'../../../web/europe/milan')
const plates=require('./plates.json')
const cameras={
  s:[[0,18,54],[0,18,0],36,1050,1590,0],
  n:[[0,18,54],[0,18,0],36,1050,1590,2],
  ax:[[0,18,52],[0,18,0],36,1050,1590,1],
  south:[[-2,13,15],[-5.08,17,0],68,432,1300,0],
  north:[[3,13,14],[5.08,17,0],68,432,1300,2],
  upper:[[-4.4,21.2,5],[-5,21,0],46,630,906,0],
  foot:[[4,7,4],[5,7.5,0],49,630,906,0],
  hip:[[-1.7,15,2.9],[-5.04,15.,0],47,600,903,0],
  angle:[[-1.7,8.68,2.65],[-5.12,7.82,0],44,622,861,2],
  diagonal:[[2.25,15,2.87],[5.02,15.04,0],45,684,850,2],
  canopy:[[4.89,9.54,2],[5.078,9.93,0],43,677,870,2],
  shelf:[[0,2.4,10],[0,5,0],32,1400,630,1],
  corbel:[[-3.3,3.64,3.5],[-1.42,5,0],33,973,577,0],
  rail:[[0,30.9,10],[0,31.99,.2],40,1320,800,1],
  open:[[-2.6,32,3.52],[-1.1,32.02,.2],71,1056,890,1],
  railLow:[[0,9,18],[0,31.99,.2],10,1320,650,0]
}
for(const [key,side,height] of [[47,2,926],[48,1,1623],[50,0,1945],[51,0,1840],[54,2,1870]]){
  cameras['plate'+key]={side,pose:plates[key],height}
}
const content=String.raw`
import * as T from 'three'
import {Stone} from './stone.js'
import {inclinedWindow} from './inclined.js'
import {visconti} from './visconti.js'
import {apseCrest} from './apse.js'
import map from './choir.webp'
window.run=async()=>{
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.04,230)
 scene.background=new T.Color(0x82a3ca)
 const texture=await new T.TextureLoader().loadAsync(map)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
 const material=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.89,vertexColors:true})
 material.onBeforeCompile=s=>{
   s.uniforms.chart={value:texture}
   s.vertexShader='attribute vec3 milanUv; varying vec3 st;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n st=milanUv;')
   const declaration='uniform sampler2D chart; varying vec3 st;\n'
   const decoration=[
     'if(st.z>31.5){',
     'vec2 uv=vec2(.25*step(32.5,st.z),.5)+clamp(st.xy,.002,.998)*vec2(.25,.5);',
     'vec3 col=texture2D(chart,uv).rgb;',
     'float gray=dot(col,vec3(.263,.655,.082));',
     'diffuseColor.rgb*=1.13*mix(vec3(.093),col,smoothstep(.018,.082,gray));',
     '}else if(st.z>29.5){',
     'diffuseColor.rgb*=1.13*texture2D(chart,clamp(st.xy,vec2(.251,.002),vec2(.999,.998))*vec2(1.,.5)).rgb;',
     '}else if(st.z>15.5&&st.z<18.5)diffuseColor.rgb=vec3(.013,.016,.021);'
   ].join('\n')
   s.fragmentShader=declaration+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+decoration)
 }
 const stats=[],groups=[]
 for(const level of [0,1,2])for(const side of [0,1,2]){
   const b=new Stone(level,new Map())
   if(side===1)visconti(b,13.28,30.51)
   else inclinedWindow(b,side,30.51)
   const d=(side===1?1.45:1.18)-.714406
   b.at(0,0,d-.098,0,t=>apseCrest(t,30.51,(side===1?13.65:13.68)+2.144,side))
   const group=new T.Group()
   let tris=0,invalid=0,empty=0,uv=0,vertices=0
   for(const {geometry:g,matrices:ms} of [{geometry:b.geometry(),matrices:[new T.Matrix4()]},...b.patterns.values()]){
     const {position:P,normal:N,milanUv:U}=g.attributes
     tris+=g.index.count/3*ms.length
     vertices+=P.count
     for(const a of Object.values(g.attributes))for(const x of a.array)if(!Number.isFinite(x))invalid++
     for(const i of g.index.array)if(i<0||i>=P.count)invalid++
     for(let j=0;j<P.count;j++){
       if(!N.getX(j)&&!N.getY(j)&&!N.getZ(j))empty++
       if(U.getZ(j)>29.5&&(U.getX(j)>1||U.getX(j)<0||U.getY(j)>1||U.getY(j)<0))uv++
     }
     if(level===2){
       const m=new T.InstancedMesh(g,material,ms.length)
       ms.forEach((t,i)=>m.setMatrixAt(i,t))
       group.add(m)
     }
   }
   stats.push({level,side,vertices,tris,invalid,empty,uv})
   if(level===2){groups.push(group);scene.add(group)}
 }
 scene.add(new T.HemisphereLight(0xfff9fc,0xcebec0,1.635))
 const light=new T.DirectionalLight(0xfff6df,1.91)
 light.position.set(-2.1,3.2,2.86)
 scene.add(light)
 window.draw=view=>{
   camera.clearViewOffset()
   let width,height,side
   if(Array.isArray(view)){
     const [eye,target,fov,w,h,s]=view
     width=w;height=h;side=s
     camera.position.fromArray(eye);camera.lookAt(...target)
     camera.aspect=width/height;camera.fov=fov
   }else{
     width=1280;height=view.height;side=view.side
     const [x,y,z,yaw,pitch,roll,f,cx,cy]=view.pose
     const sign=side-1
     const turn=sign*(Math.PI/2-.7757)
     camera.position.set(x-sign*14.264,y,z+(sign?150.249594-144.475:0))
     camera.position.applyAxisAngle(new T.Vector3(0,1,0),-turn)
     camera.position.z-=.714406
     camera.rotation.set(pitch,yaw-turn,roll,'YXZ')
     camera.fov=360/Math.PI*Math.atan(height*.5/f)
     camera.setViewOffset(width,height,width/2-cx,height/2-cy,width,height)
   }
   groups.forEach((g,i)=>g.visible=i===side)
   camera.updateProjectionMatrix();renderer.setSize(width,height)
   renderer.render(scene,camera)
   if(renderer.getContext().isContextLost())throw Error('WebGL context lost')
   return renderer.domElement.toDataURL('image/jpeg',.976).split(',')[1]
 }
 return stats
}
`
;(async()=>{
 fs.mkdirSync(output,{recursive:true})
 const script=buildSync({stdin:{contents:content,resolveDir:root},loader:{'.webp':'dataurl','.jpg':'dataurl','.bin':'binary'},
   write:false,format:'iife',bundle:true,minify:true}).outputFiles[0].text
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
   const page=await browser.newPage(),errors=[]
   await page.context().setOffline(true)
   page.on('pageerror',e=>errors.push(String(e)))
   page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
   await page.addScriptTag({content:script})
   const info=await page.evaluate(()=>window.run())
   console.table(info)
   fs.writeFileSync(path.join(output,'counts.json'),JSON.stringify(info))
   for(const row of info)assert.equal(row.invalid+row.empty+row.uv,0)
   for(const name of process.argv.length>3?process.argv.slice(3):Object.keys(cameras)){
     assert(cameras[name],name)
     const data=await page.evaluate(q=>window.draw(q),cameras[name])
     fs.writeFileSync(path.join(output,name+'.jpg'),Buffer.from(data,'base64'))
   }
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})


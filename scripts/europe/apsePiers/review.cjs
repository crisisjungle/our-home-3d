const path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const es=require('esbuild')
const here=path.resolve(__dirname,'../../../web/europe/milan')
const output=process.env.PIER_QA||'/tmp/ai-runs/home/europe/milan/apsePiers'
const survey=require('./plates.json')
const local={
  abel:[[157.5,9,-4],[152,8.61,-7.622],26,920,780],
  joshua:[[157.75,8.42,-8.33],[152.162,8.447,-8.256],29,826,896],
  judas:[[155.04,8.56,-14.57],[151.511,8.394,-9.901],29,800,900],
  david:[[156.208,8.223,12.723],[151.643,8.458,9.246],31,950,844],
  john:[[157.7,8.469,8.231],[152.04,8.437,8.239],27,810,880],
  n1:[[146.59,9.5,-25.89],[139.886,8.196,-21.242],25,920,780],
  s1:[[147.438,9.756,27.952],[139.94,8.276,21.119],23,920,780],
  high:[[159.66,28.19,-12.155],[152.214,29.316,-8.985],28,860,930],
  crest:[[155.64,32.91,12.762],[151.774,32.35,9.94],38,990,890],
  leaf:[[157.972,13.21,-10.183],[152.452,14.02,-8.575],42,861,884],
  silhouette:[[167.6,6.5,-15.61],[151.938,16.45,-8.764],77,688,1096],
  top:[[158.026,45.,13.43],[152.154,27.62,8.713],33,890,783],
}
const keys=process.argv.slice(2)
const poses={}
for(const [k,v]of Object.entries(local))poses[k]={local:v}
for(const [k,v]of Object.entries(survey)){
  const ratio={46:3343/4514,47:3322/4592,48:4174/3291,49:3419/4521,50:4546/2992,51:4579/3186,52:4589/2914,54:4524/3096}
  poses[k]={camera:v,aspect:ratio[k]||.75}
}
const loader={'.webp':'dataurl','.jpg':'dataurl','.bin':'binary'}
const contents=String.raw`
  import {Stone} from './stone.js'
  import {apsePiers} from './apsePiers.js'
  import photo from './apsePiers.webp'
  import * as T from 'three'
  window.start=async()=> {
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    document.body.appendChild(renderer.domElement)
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.05,180)
    scene.background=new T.Color(0x63829a)
    const tex=await new T.TextureLoader().loadAsync(photo)
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=6
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82})
    mat.onBeforeCompile=s=>{
      s.uniforms.chart={value:tex}
      s.vertexShader='attribute vec3 milanUv; varying vec3 st;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n st=milanUv;')
      s.fragmentShader='uniform sampler2D chart; varying vec3 st;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n if(st.z>30.5)diffuseColor.rgb*=texture2D(chart,st.xy).rgb;')
    }
    let stats=[]
    for(let level of [0,1,2]){
      const templates=new Map(),b=new Stone(level,templates)
      apsePiers(b)
      let tri=0,invalid=0,empty=0,uv=0,verts=0
      const box=new T.Box3()
      for(let [name,{geometry:g,matrices:list}] of [['support',{geometry:b.geometry(),matrices:[new T.Matrix4()]}],...templates.entries()]){
        tri+=g.index.count*list.length/3
        const {position:P,normal:N,milanUv:U}=g.attributes
        verts+=P.count
        for(const a of Object.values(g.attributes))for(let v of a.array)if(!Number.isFinite(v))invalid++
        for(let j=0;j<N.count;j++){
          if(!N.getX(j)&&!N.getY(j)&&!N.getZ(j))empty++
          if(U.getZ(j)===31&&(U.getX(j)>1||U.getX(j)<0||U.getY(j)>1||U.getY(j)<0))uv++
        }
        g.computeBoundingBox()
        for(const m of list)box.union(g.boundingBox.clone().applyMatrix4(m))
        if(level===2){
          const mesh=new T.InstancedMesh(g,mat,list.length)
          list.forEach((m,i)=>mesh.setMatrixAt(i,m))
          scene.add(mesh)
        }
      }
      stats.push({level,tri,verts,empty,invalid,uv,min:box.min.toArray(),max:box.max.toArray()})
    }
    scene.add(new T.HemisphereLight(0xfffcff,0xc4b6aa,1.82))
    const key=new T.DirectionalLight(0xfff6e9,2.067)
    key.position.set(2.15,2.537,2.93)
    scene.add(key)
    const measured=new T.Vector3()
    window.capture=({local,camera,aspect})=>{
      cam.clearViewOffset()
      let w,h
      if(local){
        const [p,t,v,W,H]=local
        w=W;h=H
        cam.position.set(...p);cam.up.set(0,1,0)
        cam.lookAt(...t);cam.fov=v;cam.aspect=w/h
      }else{
        const [X,Y,D,yaw,pitch,roll,f,cx,cy]=camera
        w=2160;h=Math.round(w*aspect)
        cam.position.set(150.249594+D,Y,-X)
        cam.rotation.set(pitch,yaw+Math.PI*.5,roll,'YXZ')
        cam.fov=360/Math.PI*Math.atan(640*aspect/f)
        cam.aspect=w/h
        cam.setViewOffset(w,h,(640-cx)*w/1280,h/2-cy*w/1280,w,h)
      }
      cam.updateProjectionMatrix()
      renderer.setSize(w,h)
      renderer.render(scene,cam)
      return renderer.domElement.toDataURL('image/jpeg',.958)
    }
    return stats
  }
`
;(async()=>{
  fs.mkdirSync(output,{recursive:true})
  const script=(await es.build({stdin:{contents,resolveDir:here},loader,write:false,format:'iife',bundle:true,minify:true})).outputFiles[0].text
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const page=await browser.newPage(),errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.setContent('<style>body{margin:0}</style>')
    await page.addScriptTag({content:script})
    const stats=await page.evaluate(()=>window.start())
    console.log(JSON.stringify(stats))
    for(const q of stats){
      assert.equal(q.empty+q.invalid+q.uv,0)
      assert.ok(q.tri>2000&&q.max[1]>=34.5&&q.max[1]<36.3)
    }
    for(let key of (keys.length?keys:[...Object.keys(local),'45','46','47','49','50','9'])){
      assert.ok(poses[key],key)
      const data=await page.evaluate(a=>window.capture(a),poses[key])
      fs.writeFileSync(path.join(output,'model'+key+'.jpg'),Buffer.from(data.split(',')[1],'base64'))
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

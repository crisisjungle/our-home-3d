// Render each numbered station from a standing visitor's viewpoint. With
// --integrated include piers, vaults, reredoses and the transept chapels.
const path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const esbuild=require('esbuild'),{chromium}=require('playwright-core')
const root=path.resolve(__dirname,'../../..')
const output='/tmp/ai-runs/home/europe/milan/aisle/qa'
const integrated=process.argv.includes('--integrated')
const altars=process.argv.includes('--altars')
const oblique=process.argv.includes('--oblique')
const photo=process.argv.includes('--photo')
const font=process.argv.includes('--font')
const dial=process.argv.includes('--dial')
const south=process.argv.includes('--south')
const shots=process.argv.filter(x=>/^\d+$/.test(x)).map(Number)

async function run(){
  fs.mkdirSync(output,{recursive:true})
  const w=Number(process.env.WIDTH)||432,h=Number(process.env.HEIGHT)||704
  const code=esbuild.buildSync({
    stdin:{resolveDir:root,contents:`
      import * as T from 'three'
      import {workshop} from './web/europe/inside/stone.js'
      import {materials} from './web/europe/inside/materials.js'
      import {aisleGlass,aisleWindows,installMeridian} from './web/europe/inside/aisles/index.js'
      import {meridian} from './web/europe/inside/aisles/meridian.js'
      import {sites,windows as bays} from './web/europe/inside/aisles/register.js'
      import measurements from './scripts/europe/aisles/altars.json'
      import north from './scripts/europe/aisles/north.json'
      import west from './scripts/europe/aisles/west.json'
      ${integrated?"import {interior} from './web/europe/inside/index.js'":""}
      window.start=async ()=>{
        const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
        renderer.setSize(${w},${h})
        document.body.appendChild(renderer.domElement)
        const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,${w}/${h},.04,200)
        scene.background=new T.Color(0x201f1f)
        ${integrated?`
          const shell=await interior()
          scene.add(shell.group)
          shell.update(0,0)
        `:`
          const mats=await materials()
          if(!mats.aisle){
            const atlas=await new T.TextureLoader().loadAsync(aisleGlass.aisle)
            atlas.colorSpace=T.SRGBColorSpace
            atlas.anisotropy=6
            mats.aisle=new T.MeshBasicMaterial({map:atlas,side:T.DoubleSide,vertexColors:true})
          }
          mats.aisle.color.setScalar(1.12)
          const batch=workshop(mats,'Station')
          aisleWindows(batch)
          batch.finish(scene)
          const key=new T.DirectionalLight(0xfff1dd,.91)
          key.position.set(-.55,1,.29)
          scene.add(key,new T.HemisphereLight(0xfff6ed,0xd4cbc8,1.13))
        `}
        let total=0,invalid=0
        scene.traverse(o=>{
          if(!o.isMesh)return
          if(o.name.endsWith('/ aisle'))total+=o.geometry.index.count/3
          for(const a of Object.values(o.geometry.attributes))
            for(const v of a.array)if(!Number.isFinite(v)){invalid++;break}
        })
        if(${dial && integrated}){
          scene.updateMatrixWorld(true)
          const {hole,x,z,length,markers}=meridian
          const source=new T.Vector3(...hole)
          const nodes=markers.map(([d])=>[x,.004,z-d])
          nodes.push([x,2.5,z-length],[7.61,1.615,14.712],[x-.2355,.004,z-11.21+.0808])
          // The seasonal Quadroni hang over the line in November and
          // December. Check low winter rays without this exhibition.
          const permanent=[]
          shell.exhibition.visible=false
          scene.traverseVisible(o=>{if(o.isMesh)permanent.push(o)})
          shell.exhibition.visible=true
          for(const target of nodes){
            const direction=new T.Vector3(...target).sub(source)
            const distance=direction.length()
            const ray=new T.Raycaster(source,direction.normalize(),.004,distance-.02)
            const hit=target[2]<-22?ray.intersectObjects(permanent,false)[0]:ray.intersectObjects(scene.children,true)[0]
            if(hit)throw new Error('Meridian ray to '+target+' obstructed by '+hit.object.name+' at '+hit.point.toArray())
          }
          // A separate check catches an uncut plinth covering the low
          // section of the upright even when the solstice ray clears it.
          const ray=new T.Raycaster(new T.Vector3(x,.23,z-length+1),new T.Vector3(0,0,-1),0,1.01)
          const first=ray.intersectObjects(scene.children,true)[0]
          if(!first?.object.name.endsWith('/ naveNorth'))throw new Error('North wall terminal obscured by '+first?.object.name)
        }
        window.pose=n=>{
          if(${south}){
            const x=[0,6.4,16,25.6,35.2,44.8][n]
            const study=[
              [[8.848,1.615,26.932],[8.848,1.575,28.77],16],
              [[46.96,1.61,24.52],[46.96,2.36,28.51],48],
              [[44.8,1.61,25.8],[44.8,2.35,28.72],44],
              [[42.64,1.61,24.76],[42.64,2.37,28.62],46],
              [[15.768,6.5,26.21],[16,4.23,28.18],58]
            ][n-6]
            const v=study?{eye:study[0],target:study[1],fov:study[2]}:
              shell.views.find(v=>Math.abs(v.eye[0]-x)<.01 && Math.abs(v.eye[2]-(n===4?24.4:23.05))<.01)
            if(!v)throw Error('Missing nave view '+n)
            if(n<10&&!shell.canWalk(v.eye[0],v.eye[2]))throw Error('Unreachable view '+v.name)
            camera.position.set(...v.eye)
            camera.lookAt(...v.target)
            camera.fov=v.fov
            camera.updateProjectionMatrix()
            renderer.render(scene,camera)
            return
          }
          if(${dial}){
            const origin=[[6.642748,1.217149,14.35861],[7.043459,0,15.113209],60.37166,[.453183,.572705,.683107]]
            const [eye,target,fov,up=[0,1,0]]=[
              origin,origin,origin,
              [[6.143,1.61,-24.59],[7.06,1.531,-28.717],48],
              [[7.044,1.611,-27.495],[7.06,2.495,-28.71],36],
              [[7.61,1.615,14.712],[6.99,23.819,26.365],43],
              [[7.07,1.605,9.81],[7.059,.841,25.78],62],
              [[7.071,1.615,23.283],[7.065,1.1,-28.3],48],
              [[7.246,1.615,8.461],[7.06,.06,10.245],37],
              [[6.857,1.615,23.631],[7.065,.001,26.68],39]
            ][n]
            camera.position.set(...eye)
            camera.up.set(...up)
            camera.lookAt(...target)
            camera.fov=fov
            camera.updateProjectionMatrix()
            if(${integrated})shell.update(n===1?131.44:0,n===2?1:0,camera)
            renderer.render(scene,camera)
            return
          }
          if(${font}){
            const [eye,target,fov]=[
              [[12.551,1.61,-15.765],[16,4.921,-19.2],49.3],
              [[16,1.62,-10.673],[16,3.486,-19.2],58],
              [[15.931,1.61,-16.45],[16,5.819,-19.2],53],
              [[16.401,1.64,-23.818],[16,.976,-19.2],39],
              [[16.115,1.6,-22.139],[16,2.179,-28.4],33],
              [[20.149,1.64,-24.031],[16,2.758,-19.2],62],
              [[16,4.331,-19.2],[16,6.119,-19.205],85],
              [[17.1817,1.6728,-26.1468],[16.3445,.9958,-19.2],38.492]
            ][n]
            camera.position.set(...eye)
            camera.lookAt(...target)
            if(n===7)camera.rotateZ(-.03055)
            camera.fov=fov
            camera.updateProjectionMatrix()
            renderer.render(scene,camera)
            return
          }
          const c=Math.cos(.739896981),s=Math.sin(.739896981)
          const site=n===19?{x:144.724-1.28*s,z:13.6825-1.28*c,dx:-c,dz:s,ox:-s,oz:-c}:sites.find(v=>v.n===n)
          const {x,z,ox,oz,dx,dz}=site
          if(${photo}){
            const plate=measurements.altars[n]||north.fittings[n]||west.fittings[n]
            const {height,width}=measurements.sources[plate.source]||north.sources[plate.source]||west.sources[plate.source]
            const [u,Y,d,tilt,f,cx,cy]=plate.camera
            const X=x+ox*d+(u+(plate.offset||0))*dx,Z=z+oz*d+(u+(plate.offset||0))*dz
            camera.position.set(X,Y,Z)
            camera.lookAt(X-ox,Y+Math.tan(tilt),Z-oz)
            const tall=Math.round(${w}*height/width)
            renderer.setSize(${w},tall)
            camera.fov=2*Math.atan(tall*250/(${w}*f))*180/Math.PI
            camera.setViewOffset(${w},tall,${w}*(.5-cx/500),tall*.5-${w}*cy/500,${w},tall)
            camera.updateProjectionMatrix()
            renderer.render(scene,camera)
            return
          }
          if(${altars}){
            const d=n<=5?(${oblique}?4.01:5.913):n===19?4.34:n===9?8.04:${oblique}?7.213:10.163
            const side=${oblique}?(n===19?-1.922:3.143):0
            camera.position.set(x+ox*d+side*dx,1.61,z+oz*d+side*dz)
            camera.lookAt(x+ox, n<=5?2.231:n===19?2.241:3.675,z+oz)
            camera.fov=n===19?54:55
            camera.updateProjectionMatrix()
            renderer.render(scene,camera)
            return
          }
          const bay=bays[n],d=bay.sacristy?12.2:ox?8.4:bay.height>18?14.7:13.7
          const hi=Math.atan2(bay.apex-1.63,d)
          const low=Math.atan2(bay.bottom-1.63,d)
          camera.position.set(x+ox*d,1.63,z+oz*d)
          camera.lookAt(x,1.63+d*Math.tan((hi+low)*.5),z)
          camera.fov=(hi-low)*180/Math.PI+(bay.sacristy?7:9)
          camera.updateProjectionMatrix()
          renderer.render(scene,camera)
        }
        return {total,invalid,ids:sites.map(v=>v.n).sort((a,b)=>a-b)}
      }
    `},
    bundle:true,minify:true,write:false,format:'iife',target:'es2022',
    loader:{'.webp':'dataurl','.bin':'binary','.jpg':'dataurl','.gz':'binary'}
  }).outputFiles[0].text
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const page=await browser.newPage({viewport:{width:w,height:h}})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.setContent('<style>body{margin:0}canvas{display:block}</style>')
    await page.addScriptTag({content:code})
    const stats=await page.evaluate(()=>window.start())
    console.log(stats)
    assert.equal(stats.invalid,0)
    assert.equal(new Set(stats.ids).size,26)
    assert.ok(stats.total>6600,'Aisle atlas not loaded')
    for(const n of shots.length?shots:south?[1,2,3,4,5,6,7,8,9,10]:dial?[0,1,2,3,4,5,6,7,8,9]:font?[0,1,2,3,4,5,6,7]:photo?[1,2,3,4,5,6,7,8,32,33,34,37]:stats.ids){
      await page.evaluate(i=>window.pose(i),n)
      const file=path.join(output,(south?'south':dial?'dial':font?'font':photo?'match':altars?(oblique?'ob':'front'):integrated?'in':'v')+n+'.jpg')
      await page.locator('canvas').screenshot({path:file,type:'jpeg',quality:94})
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

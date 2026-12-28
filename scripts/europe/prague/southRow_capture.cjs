// Compare the local street frontage with the existing Týn School,
// lamps and survey. This deliberately excludes other city modules.
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {buildSync}=require('esbuild')
const {chromium}=require('playwright-core')
if(path.resolve().startsWith(path.resolve(__dirname,'../../..')+path.sep))throw Error('Run from the Prague scratch directory')
const folder=path.resolve('south/qa')
const photos=['survey0','survey1','survey2','survey3','detail','map2','focus3',...Array.from({length:8},(_,i)=>'wall'+i)]
const app=`
  import * as T from 'three'
  import {decode,survey} from '../../../web/europe/prague/survey.js'
  import {material,loadPhotos} from '../../../web/europe/prague/materials.js'
  import {southRow,maskSouthRow,southObstacle,southClearance} from '../../../web/europe/prague/southRow/index.js'
  import {walls,profiles,limits,axes} from '../../../web/europe/prague/southRow/frame.js'
  import {passage,openPassage,path} from '../../../web/europe/tyn/entry.js'
  import {globes} from '../../../web/europe/lamps/globes.js'
  import {data as streets,images as frontMaps} from '../../../web/europe/prague/streets/index.js'
  import data from '../../../web/europe/prague/data/city.bin'
  ${photos.map(key=>"import "+key+" from '../../../web/europe/prague/data/"+key+".webp'").join('\n')}
  async function run(){
    const {meshes,header}=decode(data)
    const schoolCuts=openPassage(meshes,header)
    if(!schoolCuts)throw Error('School is closed')
    const fronts=decode(streets).meshes
    const before=fronts.frontage0.indices.length/3
    const deck=maskSouthRow(meshes,header,fronts)
    if(deck.street[0]?.removed!==305||deck.street[0]?.split!==17||
       before-fronts.frontage0.indices.length/3<250)throw Error('Street overlay')
    if(deck?.planes.length!==43||deck.sides!==9||deck!==maskSouthRow(meshes,header))
      throw Error('Wrong survey mask '+[deck?.planes.length,deck?.sides])
    for(const mesh of Object.values(meshes)){
      if(!mesh.superseded)continue
      for(let i=0;i<mesh.owners.length;i++)if(mesh.superseded[i]&&header.features[mesh.owners[i]][0]!=='80254')
        throw Error('Unrelated owner changed')
    }
    const query=survey(meshes,header,[])
    const state={treeRange:{value:86},night:{value:0},outlook:{value:false},original:{value:false},mask:query.mask}
    const scene=new T.Scene(),group=new T.Group()
    const sky=new T.HemisphereLight(0xe6f4ff,0xffefdb,1.87)
    const sun=new T.DirectionalLight(0xfff5d7,2.04)
    sun.position.set(-.4,.76,.68)
    scene.add(group,sky,sun)
    const pics=await loadPhotos({...frontMaps,${photos.join(',')}})
    for(const [key,r]of Object.entries({...meshes,...fronts})){
      if(!key.match(/^(wall|roofs|terrain|survey|finials|frontage)/))continue
      r.geometry.computeVertexNormals()
      const mesh=new T.Mesh(r.geometry,material(key,header.atlas,pics,state))
      mesh.name='Praha · '+key
      group.add(mesh)
    }
    const site=await passage()
    scene.add(site.group)
    const lamps=await globes(query,scene,new T.MeshLambertMaterial({vertexColors:true}),[],[])
    await southRow(group,meshes,header,state,query)
    const local=group.children.at(-1)
    const ray=new T.Raycaster()
    scene.updateMatrixWorld(true)
    const assets=new Set(),maps=new Map()
    let tris=0
    local.traverse(item=>{
      const g=item.geometry
      if(!g)return
      if(Object.values(g.attributes).some(a=>a.array.some(v=>!Number.isFinite(v))))throw Error(item.name+' invalid')
      tris+=g.index.count/3
      assets.add(item.material)
      assets.add(g)
      const t=item.material.map
      if(t&&!maps.has(t)){
        maps.set(t,0)
        t.addEventListener('dispose',()=>maps.set(t,maps.get(t)+1))
      }
    })
    let panes=0
    local.traverse(item=>{
      if(item.name==='603/15 · roof')panes=(item.geometry.index.count/3-deck.planes.length)/2
    })
    if(panes!==11)throw Error('Roof opening count '+panes)
    const routes=[]
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[a,c]=path[i]
      for(let j=0;j<=64;j++){
        if(southObstacle(x+(a-x)*j/64,z+(c-z)*j/64))throw Error('School blocked '+i)
        routes.push(true)
      }
    }
    const controls=[]
    for(let k=0;k<4;k++){
      const f=walls[k]
      const [a,c]=limits[k]
      for(const u of axes[k]){
        const [x,z]=f.plan(u,-.87)
        const owner=query.lookup(x,z)
        if(owner.id!=='80254')throw Error('Missing owner '+[k,u,owner.id])
      }
      for(let u=a+.19;u<c-.135;u+=.122){
        const [x,z]=f.plan(u,.056)
        if(!southObstacle(x,z))throw Error('Thin wall '+[k,u])
        if(k===1||k===3)continue
        ray.set(new T.Vector3(x,40,z),new T.Vector3(0,-1,0))
        const hit=ray.intersectObject(local,true)[0]
        if(!hit||hit.point.y<24.15||southClearance(x,z)<hit.point.y)
          throw Error('Inadequate flight clearance '+[x,z,k,u,hit?.point.y,southClearance(x,z)])
        controls.push([hit.point.y,southClearance(x,z)])
      }
    }
    let over=0,flight=0,cells=0,floordiff=0
    const gaps={}
    local.traverse(row=>{
      if(!row.geometry)return
      const name=row.name.split(' · ').at(-1)
      const pos=row.geometry.attributes.position
      const index=row.geometry.index.array
      if(name==='walk'){
        for(let i=0;i<index.length;i+=3){
          const sum=g=>(g.call(pos,index[i])+g.call(pos,index[i+1])+g.call(pos,index[i+2]))/3
          const x=sum(pos.getX),y=sum(pos.getY),z=sum(pos.getZ)
          floordiff=Math.max(floordiff,Math.abs(query.walk(x,z)-y))
          cells++
        }
        return
      }
      for(let i=0;i<pos.count;i++){
        const y=pos.getY(i)
        if(y<24.28)continue
        const x=pos.getX(i),z=pos.getZ(i)
        const top=Math.max(query.height(x,z),southClearance(x,z))
        if(y>top+.011){
          over++
          if(!gaps[name]||gaps[name][0]<y-top)gaps[name]=[y-top,x,y,z].map(n=>+n.toFixed(3))
        }
        flight++
      }
    })
    if(over)throw Error('Missing clearance '+JSON.stringify(gaps))
    if(cells<30||floordiff>.0001)throw Error('Floor error '+[cells,floordiff])
    window.summary={cells,floordiff,panes,flight,over,cuts:schoolCuts,route:routes.length,planes:deck.planes.length,walls:deck.sides,
      street:deck.street,silhouette:controls.length,triangles:tris,maps:maps.size}
    const camera=new T.PerspectiveCamera(55,1,.092,900)
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    window.draw=q=>{
      const [x,y,z]=q.eye
      if(q.foot)q.eye[1]=query.walk(x,z)+1.63
      camera.position.set(...q.eye)
      camera.up.set(...(q.up||[0,1,0]))
      camera.lookAt(...q.target)
      camera.aspect=q.w/q.h
      camera.fov=q.fov
      camera.setViewOffset(q.w,q.h,(q.hShift||0)*q.w*.5,(q.shift||0)*q.h*.5,q.w,q.h)
      camera.updateProjectionMatrix()
      state.night.value=q.night||0
      scene.background=new T.Color(q.night?0x16213e:0xb4c9da)
      scene.fog=new T.Fog(scene.background,122,560)
      sun.intensity=q.night?0:2.04
      sky.intensity=q.night?.19:1.87
      lamps.update(state.night.value,camera)
      site.update(0,state.night.value,camera)
      renderer.setSize(q.w,q.h)
      renderer.render(scene,camera)
      if(renderer.getContext().isContextLost())throw Error('WebGL context lost')
      const access=[]
      const blocked=(x,z)=>southObstacle(x,z)||site.obstacle(x,z)||query.lookup(x,z).y-query.walk(x,z)>1.09
      if(q.foot){
        if(blocked(x,z))throw Error('Closed viewpoint '+q.eye)
        for(let i=0;i<16;i++){
          const c=Math.cos(i*Math.PI/8),s=Math.sin(i*Math.PI/8)
          let n=0
          while(n<40&&!blocked(x+(n+1)*c*.1,z+(n+1)*s*.1))n++
          access.push(n)
        }
      }
      const pixels=(q.sample||[]).map(([x,y])=>{
        ray.setFromCamera(new T.Vector2(x/q.w*2-1,1-y/q.h*2),camera)
        const p=ray.intersectObjects(scene.children,true)[0]
        return [x,y,p?.object.name,p?.point.toArray().map(n=>+n.toFixed(3))]
      })
      return {jpg:renderer.domElement.toDataURL('image/jpeg',.969),access,pixels}
    }
    window.cleanup=()=>{
      for(const asset of assets)asset.dispose()
      for(const [image,n]of maps)if(n!==1)throw Error(image.name+' disposed '+n+' times')
      renderer.dispose()
      return maps.size
    }
  }
  run().catch(e=>window.failure=e.message+' '+e.stack)
`
async function run(){
  const school=require('../tyn/school.json')
  const poses=require('./southRow.json')
  const views={...poses}
  const shot=(eye,target,fov=57,w=1036,h=761)=>({eye,target,fov,w,h})
  for(const key of ['sn4','sn5','loft','side','high'])views[key]=school[key]
  for(const [key,q]of Object.entries(poses)){
    views[key+'Night']={...q,night:1}
    views[key+'Walk']={...q.walk,w:1040,h:738,foot:true}
  }
  Object.assign(views,{
    roof:shot([743.32,58.46,-95.7],[761.58,26.75,-105.82],48),
    tower:shot([769.33,66.38,-93.31],[756.77,26.82,-105.68],49),
    edge:shot([751.09,27.85,-96.23],[753.51,25.94,-104.25],62),
    arcade:shot([746.36,9.48,-94.74],[753.33,10.37,-103.44],53),
    approach:shot([746.42,9.53,-102.12],[756.61,14.06,-97.39],66),
    lane:shot([758.2,9.966,-83.09],[766.64,12.17,-91.64],72),
    join:shot([744.673,9.453,-109.743],[749.757,17.868,-113.134],63),
    ground:shot([745.63,11.08,-98.432],[751.39,7.837,-99.738],55,998,658),
    door:shot([756.93,9.854,-94.22],[761.48,8.4,-93.742],60,984,647),
    steps:shot([764.92,9.932,-86.92],[762.85,8.422,-90.343],70,1014,662),
    end:shot([746.692,9.45,-111.033],[749.9,8.48,-112.71],65,978,628),
    mosaic:shot([753.25,32.4,-97.17],[753.25,0,-97.28],66,984,924),
    stage:shot([731.437,10.361,-94.081],[753.72,17.743,-103.162],53),
  })
  if(process.env.ROW_VIEWS)Object.assign(views,JSON.parse(fs.readFileSync(process.env.ROW_VIEWS)))
  const ids=process.argv.length>2?process.argv.slice(2):Object.keys(views)
  const picks={
    t603:[[1058,745],[1050,866],[801,156],[831,161]],
    t603e:[[365,580],[375,750],[459,546],[532,761],[627,803]],
    steps:[[215,244],[215,247],[215,250],[212,246]],
    ...JSON.parse(process.env.ROW_SAMPLE||'{}')
  }
  fs.mkdirSync(folder,{recursive:true})
  const script=path.join(folder,'check.js'),html=path.join(folder,'index.html')
  let browser
  try{
    buildSync({stdin:{contents:app,resolveDir:__dirname},bundle:true,outfile:script,target:'es2022',
      loader:{'.bin':'binary','.webp':'dataurl','.jpg':'dataurl','.png':'dataurl'}})
    fs.writeFileSync(html,'<meta charset="utf-8"><script src="check.js" defer></script>')
    browser=await chromium.launch({channel:'chrome',headless:true})
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected request '+r.url())})
    await page.goto(pathToFileURL(html).href)
    await page.waitForFunction(()=>window.draw||window.failure,null,{timeout:90000})
    if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
    console.log(await page.evaluate(()=>window.summary))
    for(const id of ids){
      const pose=views[id]
      if(!pose)throw Error('Unknown view '+id)
      const {jpg,access,pixels}=await page.evaluate(q=>window.draw(q),{...pose,sample:picks[id]})
      const buf=Buffer.from(jpg.split(',')[1],'base64')
      if(buf.length<12000||errors.length)throw Error(errors.join('\n')||'Incomplete shot '+id)
      fs.writeFileSync(path.join(folder,id+'.jpg'),buf)
      console.log(id,buf.length,access.length?JSON.stringify(access):'')
      for(const p of pixels){
        if(!process.env.ROW_SAMPLE){
          if(id==='steps'?p[2]!=='Praha · terrain':!p[2]?.startsWith('603/15'))
            throw Error('Stray overlap detected '+id+' '+JSON.stringify(p))
        }
        console.log(id,JSON.stringify(p))
      }
    }
    console.log(await page.evaluate(()=>window.cleanup()),'material maps released')
  }finally{
    await browser?.close()
    for(const file of [script,html])fs.rmSync(file,{force:true})
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})

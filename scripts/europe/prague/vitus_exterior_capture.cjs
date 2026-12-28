// Offline roof and paving checks. Decode the original city geometry once,
// and use only the sources visible in this area. No route or UI bootstrap.
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {buildSync}=require('esbuild')
const {chromium}=require('playwright-core')
const photos=['survey0','survey1','survey2','survey3','detail','map0','focus0',...Array.from({length:8},(_,i)=>'wall'+i)]
const doorstep=!process.argv[2]||process.argv.slice(2).some(k=>/^(door|d55|d80|d162|w2|towerWest)/.test(k))
const app=`
  import * as T from 'three'
  import {decode,survey} from '../../../web/europe/prague/survey.js'
  import {material,loadPhotos} from '../../../web/europe/prague/materials.js'
  import {vitusExterior,vitusObstacle,vitusStep,maskProvost,basilicaClearance} from '../../../web/europe/prague/vitus/exterior.js'
  ${doorstep?"import {details,approach} from '../../../web/europe/prague/details.js'":""}
  import {faces,maskRoyalRoof} from '../../../web/europe/prague/vitus/royal_roof.js'
  import {palaceOwner} from '../../../web/europe/prague/vitus/castle_palace.js'
  import data from '../../../web/europe/prague/data/city.bin'
  ${photos.map(key=>"import "+key+" from '../../../web/europe/prague/data/"+key+".webp'").join('\n')}
  async function run(){
    const {meshes,header}=decode(data)
    maskProvost(meshes,header)
    const query=survey(meshes,header,[])
    const state={treeRange:{value:86},night:{value:0},outlook:{value:false},original:{value:false},mask:query.mask}
    const pics=await loadPhotos({${photos.join(',')}})
    const group=new T.Group()
    const scene=new T.Scene()
    const sky=new T.HemisphereLight(0xe6f4ff,0xffefdb,1.87)
    const sun=new T.DirectionalLight(0xfff5d7,2.04)
    sun.position.set(-.4,.76,.68)
    scene.add(group,sky,sun)
    for(const [key,r]of Object.entries(meshes)){
      if(!key.match(/^(wall|roofs|terrain|survey|finials|obeliskCrown)/))continue
      r.geometry.computeVertexNormals()
      const mesh=new T.Mesh(r.geometry,material(key,header.atlas,pics,state))
      mesh.name='Praha · '+key
      group.add(mesh)
    }
    const checks=[[-795.16,-425.04],[-784.81,-415.61],[-792,-430],[-842,-462]]
    function hits(){
      return JSON.stringify(checks.map(([x,z])=>[query.ground(x,z),query.height(x,z),query.lookup(x,z)]))
    }
    const vertices=[[-833.85,-444.75],[-824.4,-422.25],[-804.55,-430.85],[-813.5,-447.2]]
    window.street=[]
    for(let i=0;i<3;i++){
      const [a,b]=vertices[i],[c,d]=vertices[i+1],w=Math.hypot(c-a,d-b)
      const at=(u,v)=>[a+u*(c-a)/w-v*(d-b)/w,b+u*(d-b)/w+v*(c-a)/w]
      window.street.push(Array.from({length:Math.ceil(w)+1},(_,k)=>[.03,.4,1.6,3.2].map(v=>
        Number(query.walk(...at(k,v)).toFixed(3)))))
    }
    const before=hits()
    if(!vitusObstacle(...checks[0])||vitusObstacle(...checks[1]))throw Error('Fountain collision is off centre')
    const mark=performance.now()
    const detailsView=${doorstep?'await details(group,query.ground,meshes,header,pics,query.walk)':'null'}
    const update=await vitusExterior(group,meshes,header,state,query)
    const lens=()=>Object.entries(meshes).filter(([k])=>k.startsWith('survey')).map(([k,r])=>r.geometry.drawRange.count).join()
    const selected=lens()
    query.setHiddenStatues([]);query.setOriginal(true);query.setOriginal(false)
    if(lens()!==selected)throw Error('Display index changed after switching sites')
    if(hits()!==before)throw Error('Survey height or feature id changed')
    window.stats=[performance.now()-mark,checks.map(([x,z])=>query.ground(x,z))]
    const local=group.children.at(-1)
    if(!local.children.length)throw Error('Missing exterior')
    local.traverse(item=>{
      const g=item.geometry
      if(!g)return
      if(Object.values(g.attributes).some(a=>a.array.some(v=>!Number.isFinite(v))))throw Error(item.name+' invalid')
      window.stats.push([item.name,g.index.count/3])
    })
    // Check the rendered nosing positions, not just two height functions.
    // Shoot three lines of sight across each tread, the wall behind the
    // top landing and the unchanged municipal id immediately inside it.
    const steps=local.getObjectByName('Vitus · tread')
    local.updateMatrixWorld(true)
    if(!steps)throw Error('Missing exterior staircase')
    const ray=new T.Raycaster()
    // Keep identification and the original fitted roof, including the
    // two entrances that cannot yet be surveyed from the other side.
    const palace=palaceOwner(header)
    const deck=maskRoyalRoof(meshes,palace)
    const planes=deck.filter(t=>t.plane)
    const caps=deck.filter(t=>t.name==='cap')
    if(planes.length!==80||caps.length!==47||maskRoyalRoof(meshes,palace)!==deck)throw Error('Unexpected palace roof '+planes.length)
    for(const {tri}of planes){
      const centre=[0,2].map(i=>tri.reduce((sum,t)=>sum+t[i],0)/3)
      if(query.lookup(...centre).id!=='70087')throw Error('Lost palace id at '+centre)
    }
    const granite=local.getObjectByName('Vitus · III. nádvoří · granite')
    let seam=0,probes=0
    const points=[[0,-.513],[5.63,-1.08],[6.73,-.311],[7.19,.015],[10.95,.015],[12.52,-.928],[faces[1].w,-.383]]
    const splay=u=>{
      const next=points.findIndex(([x])=>x>u)
      const [l,a]=points[next-1],[r,c]=points[next]
      return a+(u-l)*(c-a)/(r-l)
    }
    const sections=[u=>-1.032-.002*u,splay,()=>-1.041,()=>-.524,()=>-.535,()=>-.375,u=>-.877+.0102*u]
    const gaps=[]
    for(const [k,f]of faces.entries())for(let u=.17;u<f.w-.14;u+=.28){
      const [x,z]=f.plan(u,sections[k](u)+.074)
      ray.set(new T.Vector3(x,78,z),new T.Vector3(0,-1,0))
      const hit=ray.intersectObject(granite,false)[0]
      if(!hit){gaps.push([k,+u.toFixed(2)]);continue}
      seam=Math.max(seam,Math.abs(query.ground(x,z)-hit.point.y))
      probes++
    }
    if(gaps.length||seam>.001)throw Error('Palace granite '+JSON.stringify([probes,seam,gaps]))
    window.stats.push(['Palace',planes.length,caps.length,deck.length-planes.length-caps.length,probes,seam])
    const q=Math.hypot(9.45,22.5)
    const stepAt=(a,d)=>[-833.85+(9.45*(11.8559+a)-22.5*d)/q,-444.75+(22.5*(11.8559+a)+9.45*d)/q]
    let delta=0
    for(let i=0;i<12;i++)for(const angle of [-.11,0,.11]){
      const r=i===11?3.5987:6.8315-(i+.5)*.2865
      const [x,z]=stepAt(r*Math.sin(angle),r*Math.cos(angle)-3.3697)
      const h=vitusStep(x,z)
      if(h==null||vitusObstacle(x,z))throw Error('Inaccessible tread '+[i,x,z,h])
      ray.set(new T.Vector3(x,89,z),new T.Vector3(0,-1,0))
      const hit=ray.intersectObject(steps,false)[0]
      if(!hit)throw Error('Missing tread '+[i,x,z])
      delta=Math.max(delta,Math.abs(h-hit.point.y),Math.abs(h-(72.748+.1234*(i+1))))
    }
    if(delta>.004)throw Error('Staircase collision error '+delta)
    for(const u of [-3.1,-.5,0,.5,3.1])for(const d of [-.07,.095]){
      if(!vitusObstacle(...stepAt(u,d))||vitusStep(...stepAt(u,d))!==null)throw Error('Porous wall')
    }
    const foot=stepAt(0,3.58)
    if(vitusStep(...foot)!==null||vitusObstacle(...foot)||Math.abs(query.walk(...foot)-72.748)>.032)
      throw Error('Raised square beyond last tread')
    const behind=query.lookup(...stepAt(0,-.52))
    if(behind.id!=='71271'||behind.y<85)throw Error('Municipal building missing')
    window.stats.push(['36 tread hits, max delta',delta,'street',query.walk(...foot),'id',behind.id])
    // South tower and Golden Gate. Sample every tread at three lateral
    // positions, then check the bronze grille and the two original owners.
    const axis=Math.hypot(20.4,7.68)
    const chapelPlan=(x,z)=>[-832.24+(20.4*x+7.68*z)/axis,-467.56+(20.4*z-7.68*x)/axis]
    const southStone=local.getObjectByName('Vitus · courtTread')
    const grating=local.getObjectByName('Vitus · bronzeGrille')
    let gateDelta=0,gateSamples=0
    for(const [n,outer,tread,positions,front] of [
      [5,34.177,.363,[48.31,52.43,56.48],32.01],[4,33.51,.559,[36.66,39.28,41.79],28.563]]){
      for(const u of positions){
        const start=chapelPlan(u,outer+.05)
        let last=query.walk(...start)
        if(vitusStep(...start)!=null||vitusObstacle(...start))throw Error('Inaccessible stair foot')
        for(let j=0;j<n;j++){
          const [x,z]=chapelPlan(u,outer-(j+.5)*tread)
          const y=vitusStep(x,z,query.walk)
          if(y==null||vitusObstacle(x,z))throw Error('Inaccessible south step '+[u,j,x,z])
          if(y-last>.21||y<=last)throw Error('Incorrect rise '+[u,j,y-last])
          last=y
          ray.set(new T.Vector3(x,77,z),new T.Vector3(0,-1,0))
          const hit=ray.intersectObject(southStone,false)[0]
          if(!hit)throw Error('Missing stair '+[u,j])
          gateDelta=Math.max(gateDelta,Math.abs(hit.point.y-y))
          gateSamples++
        }
        const inside=chapelPlan(u,front-.11)
        if(vitusStep(...inside)!=null||!vitusObstacle(...inside))throw Error('Open south grille')
      }
    }
    if(gateDelta>.001||gateSamples!==27||!grating)throw Error('Golden Gate geometry '+gateDelta)
    for(const [x,z,id]of [[52.43,29.81,'70215'],[22.1,34.2,'71185']]){
      const old=query.lookup(...chapelPlan(x,z))
      if(old.id!==id)throw Error('Unexpected south owner '+old.id+' in '+id)
    }
    window.stats.push(['South stairs',gateSamples,gateDelta])
    // Compare with the same central approach used by the complete city.
    // The two flanking doors have separate three-step flights.
    const doorstep=(x,z)=>vitusStep(x,z,query.walk)??(detailsView?approach(x,z):null)
    const westHits=[]
    const measure=(obj,d,u,h)=>{
      const [x,z]=chapelPlan(-d,u)
      const y=doorstep(x,z)
      if(y==null||vitusObstacle(x,z))throw Error('Closed west step '+[x,z,d,u,y])
      ray.set(new T.Vector3(x,75.33,z),new T.Vector3(0,-1,0))
      const hit=ray.intersectObject(obj,false)[0]
      if(!hit)throw Error('No west step '+[d,u])
      westHits.push(Math.max(Math.abs(y-h),Math.abs(hit.point.y-h)))
    }
    for(const axis of [-10.843,10.704]){
      for(let i=0;i<3;i++)for(const off of [-.5,0,.5]){
        measure(southStone,5.755-(i+.5)*.398,axis+off,72.826+i*.145)
      }
      for(const [u,d]of [[0,3.89],[-1.23,4.39],[1.23,4.39]]){
        const [x,z]=chapelPlan(-d,axis+u)
        if(!vitusObstacle(x,z)||doorstep(x,z)!=null)throw Error('Open outer portal '+[d,axis+u])
      }
    }
    for(const u of [-14.608,-7.234,7.011,14.446]){
      const [x,z]=chapelPlan(-6.93,u)
      if(!vitusObstacle(x,z)||doorstep(x,z)!=null)throw Error('Walk through west buttress '+u)
    }
    for(const sign of [-1,1])for(const [u,d]of [[16.51,5.14],[18.55,4.84],[20.29,2.13]]){
      const [x,z]=chapelPlan(-d,sign*u)
      if(!vitusObstacle(x,z)||doorstep(x,z)!=null)throw Error('Open west return '+[u,d])
    }
    if(detailsView){
      const mainSteps=group.getObjectByName('Praha · details · landingStone')
      if(!mainSteps)throw Error('Missing central approach')
      for(const [d,y]of [[7.105,72.834],[6.675,73.006],[5.61,73.178],[4.58,73.336]])
        for(const u of [-1.2,-.076,1.04])measure(mainSteps,d,u,y)
      for(const [u,d]of [[0,4.29],[-1.2,3.88],[1.2,3.88],[2.47,4.38]]){
        const [x,z]=chapelPlan(-d,u)
        const owner=query.lookup(x,z)
        if(doorstep(x,z)!=null||owner.id!=='70215'||owner.y-query.walk(x,z)<=1.09)
          throw Error('Open bronze door '+[u,d,owner.id,owner.y])
      }
    }
    if(Math.max(...westHits)>.001)throw Error('West step mismatch '+Math.max(...westHits))
    window.stats.push(['West treads',westHits.length,Math.max(...westHits)])
    const point=(u,d)=>[-738.75-.4034354*u+.91500813*d,-467.7-.91500813*u-.4034354*d]
    const centre=point(6.181,-1.86)
    if(!vitusObstacle(...centre)||vitusStep(...centre,query.walk)!=null)throw Error('Pier is passable')
    const georgePlan=(u,d)=>[-663.90+.34772*u-.9376*d,-525+.9376*u+.34772*d]
    const doorHeights=[.94,3.08,8.76,13.08,15.43,19.68,22.81].map(u=>[-1,0,.55,1.12,1.81,2.51,4.81].map(d=>
      Number(query.walk(...georgePlan(u,d)).toFixed(3))))
    window.stats.push(['St George west',JSON.stringify(doorHeights)])
    const stairs=local.getObjectByName('Vitus · westDoors')
    if(!stairs)throw Error('Chapel stairs absent')
    let stepDelta=0
    const length=Math.hypot(8.25,22.25)
    for(let j=1;j<=5;j++)for(const r of [-.79,0,.79]){
      const u=19.673+r,d=.949+(5.5-j)*.288-.051*r
      const x=-663.9+(u*8.25-d*22.25)/length,z=-525+(u*22.25+d*8.25)/length
      const y=vitusStep(x,z,query.walk)
      if(y==null||vitusObstacle(x,z))throw Error('Chapel stair blocked '+[j,x,z,y])
      ray.set(new T.Vector3(x,75,z),new T.Vector3(0,-1,0))
      const hit=ray.intersectObject(stairs,false)[0]
      if(!hit)throw Error('Missing chapel stair '+[j,x,z])
      stepDelta=Math.max(stepDelta,Math.abs(y-hit.point.y),Math.abs(y-(71.106+j*.132)))
    }
    if(stepDelta>.004)throw Error('Chapel stair mismatch '+stepDelta)
    window.stats.push(['15 chapel steps, maximum',stepDelta])
    const arch=local.getObjectByName('Vitus · passage')
    if(!arch)throw Error('Missing skyway')
    const routes=[]
    for(const u of [2.58,7.326,8.17,8.67]){
      const hits=[]
      for(let i=0;i<=96;i++){
        const [x,z]=point(u,-8.85+i*.14)
        const ground=query.walk(x,z)
        const step=vitusStep(x,z,query.walk)
        const top=query.lookup(x,z)
        const h=step??(vitusObstacle(x,z)||top.y-ground>1.09?null:ground)
        if(h==null)throw Error('Blocked passage at '+[u,i,x,z,top.id])
        if(step!=null&&Math.abs(h-ground)>.001)throw Error('Floor jump under arch')
        hits.push(h)
      }
      const base=point(u,-2.22),y=query.walk(...base)
      const passage=query.lookup(...base)
      if(passage.id!=='70918'||passage.y<84.2||query.height(...base)<84.2)throw Error('Roof missing '+passage.id)
      const [a,b]=point(u,-8.85)
      ray.set(new T.Vector3(a,y+1.608,b),new T.Vector3(.91500813,0,-.4034354))
      ray.far=13.42
      const contact=ray.intersectObjects(group.children,true)
      if(contact.length)throw Error('Arch sightline obstructed at '+[u,contact[0].object.name,contact[0].distance])
      routes.push([u,hits.length,Math.min(...hits),Math.max(...hits),passage.y])
    }
    window.stats.push(['Both arches',JSON.stringify(routes)])
    const church=query.lookup(-645,-523)
    if(church.id!=='70151')throw Error('Wrong basilica id '+church.id)
    const ring=[]
    for(let k=-10;k<=10;k++){
      const theta=k*.113-Math.atan2(3.3,8.55)
      const plan=r=>[-620.674+Math.cos(theta)*r,-532.219+Math.sin(theta)*r]
      if(!vitusObstacle(...plan(4.429)))throw Error('Walk through apse')
      const [x,z]=plan(3.85)
      const h=basilicaClearance(x,z)
      ray.set(new T.Vector3(x,96,z),new T.Vector3(0,-1,0))
      ray.far=19
      const hit=ray.intersectObject(local.getObjectByName('Vitus · basilicaRoof'),false)[0]
      if(!hit||!h||Math.abs(hit.point.y-h)>.09)throw Error('Apse roof mismatch '+[k,h,hit?.point.y])
      ring.push(Math.abs(h-hit.point.y))
    }
    for(const [x,z,h]of [[-633.007,-538.03,112.02],[-625.55,-519.986,112.05],
      [-658.211,-517.652,95.81],[-652.758,-508.654,86.85]])
      if(basilicaClearance(x,z)<h)throw Error('Low clearance above basilica finial')
    window.stats.push(['Apse roof',ring.length,Math.max(...ring),church.id])
    const wall=[];let terraceError=0
    for(let i=0;i<=24;i++){
      const u=.184+i*.032
      const at=d=>[-614.68+u*8.26+d*.62995,-523.69-u*6.70+d*.77663]
      const [x,z]=at(-1.115)
      if(!vitusObstacle(...at(.033))||vitusObstacle(...at(.461)))throw Error('Retaining wall blocked road')
      if(vitusStep(...at(.461))!==null)throw Error('Stepped onto masonry')
      const h=vitusStep(x,z)
      if(h==null)continue
      ray.set(new T.Vector3(x,76,z),new T.Vector3(0,-1,0))
      const hit=ray.intersectObject(local.getObjectByName('Vitus · apsePaving'),false)[0]
      if(!hit)throw Error('Terrace surface missing')
      terraceError=Math.max(terraceError,Math.abs(h-hit.point.y))
      wall.push(h)
    }
    if(wall.length<17||terraceError>.001)throw Error('High terrace walk mismatch '+terraceError)
    console.log('Terrace '+[wall.length,terraceError,Math.min(...wall),Math.max(...wall)])
    window.stats.push(['Terrace',wall.length,terraceError])
    const assets=new Set(),maps=new Map()
    local.traverse(obj=>{
      if(!obj.geometry)return
      assets.add(obj.geometry)
      assets.add(obj.material)
      const map=obj.material.map
      if(!map||maps.has(map))return
      maps.set(map,0)
      map.addEventListener('dispose',()=>maps.set(map,maps.get(map)+1))
    })
    const camera=new T.PerspectiveCamera(50,1,.12,1400)
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    window.cleanup=()=>{
      for(const res of assets)res.dispose()
      for(const [map,count] of maps) {
        const owned=!Object.values(pics).includes(map)
        if(count!==Number(owned))throw Error(map.name+' released '+count+' times')
      }
      detailsView?.dispose()
      renderer.dispose()
      return maps.size
    }
    window.access=q=>{
      const valid=(x,z)=>{
        const h=query.walk(x,z)
        return doorstep(x,z)??(vitusObstacle(x,z)||query.lookup(x,z).y-h>1.09?null:h)
      }
      const [x,,z]=q.eye
      const h=valid(x,z)
      if(h==null)throw Error('Walking view outside pavement '+q.eye)
      const distances=[]
      for(let j=0;j<16;j++){
        const a=j*Math.PI/8
        let k=1
        while(k<=40&&valid(x+k*.1*Math.cos(a),z+k*.1*Math.sin(a))!=null)k++
        distances.push(k-1)
      }
      return {h,distances}
    }
    window.sample=pts=>{
      ray.far=260
      return pts.map(([x,y])=>{
        ray.setFromCamera(new T.Vector2(2*x/camera.view.width-1,1-2*y/camera.view.height),camera)
        const hit=ray.intersectObjects(group.children,true)[0]
        if(!hit)return [x,y,null]
        const at=i=>[0,1,2].map(k=>Number(hit.object.geometry.attributes.position.array[3*i+k].toFixed(2)))
        return [x,y,hit.object.name,hit.point.toArray().map(k=>Number(k.toFixed(2))),
          ...[hit.face.a,hit.face.b,hit.face.c].map(at)]
      })
    }
    window.render=q=>{
      if(q.foot)q.eye[1]=(doorstep(q.eye[0],q.eye[2])??query.walk(q.eye[0],q.eye[2]))+1.63
      camera.clearViewOffset()
      camera.position.set(...q.eye)
      camera.up.set(...(q.up||[0,1,0]))
      camera.lookAt(...q.target)
      camera.aspect=q.w/q.h
      camera.fov=q.fov
      camera.setViewOffset(q.w,q.h,0,(q.shift||0)*q.h/2,q.w,q.h)
      camera.updateProjectionMatrix()
      state.night.value=q.night||0
      scene.background=new T.Color(q.night?0x16213e:0xb4c9da)
      scene.fog=new T.Fog(scene.background,122,560)
      sun.intensity=q.night?0:2.04
      sky.intensity=q.night?.19:1.87
      renderer.setSize(q.w,q.h)
      detailsView?.update(state.night.value)
      update(q.seconds||1)
      renderer.render(scene,camera)
      if(renderer.getContext().isContextLost())throw Error('Lost context')
      return renderer.domElement.toDataURL('image/jpeg',.96)
    }
  }
  run().catch(error=>window.failure=String(error)+' '+error.stack)
`
async function main(){
  const folder=path.resolve('vri/exterior')
  const views=JSON.parse(fs.readFileSync(path.join(__dirname,'vitusExterior.json'),'utf8'))
  Object.assign(views,JSON.parse(fs.readFileSync(path.join(__dirname,'vitusFountain.json'),'utf8')))
  for(const view of JSON.parse(fs.readFileSync(path.join(__dirname,'vitusFountainFilm.json'),'utf8')))
    views[view.key]={...view,w:view.size[0]*2,h:view.size[1]*2}
  Object.assign(views,JSON.parse(fs.readFileSync(path.join(__dirname,'vitusProvost.json'),'utf8')))
  Object.assign(views,JSON.parse(fs.readFileSync(path.join(__dirname,'vitusCastle.json'),'utf8')))
  Object.assign(views,JSON.parse(fs.readFileSync(path.join(__dirname,'vitusApse.json'),'utf8')))
  Object.assign(views,JSON.parse(fs.readFileSync(path.join(__dirname,'vitusSquare.json'),'utf8')))
  Object.assign(views,JSON.parse(fs.readFileSync(path.join(__dirname,'vitusPalace.json'),'utf8')))
  views.q114Walk={...views.q114.walk,w:960,h:680,foot:true}
  views.q114Night={...views.q114,night:1}
  views.q67Walk={...views.q67.walk,w:960,h:652,foot:true}
  views.q67Night={...views.q67,night:1}
  views.q105Night={...views.q105,night:1}
  const entrances=JSON.parse(fs.readFileSync(path.join(__dirname,'vitusPortal.json'),'utf8'))
  Object.assign(entrances,JSON.parse(fs.readFileSync(path.join(__dirname,'vitusBronze.json'),'utf8')))
  Object.assign(views,entrances)
  for(const [key,pose]of Object.entries(entrances)){
    views[key+'Walk']={...pose.walk,night:pose.night,w:960,h:664,foot:true}
    views[key+'Half']={...pose,w:pose.w/2,h:pose.h/2}
  }
  // Local cathedral axes. x toward choir, z toward the great south tower.
  const chapel=([x,y,z])=>[-832.24+(20.4*x+7.68*z)/Math.hypot(20.4,7.68),y,
    -467.56+(20.4*z-7.68*x)/Math.hypot(20.4,7.68)]
  const check=(eye,target,fov=66,w=980,h=705)=>({eye:chapel(eye),target:chapel(target),w,h,fov})
  Object.assign(views,{
    doorBronze:check([-11.25,74.33,-.28],[-3.86,76.21,-.07],54),
    doorCarving:check([-11.25,74.33,-.17],[-3.86,81.13,-.07],43),
    doorLeft:check([-13.6,74.41,-10.46],[-4.02,78.93,-10.78],72),
    doorRight:check([-13.21,74.24,11.69],[-4.01,78.72,10.67],73),
    doorFlank:check([-12.43,74.27,17.05],[-4.86,77.86,2.5],64),
    doorNorth:check([-11.2,74.26,-16.32],[-5.76,77.45,-1.37],66),
    towerWest:check([-23.6,74.31,.85],[-5.71,95.6,-.11],48),
    doorTop:check([-19.82,95.72,3.25],[-4.93,86.31,.07],64),
    tower:check([38.58,74.03,49.6],[37.12,81.22,27.73]),
    towerSide:check([18,74.4,47.1],[34.,81.12,29.1]),
    towerEast:check([52.8,73.87,47.4],[34.3,81.24,30.2]),
    gate:check([54.8,73.9,46.9],[52.4,79.7,32.8]),
    grille:check([25.3,74.1,42.3],[24.6,74.32,29.1],48),
    low:check([40.5,74.2,40.2],[39.4,74.26,28.8],47),
    lattice:check([57.93,74.22,40.32],[52.48,75.67,31.65],54),
    griddle:check([44.61,74.08,41.50],[50.12,75.77,32.2],55),
    arch:check([50.64,74.04,34.3],[50.26,77.19,32.33],68),
    booth:check([35.51,74.1,41.93],[30.32,73.84,36.55],52),
    landing:check([47.89,74.01,36.78],[48.24,75.77,30.42],62),
  })
  Object.assign(views,{
    doorstep:{eye:[-833.26,74.44,-431.77],target:[-829.1,75.65,-433.9],w:880,h:704,fov:72},
    niche:{eye:[-826.55,74.29,-415.42],target:[-824.46,79.58,-422.22],w:536,h:710,fov:32},
    spanEast:{eye:[-727.22,73.94,-477.96],target:[-742.83,76.91,-472.90],w:926,h:737,fov:53},
    convent:{eye:[-678.52,72.96,-529.22],target:[-664.63,77.91,-527.29],w:1020,h:767,fov:62},
    aisle:{eye:[-667.54,73.68,-516.22],target:[-657.14,75.27,-506.91],w:997,h:675,fov:64},
    chapelWest:{eye:[-664.01,72.97,-504.51],target:[-656.94,75.2,-505.97],w:718,h:938,fov:65},
    chapelProfile:{eye:[-664.18,76.09,-502.33],target:[-655.49,76.7,-507.98],w:920,h:734,fov:71},
    basilicaRoof:{eye:[-669.59,137.28,-512.46],target:[-642.84,81.8,-523.21],w:1034,h:827,fov:53},
    northTower:{eye:[-653.2,98.7,-535.28],target:[-630.28,98.14,-538],w:812,h:972,fov:64},
    southTower:{eye:[-631.61,88.5,-502.56],target:[-625.51,98.4,-519.9],w:812,h:972,fov:65},
    basilicaEast:{eye:[-592.47,104.63,-549.11],target:[-625.43,86.84,-524.74],w:829,h:813,fov:67},
    basilicaWest:{eye:[-678.6,72.79,-511.6],target:[-660.11,79.71,-516.74],w:1000,h:735,fov:65},
    spanWest:{eye:[-753.97,74,-463.81],target:[-742.81,76.26,-472],w:936,h:716,fov:67},
    southOpen:{eye:[-748.09,73.98,-466.4],target:[-734.63,73.81,-472.4],w:870,h:601,fov:63},
    northOpen:{eye:[-750.42,74,-471.64],target:[-738.11,73.82,-477.01],w:870,h:601,fov:65},
    insideSpan:{eye:[-742.31,73.98,-468.95],target:[-751.24,74.25,-465.21],w:850,h:654,fov:65},
    pWest:{eye:[-841.32,74.43,-428.3],target:[-829.34,78.36,-433.42],w:956,h:670,fov:72},
    pSouth:{eye:[-807.57,73.89,-410.38],target:[-814.38,79.23,-426.5],w:956,h:670,fov:53},
    pEast:{eye:[-798.24,77.58,-437.56],target:[-808.73,78.52,-438.58],w:920,h:679,fov:72},
    pTop:{eye:[-808.55,115.92,-421.14],target:[-819.32,86.15,-434.5],w:900,h:764,fov:60},
    above:{eye:[-810,186,-462],target:[-795,70,-430],w:980,h:810,fov:67},
    court:{eye:[-784.81,73.72,-415.61],target:[-795.16,74.4,-425.04],w:972,h:753,fov:51},
    george:{eye:[-795,73.94,-418.1],target:[-795.16,75.35,-425.04],w:891,h:797,fov:55},
    town:{eye:[-797,130,-457],target:[-826,138,-477],w:920,h:836,fov:41,night:1},
    spires:{eye:[-870,137,-440],target:[-832,140,-468],w:910,h:810,fov:38},
    nave:{eye:[-804,121,-461.3],target:[-813,117,-471],w:843,h:720,fov:48},
    paving:{eye:[-784.9,73.7,-412.7],target:[-784.81,72.1,-415.61],w:956,h:690,fov:50},
  })
  for(const [k,target,fov]of [
    ['c0',[-710.222,74.322,-491.693],38.3],
    ['c13',[-816.335,75.79,-391.678],51.4],
    ['w3',[-704.599,76.06,-499.58],43.1],
  ])views[k+'Walk']={eye:views[k].eye,target,fov,w:1012,h:620,foot:true}
  views.u6Night={...views.u6,night:1}
  views.u6Walk={...views.u6.walk,w:968,h:660,foot:true}
  views.q83Night={...views.q83,night:1}
  views.q83Walk={...views.q83.walk,w:992,h:674,foot:true}
  views.e18Walk={...views.e18.walk,w:1012,h:620,foot:true}
  views.e18Close={eye:[-608.89,70.27,-525.192],target:[-615.53,77.41,-527.672],w:1036,h:1036,fov:78.4}
  views.e18Far={eye:[-612.162,72.26,-528.218],target:[-615.831,77.598,-541.173],w:1036,h:681,fov:68}
  // Roof stacks, tiled vents and the courtyard passage in 70087.
  views.roofWest={"eye":[-809.35,138.72,-398.4],"target":[-862.93,90.53,-438.1],"fov":62.2,"w":1208,"h":909}
  views.roofHigh={"eye":[-804.35,183.21,-403.82],"target":[-803.81,72.54,-405.96],"fov":64.1,"w":1450,"h":1373}
  views.cross={"eye":[-849.37,74.22,-452.8],"target":[-858.4,76.1,-458.28],"fov":64.1,"w":1120,"h":820}
  views.westnave={"eye":[-830.01,79.4,-404.1],"target":[-852.43,82.33,-434.9],"fov":56.3,"w":1050,"h":762}
  views.pillar={"eye":[-827.76,74.1,-424.5],"target":[-817.1,79.89,-416.3],"fov":61.0,"w":796,"h":941}
  views.westturn={"eye":[-807.76,74.34,-394.5],"target":[-827.1,78.49,-385.3],"fov":58.0,"w":1066,"h":798}
  if(process.env.VITUS_POSES)Object.assign(views,JSON.parse(fs.readFileSync(process.env.VITUS_POSES,'utf8')))
  const ids=process.argv.length>2?process.argv.slice(2):Object.keys(views)
  fs.mkdirSync(folder,{recursive:true})
  const script=path.join(folder,'check.js'),html=path.join(folder,'index.html')
  let browser
  try{
    buildSync({stdin:{contents:app,resolveDir:__dirname},bundle:true,outfile:script,target:'es2022',
      loader:{'.bin':'binary','.webp':'dataurl'}})
    fs.writeFileSync(html,'<meta charset="utf-8"><script src="check.js" defer></script>')
    browser=await chromium.launch({channel:'chrome',headless:true})
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected request '+r.url())})
    await page.goto(pathToFileURL(html).href)
    await page.waitForFunction(()=>window.render||window.failure,null,{timeout:90000})
    if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
    console.log(JSON.stringify(await page.evaluate(()=>window.stats)))
    fs.writeFileSync(path.resolve('vri/street.json'),JSON.stringify(await page.evaluate(()=>window.street)))
    for(const id of ids){
      const pose=views[id]
      if(!pose)throw Error('Unknown view '+id)
      if(pose.foot)console.log(id,JSON.stringify(await page.evaluate(q=>window.access(q),pose)))
      const value=await page.evaluate(q=>window.render(q),pose)
      if(process.env.VITUS_SAMPLES){
        const samples=JSON.parse(process.env.VITUS_SAMPLES)[id]
        if(samples)for(const row of await page.evaluate(pts=>window.sample(pts),samples))
          console.log(id,JSON.stringify(row))
      }
      const pic=Buffer.from(value.split(',')[1],'base64')
      if(pic.length<13000||errors.length)throw Error(errors.join('\n')||'Incomplete frame '+id)
      if(id==='y31'){
        const other=await page.evaluate(q=>window.render({...q,seconds:1.364}),pose)
        if(value===other)throw Error('The stream and ripples did not advance')
        if(value!==await page.evaluate(q=>window.render(q),pose))throw Error('Non-repeatable frame')
      }
      fs.writeFileSync(path.join(folder,id+'.jpg'),pic)
      console.log(id,pic.length)
    }
    console.log(await page.evaluate(()=>window.cleanup()),"material maps checked")
  }finally{
    await browser?.close()
    for(const file of [script,html])fs.rmSync(file,{force:true})
  }
}
main().catch(error=>{console.error(error);process.exitCode=1})

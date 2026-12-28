// Reproduce street-edge comparisons in the full WebGL city without
// generating an offline release. A Playwright request route serves only
// the local, imported assets to this browser; no HTTP server is started.
const fs=require('node:fs'),path=require('node:path')
const {build}=require('esbuild')
const {chromium}=require('playwright-core')
const root=path.resolve(__dirname,'../../..')
const dest=path.resolve(process.argv[2]||'/tmp/ai-runs/home/europe/domes/study/edges')
const tag=process.argv[3]||'current'
if(!/^[a-z0-9_-]+$/i.test(tag))throw new Error('Supply a short filename prefix')
const eyes=[
  [[328,63,-472],[326,5.6,-507],63],[[456,59,-541],[468,5.6,-588],73],
  [[582,68,-458],[568,5.6,-412],68],[[580,89,-534],[651,5.6,-514],61],
  [[615,67,156],[571,9.46,161],63],[[677,64,105],[667,9.46,27],61],
  [[643,65,319],[640,9.46,376],64],[[785,83,222],[715,9.46,193],61],
  [[836,74,172],[860,9.46,140],70],[[906,62,266],[916,9.46,318],64],
  [[912,57,238],[969,9.46,248],70],[[430,219,-500],[430,5.6,-500],52,0,[0,0,-1]],
  [[783,213,219],[783,9.46,219],57,0,[0,0,-1]],[[649,210,211],[649,9.46,211],57,0,[0,0,-1]],
  [[328.86,7.23,-510],[324.31,5.54,-506.91],72],[[321,7.12,-488],[331,5.57,-496],71],
  [[465.11,7.23,-583],[467.99,5.59,-588.4],70],[[566.1,7.23,-414.91],[568.7,5.6,-410.3],69],
  [[645,7.23,-503],[653.87,5.59,-502],63],[[861,11.09,145],[869.14,9.46,133],67],
  [[939.1,11.09,311],[937.05,9.46,320.6],67],[[964.4,11.09,178.7],[974.72,9.44,182.58],60],
  [[974.3,11.04,232],[971.4,9.45,224.75],75],[[712,11.09,189.2],[719.45,9.44,183.9],65],
  [[577,11.09,262.47],[563,9.44,262.35],69],[[625,11.09,368],[624,9.42,381],64],
  [[328.86,7.23,-510],[324.31,5.54,-506.91],72,2],[[939.1,11.09,311],[937.05,9.46,320.6],67,2],
  [[712,11.09,189.2],[719.45,9.44,183.9],65,2],[[912,57,238],[969,9.46,248],70,2],
  [[328,63,-472],[326,5.6,-507],63,0,[0,1,0],true],[[328,63,-472],[326,5.6,-507],63],
  [[466,11.21,-587],[484,7.44,-599],62],[[471,34,-586],[486,8.91,-606],62],
  [[502,28,-619],[484,9.45,-607],61],[[454,8.69,-612],[486,7.08,-605],53],
  [[488,6.8,-592],[489,4.12,-600],73],[[490,41,-608],[490,0,-608],53,0,[0,0,-1]],
  [[471,34,-586],[486,8.91,-606],62,2],[[465.11,7.23,-583],[467.99,5.59,-588.4],70,0,[0,1,0],true],
  [[866.2,10.94,132],[874.01,9.44,144],72],[[884.71,11.09,136.48],[880.1,9.44,145],68],
  [[875,34,141],[875,9.46,141],63,0,[0,0,-1]],[[862,11.09,141],[867.8,9.46,137],65,2],
  [[457.8,9.2,-617.1],[478.6,7.2,-612.8],64],[[470.8,9.2,-607.2],[480.3,7.2,-595.9],64],
  [[477,69,-613],[477,7.2,-613],63,0,[0,0,-1]],[[471,34,-586],[486,8.91,-606],62,0,[0,1,0],true],
  [[769.7827,41.2398,67.0417],[814.9594,26.1799,156.2553],32.2144],
  [[835,11.09,159],[859.01,16.87,164],65],[[878,11.09,176.41],[864.45,11.09,163.95],70],
  [[473.1,9.42,-606.37],[489,10.7,-633],58],
  [[937,64,166],[988,25,183],69],[[997,73,223],[1000,19,201],74],
  [[948,30,256],[989,18,232],69],[[1013,59,278],[982,12,234],66],
  [[988.93,74,244.35],[988.93,38.44,244.35],52,0,[.71,0,-.704]],
  [[965,11.09,168.8],[974,14.22,163.55],68],[[961,11.09,234],[983,13,243],67],
  [[963.7,11.09,206.45],[994,17.06,204.1],70],[[968.14,11.09,177.06],[985.12,12.03,182.35],66],
  [[966.28,11.09,228.1],[985.64,11.32,218.45],67],[[958.5,11.09,241.5],[987.26,17.73,242.63],65],
  [[969.01,11.09,181.44],[992.11,15.53,184.91],69,2],
  [[912,57,238],[969,9.46,248],70,0,[0,1,0],true],
  [[988.93,56.45,244.35],[988.93,38.44,244.35],54,0,[.718,0,-.696]],
  [[974.51,44.1,234.13],[989.14,38.58,244.95],44],
  [[997.36,41.1,246.8],[989.77,39.1,245.41],61],
  [[985.05,57,210.21],[985.05,9.4,210.21],74,0,[0,0,-1]],
  [[567,37,-411],[567,5.6,-411],61,0,[0,0,-1]],
  [[958.56,11.09,231.3],[997.47,17.6,215.34],71,2],
  [[352,115,-379],[352,19,-379],53,0,[0,0,-1]],
  [[317,57,-386],[351.61,20,-372.4],66],
  [[318.86,7.6,-386],[351.61,19.1,-372.4],68],
  [[348.91,7.23,-415.1],[362,20.8,-403.6],69],
  [[384,48,-341],[352.61,20.6,-365.4],66],
  [[545,53,-415],[551.7,18,-397.2],60],
  [[549.1,7.23,-414.4],[553.72,16.21,-405.2],66],
  [[572.26,7.12,-403.4],[581.71,7.1,-378],65],
  [[575.15,7.11,-395.5],[566.12,9.19,-417.63],63],
  [[352,115,-379],[352,19,-379],53,0,[0,0,-1],true],
  [[543.93,63,-403.83],[555,5.6,-403],66,0,[0,1,0],true],
  [[349.26,64,-365.72],[349.26,33,-365.72],56,0,[.964,0,.266]],
  [[338.7,49,-434.2],[354.1,27,-397.31],61],
  [[368.41,7.23,-414.45],[360.18,22.72,-404.23],72],
  [[357.61,8.35,-315.16],[350.16,25.26,-344],71],
  [[354.23,68,-367.85],[350.38,20,-370.9],79],
  [[317.88,8.52,-350.56],[342.21,24.89,-372.12],68,2],
  [[383.76,27,-395.12],[361.55,23,-388.62],59],
  [[364.14,35,-317.95],[344.32,16.63,-338.46],73],
  [[330.48,14.56,-413.77],[323.81,7.33,-382.26],51],
  [[351.76,105,-369.69],[351.76,37.74,-369.69],48,0,[.9666,0,.2562]],
  [[363.4,54,-382.98],[360.82,34.54,-382.84],61,0,[.9666,0,.2562]],
  [[374.05,42,-387.18],[360.62,35.26,-381.48],59],
  [[364.78,56.21,-340.47],[350.9,34.7,-343.26],57],
  [[354,45.1,-366.6],[346.53,38.81,-369.12],58],
  [[383.24,7.23,-414.79],[385.98,15.6,-396.44],65],
  [[380.21,8.1,-371.25],[397.74,19.8,-362.43],79],
  [[384.77,9.15,-366.69],[376.38,15.69,-399.54],77],
  [[347.64,40.79,-380.61],[355.83,38.97,-367],65],
]
const js=`
import * as T from 'three'
import {city} from './web/europe/city.js'
city(document.querySelector('canvas'),()=>{},true).then(world=>{
  window.world=world
  window.ortho=(bbox,mode)=>{
    const {scene,renderer}=world
    const [l,t,r,b,k,altitude=202]=bbox,w=r-l,h=b-t
    const camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,500)
    camera.position.set((l+r)/2,altitude,(t+b)/2)
    camera.up.set(0,0,-1)
    camera.lookAt((l+r)/2,0,(t+b)/2)
    camera.updateMatrixWorld()
    const restore=[],fog=scene.fog
    world.setOriginal(mode==='raw')
    scene.traverse(o=>{
      if(!o.isMesh)return
      if(o.name==='Praha · terrain'||(mode==='joint'&&['rome','pietra'].includes(o.material?.name)))return
      if(o.visible){o.visible=false;restore.push(o)}
    })
    const old=renderer.shadowMap.enabled
    renderer.shadowMap.enabled=false
    scene.fog=null
    world.resize(k*w,k*h,1)
    renderer.clear()
    renderer.render(scene,camera)
    const url=renderer.domElement.toDataURL('image/png').split(',')[1]
    renderer.shadowMap.enabled=old
    scene.fog=fog
    for(const o of restore)o.visible=true
    world.setOriginal(false)
    return url
  }
})
`
async function run(){
  fs.mkdirSync(dest,{recursive:true})
  const images=[]
  const bundle=await build({stdin:{contents:js,resolveDir:root},bundle:true,format:'iife',
    minify:true,write:false,loader:{'.bin':'binary','.gz':'binary','.mp3':'binary'},
    plugins:[{name:'local-pictures',setup(job){
      // Recreate the old rectangular paving with today's buildings,
      // without replacing files in the working tree or the offline app.
      if(process.env.BASELINE==='1')job.onLoad({filter:/web\/europe\/city\.js$/},args=>{
        const code=fs.readFileSync(args.path,'utf8')
        const prior=code.replace('squares(prague.sites,sites,prague)','squares(prague.sites,sites)')
        if(prior===code)throw new Error('Check the current city entry before comparing')
        return {loader:'js',contents:prior}
      })
      job.onLoad({filter:/\.(webp|jpg)$/},args=>{
        images.push(args.path)
        return {loader:'js',contents:"export default '/im"+(images.length-1)+"'"}
      })
    }}]})
  const browser=await chromium.launch({headless:true,channel:'chrome'})
  const notes=[]
  try{
    const page=await browser.newPage({viewport:{width:1120,height:726}})
    page.on('console',q=>{if(q.type()==='error')notes.push(q.text().slice(0,2200))})
    page.on('pageerror',e=>notes.push(e.message))
    await page.route('**/*',async r=>{
      const url=new URL(r.request().url())
      const p=url.pathname
      if(url.host!=='ground.invalid')return r.abort()
      if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><canvas></canvas><script src=/js></script>'})
      if(p==='/js')return r.fulfill({contentType:'text/javascript',body:Buffer.from(bundle.outputFiles[0].contents)})
      if(/^\/im\d+$/.test(p))return r.fulfill({path:images[Number(p.slice(3))]})
      return r.fulfill({status:204})
    })
    await page.goto('http://ground.invalid/',{timeout:82000})
    await page.waitForFunction(()=>window.world!=null,null,{timeout:65000})
    const metrics=await page.evaluate(()=>{
      const w=window.world
      const levels=w.prague.sites.slice(1,4)
      const terrain=w.prague.group.getObjectByName('Praha · terrain')
      if(!terrain)throw new Error('Terrain not found')
      const heights=levels.map(([l,t,r,b,y])=>[[l,t,r,t,0,-1],[r,t,r,b,1,0],[l,b,r,b,0,1],[l,t,l,b,-1,0]].map(([x0,z0,x1,z1,dx,dz])=>{
        const n=Math.max(x1-x0,z1-z0)
        return Array.from({length:n+1},(_,j)=>{
          const x=x0+j*(x1-x0)/n,z=z0+j*(z1-z0)/n
          return [x,z,...[-1.5,-.2,.2,1.5,5.5,12].map(d=>[w.ground(x+dx*d,z+dz*d),w.land(x+dx*d,z+dz*d)])]
        })
      }))
      // An independent barycentric evaluation of the renderer's actual
      // triangle buffer: one vertex-weighted interior point in each
      // sloping triangle. Compare both Prague and the composite world.
      const grade={count:0,worst:0,lookup:0,below:0,walk:0,visible:0,curb:0}
      const base=w.prague.replacementStone.paving.base
      for(const key of ['pietra','rome']){
        const mesh=w.scene.getObjectByName('教堂广场 · 石面 / '+key)
        const {attributes:{position:points},index:ids}=mesh.geometry
        for(let j=0;j<ids.count;j+=3){
          const a=ids.getX(j),b=ids.getX(j+1),c=ids.getX(j+2)
          if(points.getY(a)===points.getY(b)&&points.getY(b)===points.getY(c))continue
          const at=axis=>points[axis](a)*.34+points[axis](b)*.21+points[axis](c)*.45
          const x=at('getX'),z=at('getZ'),y=at('getY')
          const e=Math.abs(base(x,z)-y),top=w.prague.ground(x,z)
          grade.worst=Math.max(grade.worst,e)
          if(top>y+.01)grade.curb++
          grade.below=Math.max(grade.below,Math.max(y,top)-w.surface(x,z))
          const info=w.prague.lookup(x,z)
          if(info.layer==='land'){
            grade.lookup=Math.max(grade.lookup,Math.abs(info.y-top))
            grade.visible++
          }
          if(w.land(x,z)!=null)grade.walk=Math.max(grade.walk,Math.abs(w.ground(x,z)-top))
          grade.count++
        }
      }
      // Independently sample the rendered grass, including sloping rows
      // beyond the old clipping line at z=140. Curbs may be higher.
      const beds=[]
      w.scene.traverse(mesh=>{
        if(!mesh.isMesh||!mesh.name.endsWith(' / prato'))return
        const {attributes:{position:p},index:ids}=mesh.geometry
        let count=0,north=0,walk=0,below=0
        for(let i=0;i<ids.count;i+=3){
          const a=ids.getX(i),b=ids.getX(i+1),c=ids.getX(i+2)
          const at=k=>p[k](a)*.19+p[k](b)*.33+p[k](c)*.48
          const x=at('getX')+mesh.parent.position.x,z=at('getZ')+mesh.parent.position.z
          const y=at('getY')+mesh.parent.position.y
          const land=w.land(x,z)
          if(land!=null)walk=Math.max(walk,y-land)
          below=Math.max(below,y-w.surface(x,z))
          count++
          if(z<140)north++
        }
        beds.push({count,north,walk,below})
      })
      const seams=[]
      for(const site of heights)for(const [i,edge]of site.entries()){
        const [dx,dz]=[[0,-1],[1,0],[0,1],[-1,0]][i]
        seams.push(Math.max(...edge.map(([x,z])=>{
          const y=t=>w.prague.ground(x+dx*t,z+dz*t)
          return Math.abs(y(.001)-y(-.001))
        })))
      }
      const pool=[[478,-610],[472,-616],[493,-608],[474,-597],[491,-630],[484,-601]]
      const terrainHeights=pool.map(([x,z])=>[x,z,base(x,z)])
      const crossings=[
        [[962.42,179.36],[971.78,181.96],[988.32,183.29]],
        [[986.35,218.89],[975.03,224.79],[968.23,228.47]],
        [[549.37,-425.69],[548.53,-412.38],[547.27,-411.3]],
        [[569.79,-410.67],[568.68,-415.85]]
      ].map(points=>{
        const samples=[]
        for(let i=1;i<points.length;i++){
          const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z
          const length=Math.hypot(dx,dz),n=Math.ceil(length/.32)
          for(let j=0;j<=n;j++)for(const shift of [-1.5,0,1.5]){
            const a=x+dx*j/n-dz*shift/length,b=z+dz*j/n+dx*shift/length
            samples.push(w.land(a,b))
          }
        }
        return samples
      })
      const at=([id,x,z,dx=0,dz=0],raw=false)=>{
        if(!raw){x+=dx;z+=dz}
        const hit=w.prague.lookup(x,z)
        return {id,x,z,found:hit.id,top:hit.y,surface:w.surface(x,z),walk:w.land(x,z)}
      }
      const probes=[['84772',1014.42,189.22],['86328',979.15,237.39],['85083',1003.58,213.83],
        ['86094',981.17,255.95],['86708',1000.23,261.5],['74591',353.28,-372.5,-2.9210881,11.0194031],
        ['74835',376.21,-401.42,-2.9210881,11.0194031],['86516',991.67,239.7]]
      const district=probes.map(p=>at(p))
      const retained={meshes:0,triangles:0,outside:0,positions:0,nonfinite:0,registered:0,rail:0,railMax:0}
      w.scene.traverse(o=>{
        if(!o.isMesh)return
        if(o.name==='17. listopadu · tramway'){
          const {attributes:{position:p},index:ids}=o.geometry
          for(let j=0;j<ids.count;j+=3){
            const v=axis=>.21*p[axis](ids.getX(j))+.53*p[axis](ids.getX(j+1))+.26*p[axis](ids.getX(j+2))
            const x=v('getX'),z=v('getZ')
            if(z< -411.9)continue
            const h=w.prague.replacementStone.paving.terrain(x,z)
            retained.railMax=Math.max(retained.railMax,Math.abs(v('getY')-h))
            retained.rail++
          }
          return
        }
        if(!['Praha · corner / ','Praha · exposed stone / ','Praha · 86516 / ',
             'Uměleckoprůmyslové museum / '].some(prefix=>o.name.startsWith(prefix)))return
        const {attributes:{position:p},index}=o.geometry
        const roof=o.geometry.attributes.museumUv
        if(roof)for(let j=0;j<roof.count;j+=3)if(roof.getX(j)>0)retained.registered++
        retained.meshes++
        retained.triangles+=(index?.count??p.count)/3
        for(const attr of Object.values(o.geometry.attributes))
          if(!attr.array.every(Number.isFinite))retained.nonfinite++
        for(let i=0;i<p.count;i++){
          const x=p.getX(i)+o.position.x,z=p.getZ(i)+o.position.z
          if(z>0?x<969.419:z< -411.67)retained.outside++
          retained.positions++
        }
      })
      const controls=heights.flat(2).concat(pool).map(([x,z])=>[x,z,w.ground(x,z)])
      w.setOriginal(true)
      const raw=controls.map(([x,z])=>w.prague.ground(x,z))
      const sourceDistrict=probes.map(p=>at(p,true))
      w.setOriginal(false)
      const reset=Math.max(...controls.map(([x,z,y])=>Math.abs(w.ground(x,z)-y)))
      for(const [i,p]of probes.entries()){
        const row=at(p)
        if(row.found!==district[i].found||row.top!==district[i].top)throw Error('IPR restoration did not survive mode change')
      }
      return {levels,heights,grade,beds,terrainHeights,seams,raw,reset,district,sourceDistrict,retained,crossings}
    })
    const file=name=>path.join(dest,tag+'-'+name)
    const samples=[]
    for(const [index,row]of eyes.entries()){
      if(process.env.EYES&&!process.env.EYES.split(',').includes(String(index)))continue
      const {img,...record}=await page.evaluate(([eye,target,fov,sky=0,up=[0,1,0],original=false])=>{
        const w=window.world,cam=w.camera
        w.setOriginal(original)
        cam.position.fromArray(eye);cam.up.fromArray(up);cam.lookAt(...target);cam.up.set(0,1,0)
        cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
        w.reset();w.render(.016,6.73,sky,true)
        const info=w.renderer.info.render
        return {calls:info.calls,triangles:info.triangles,landing:w.land(eye[0],eye[2]),
          img:w.renderer.domElement.toDataURL('image/jpeg',.972).split(',')[1]}
      },row)
      samples.push({index,...record})
      fs.writeFileSync(file(index+'.jpg'),Buffer.from(img,'base64'))
      if(notes.length)throw new Error(notes.join('\n'))
    }
    const rects=process.env.MICRO==='1'
      ?[[319,-512,333,-500,80,17],[644,-509,658,-497,80,17],[932,311,946,325,80,20]]
      :[[300,-610,676,-385,4],[550,4,992,400,4],[430,-660,544,-576,8]]
    for(const mode of (process.env.MAPS||'joint,substrate,raw').split(',')){
      if(mode==='off')break
      for(const [index,bbox]of rects.entries()){
        const raw=await page.evaluate(([box,kind])=>window.ortho(box,kind),[bbox,mode])
        fs.writeFileSync(file(mode+index+'.png'),Buffer.from(raw,'base64'))
      }
    }
    fs.writeFileSync(file('audit.json'),JSON.stringify({eyes,rects,samples,...metrics}))
    console.log(tag,'views',samples.length,'edges',metrics.heights.flat(2).length,
      'errors',notes.length,'max calls',Math.max(...samples.map(p=>p.calls)),
      'seam',Math.max(...metrics.seams),'triangles',metrics.grade,'reset',metrics.reset)
    if(notes.length)throw new Error(notes.join('\n'))
  }finally{
    if(notes.length)console.error(notes[0])
    await browser.close()
  }
}
run().catch(e=>{console.error(e.message);process.exitCode=1})

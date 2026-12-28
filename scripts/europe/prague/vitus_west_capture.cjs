// Additional offline views, independent of the host's inspection and pairs.
// Run under /tmp/ai-runs/home/europe/prague after vitus_west_match.py.
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {buildSync}=require('esbuild')
const {chromium}=require('playwright-core')
const app=`
  import * as T from 'three'
  import {interior} from '../../../web/europe/prague/vitus/index.js'
  async function run(){
    const room=await interior()
    const camera=new T.PerspectiveCamera(55,1,.04,160)
    const scene=new T.Scene()
    scene.background=new T.Color(0x151311)
    scene.add(room.group)
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    if(!room.group.userData.indirect)throw Error('Stale indirect.bin')
    const visible=()=>room.group.children.filter(x=>x.visible&&x.name.startsWith('Vitus · gren')).length
    const count=visible()
    if(!count)throw Error('Western instrument missing')
    window.render=q=>{
      room.setLegacyWest(!!q.legacy)
      if(visible()!==(q.legacy?0:count))throw Error('Wrong west organ state')
      camera.clearViewOffset()
      camera.position.set(...q.eye)
      camera.up.set(...(q.up||[0,1,0]))
      camera.lookAt(...q.target)
      camera.aspect=q.w/q.h
      camera.fov=q.fov
      camera.setViewOffset(q.w,q.h,(q.hShift||0)*q.w/2,(q.shift||0)*q.h/2,q.w,q.h)
      camera.updateProjectionMatrix()
      if(q.scale){
        camera.projectionMatrix.elements[5]*=q.scale
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      }
      renderer.setSize(q.w,q.h)
      room.update(0,q.night||0)
      renderer.render(scene,camera)
      if(renderer.getContext().isContextLost())throw Error('Lost context')
      return renderer.domElement.toDataURL('image/jpeg',.96)
    }
  }
  run().catch(error=>window.failure=String(error))
`
async function main(){
  const folder=path.resolve('vri/views')
  const views=JSON.parse(fs.readFileSync('vri/west.json','utf8')).views
  Object.assign(views,{
    southArms:{eye:[59.53,1.68,5.92],target:[62.53,5.89,14.7],w:840,h:898,fov:65},
    corner:{eye:[54.12,1.66,8.25],target:[58.65,5.94,13.75],w:910,h:840,fov:68},
    close:{eye:[54.59,1.67,21.46],target:[58.78,4.34,14.43],w:1024,h:768,fov:53},
    northWest:{eye:[54.62,1.74,-1.27],target:[49.72,7.24,-6.13],w:768,h:904,fov:46},
    doors:{eye:[13.56,1.65,1.28],target:[.21,4.32,-.02],w:990,h:722,fov:54},
    lobby:{eye:[2.43,1.78,2.86],target:[7.1,8.45,-3.25],w:990,h:722,fov:63},
    rose:{eye:[20.45,1.65,-1.51],target:[.05,23.8,0],w:910,h:924,fov:39,legacy:true},
    facade:{eye:[22.16,1.64,1.07],target:[7.44,16.84,-.23],w:1070,h:921,fov:37},
    relief:{eye:[17.42,1.61,-3.3],target:[7.44,9.47,.85],w:1104,h:822,fov:32},
  })
  if(fs.existsSync('vri/north.json'))Object.assign(views,JSON.parse(fs.readFileSync('vri/north.json','utf8')).views)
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
    for(const id of ids){
      const pose=views[id]
      if(!pose)throw Error('Unknown view '+id)
      const value=await page.evaluate(q=>window.render(q),pose)
      const pic=Buffer.from(value.split(',')[1],'base64')
      if(pic.length<13000||errors.length)throw Error(errors.join('\n')||'Incomplete frame '+id)
      fs.writeFileSync(path.join(folder,id+'.jpg'),pic)
      console.log(id,pic.length)
    }
  }finally{
    await browser?.close()
    for(const file of [script,html])fs.rmSync(file,{force:true})
  }
}
main().catch(error=>{console.error(error);process.exitCode=1})

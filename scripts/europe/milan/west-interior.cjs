// Unmodified nave presets. No target shift, reference overlay or page zoom.
// Store the captures outside the repository, then run west-interior.py.
const fs=require('node:fs'), path=require('node:path')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const esbuild=require('esbuild')
const root=path.resolve(__dirname,'../../..'), dest=process.argv[2]
assert.ok(dest,'Usage: node scripts/europe/milan/west-interior.cjs <temporary-directory>')
const baseline=process.argv.includes('--piers-before')
const piers=baseline||process.argv.includes('--piers')
// mn53 uses the unchanged solution from ../westfit.py. The preset named
// mn77 is a separate photograph, with the seasonal paintings in view.
const frames=piers?[
  ['mn53',{eye:[51.159,1.567,0],target:[1.668,20.267,0],fov:70.961},500,667],
  ['mn77',23,1160,882],['east',0,1032,764],['upper',9,1032,581],
  ['second',27,872,940],['third',28,872,940],['across',2,1032,764],
  ['cupola',4,1032,764],['altar',13,1032,764],['pipes',17,1032,764],
  ['glass',21,810,1080],['floor',1,1032,764]
]:[
  ['video',9,1920,1080],['sg23',21,1080,1440],['mn77',23,1440,1094],['south',25,975,1300]
]

async function render(){
  fs.mkdirSync(dest,{recursive:true})
  const result=await esbuild.build({
    // Isolate the lighting term in the temporary bundle only. Both runs
    // use the same current meshes, materials, projection and daylight.
    plugins:baseline?[{name:'unlit-piers',setup(build){
      build.onLoad({filter:/[/\\]inside[/\\]nave-light\.js$/},()=>({contents:'export function naveLight(){}'}))
    }}]:[],
    loader:{'.webp':'dataurl','.jpg':'dataurl','.gz':'binary','.bin':'binary'},
    bundle:true,write:false,format:'iife',target:'es2022',minify:true,
    stdin:{resolveDir:root,contents:`
      import * as T from 'three'
      import {interior} from './web/europe/inside/index.js'
      window.prepare=async function(){
        const shell=await interior()
        const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
        const scene=new T.Scene()
        scene.background=new T.Color(0x211e1d)
        scene.add(shell.group)
        scene.updateMatrixWorld()
        const byName=id=>{
          let result
          shell.group.traverse(o=>{if(o.name.endsWith(' / '+id))result=o.material})
          return result
        }
        const pane=byName('glassWest'),stone=byName('westScatter')
        if(pane.map!==stone.emissiveMap||pane.color!==stone.emissive||
          pane.side!==T.DoubleSide||stone.side!==T.DoubleSide||stone.transparent)
          throw Error('West glazing and its opaque reveal must share exposure and map')
        window.shoot=([key,index,w,h,night,hung,suffix])=>{
          shell.exhibition.visible=hung
          const {eye,target,up=[0,1,0],fov=64}=shell.views[index]||index
          const camera=new T.PerspectiveCamera(fov,w/h,.04,300)
          renderer.setSize(w,h)
          camera.position.fromArray(eye)
          camera.up.fromArray(up)
          camera.lookAt(...target)
          camera.updateMatrixWorld()
          shell.update(0,night,camera)
          shell.reflect(renderer,scene,camera,0,false,true)
          renderer.render(scene,camera)
          return {key,suffix,hung,night,gain:pane.color.g,eye,target,up,fov,frame:[w,h],triangles:renderer.info.render.triangles,
            calls:renderer.info.render.calls,image:renderer.domElement.toDataURL('image/jpeg',.99)}
        }
        return shell.views.map(({eye:[x,y,z]})=>shell.canWalk(x,z)&&Number.isFinite(shell.ground(x,z)))
      }`}
  })
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const page=await browser.newPage()
    const errors=[],cameras=[]
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    await page.addScriptTag({content:result.outputFiles[0].text})
    const walk=await page.evaluate(()=>window.prepare())
    assert(walk.length>=314&&walk.every(Boolean))
    console.log('Accessible presets',walk.length)
    const states=piers?[[0,true,''],[1,true,'-night']]:[[0,true,''],[0,false,'-clear'],[1,true,'-night'],[1,false,'-night-clear']]
    for(const view of frames)for(const state of states){
      const {image,...shot}=await page.evaluate(q=>window.shoot(q),[...view,...state])
      assert.deepEqual(errors,[])
      assert(shot.calls>0&&shot.triangles>0)
      assert(Math.abs(shot.gain-(shot.night?.275:1.11))<1e-6)
      fs.writeFileSync(path.join(dest,shot.key+shot.suffix+'.jpg'),Buffer.from(image.split(',')[1],'base64'))
      cameras.push(shot)
    }
    fs.writeFileSync(path.join(dest,'cameras.json'),JSON.stringify(cameras,null,2)+'\n')
    console.table(cameras.map(({key,suffix,triangles,calls})=>({key:key+suffix,triangles,calls})))
  }finally{await browser.close()}
}
render().catch(error=>{console.error(error);process.exitCode=1})

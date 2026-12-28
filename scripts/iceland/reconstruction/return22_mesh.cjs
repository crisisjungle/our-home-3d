// Build the actual curtain support in the installed game, substituting
// only the new depth chart. Export triangles as right-handed ENU metres.
const fs = require('node:fs')
const path = require('node:path')
const [root, out] = process.argv.slice(2)
const load = require('node:module').createRequire(path.join(root,'bundle.cjs'))
async function main() {
  const entry = `
    export {createGround} from './ground.js'
    export {riverbank} from './riparian.js'
    export {makeFalls} from './falls.js'
    export {basaltShelf} from './shelf.js'
    export {Scene} from 'three'
  `
  const compiled = await load('esbuild').build({
    stdin: {contents:entry,resolveDir:path.join(root,'web/iceland')},
    target:'node20',platform:'node',format:'cjs',bundle:true,write:false,
    plugins:[{name:'baked-sill',setup(builder) {
      builder.onResolve({filter:/^\.\/sill\.json$/},()=>({path:path.join(out,'sill.json')}))
    }}]
  })
  const box = {exports:{}}
  new Function('module','exports','require',compiled.outputFiles[0].text)(box,box.exports,load)
  const {createGround,Scene,riverbank,makeFalls,basaltShelf} = box.exports
  const terrain = createGround(), scene = new Scene()
  riverbank(scene,{},terrain)
  makeFalls(scene,{},terrain)
  basaltShelf(scene,{},terrain)
  scene.updateMatrixWorld()
  const store = (name,v)=>fs.writeFileSync(path.join(out,name+'.bin'),Buffer.from(v.buffer,v.byteOffset,v.byteLength))
  const shelf = scene.getObjectByName('下瀑 · 玄武岩断面')
  const rocks = scene.getObjectByName('河床 · 玄武岩、苔藓与卵石')
  for (const [name,object] of [['sill',shelf],['bank',rocks]]) {
    const mesh = object.geometry.clone().applyMatrix4(object.matrixWorld)
    const p=mesh.attributes.position, ids=mesh.index.array, triangles=[]
    if(name==='sill') {
      store('slab',p.array.map((v,i)=>i%3===0?-v:v)) // E, height, N for chart indexing
      store('chart',mesh.attributes.sampleAt.array)
    }
    for(let i=0;i<ids.length;i+=3){
      const k=ids[i],e=-p.getX(k),n=p.getZ(k)
      if(n<11.4 || n>29.8 || e<52 || e>72.1)continue
      for(let j=0;j<3;j++){
        const q=ids[i+j]
        triangles.push(-p.getX(q),p.getZ(q),p.getY(q))
      }
    }
    store(name,new Float32Array(triangles))
    mesh.dispose()
  }
}
main().catch(error=>{console.error(error);process.exitCode=1})

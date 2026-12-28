// Compile the same geometry used by the Prague runtime, without a GPU.
const {buildSync}=require('esbuild')
const path=require('node:path')
const T=require('three')
const root=path.resolve(__dirname,'../../../..')
function load(){
  const {outputFiles:[compiled]}=buildSync({
    stdin:{resolveDir:root,contents:`
      export {maskSvSouth,buildSouth} from './web/europe/prague/svSouth/index.js'
      export {buildCrest,cross,urns,railD,spindles,lip,crown,transoms as westTransoms} from './web/europe/westgate/crest.js'
      export {rails,vents,along} from './web/europe/prague/svSouth/attic.js'
      export {point,width} from './web/europe/prague/svSouth/stone.js'
      export {bounds,axes,plinth} from './web/europe/prague/svSouth/wall.js'
      export {reliefLighting} from './web/europe/prague/svSouth/light.js'
      export {faithPoint} from './web/europe/prague/svSouth/faith.js'
      export {decode,survey} from './web/europe/prague/survey.js'
      export {westBase,doorstep,landings,world,step,edge,y0,section,obstacle as westObstacle} from './web/europe/westgate/grade.js'
      export {mullions,transoms,grille,bands,lowArch,entrance,southRail,guardEnds} from './web/europe/prague/svSouth/entrance.js'
      export {kerb,toes,restoreFoot} from './web/europe/prague/svSouth/approach.js'
      export {curbLift} from './web/europe/prague/cupola/paving.js'
      export {cupola} from './web/europe/prague/cupola/index.js'
      export {fingerprint} from './web/europe/milan/fingerprint.js'
    `},
    target:'es2022',bundle:true,write:false,platform:'node',format:'cjs',
    external:['three'],loader:{'.webp':'empty','.bin':'binary'}
  })
  const mod={exports:{}}
  Function('module','exports','require',compiled.text)(mod,mod.exports,require)
  return mod.exports
}
function make(api){
  const materials={}
  for(const name of ['stone','photo']){
    materials[name]=new T.MeshBasicMaterial({side:T.DoubleSide})
    materials[name].name=name
  }
  return api.buildSouth(materials)
}
module.exports={root,load,make}

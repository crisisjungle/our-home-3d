// Probe the meshes and exact ground lattice used by the real application.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=process.env.DECK_ROOT||path.resolve(__dirname,'../../../..')
const out=process.argv[2]
assert(out&&fs.statSync(out).isDirectory())
const {buildSync}=require('node:module').createRequire(root+'/bundle.cjs')('esbuild')
const bundle=buildSync({stdin:{contents:`
  export {createGround} from './ground.js'
  export {batch} from '../outside-art.js'
  export {overlook} from './overlook.js'
  export {roads} from './settlement.js'
  export {footpath} from './footbridge.js'
  export {Scene} from 'three'`,resolveDir:root+'/web/iceland'},
  format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {createGround,batch,overlook,roads,footpath,Scene}=js.exports
const ground=createGround()
const dump=(name,v)=>fs.writeFileSync(path.join(out,name),Buffer.from(v.buffer,v.byteOffset,v.byteLength))
const g=[]
for(let j=0;j<=100;j++)for(let i=0;i<=120;i++)g.push(ground.elevation(-17+.5*i,-11-.5*j))
dump('hill.bin',new Float32Array(g))
const road=batch()
roads(road,ground,{drive(){}})
const scene=new Scene(),collisions=[]
const platform=overlook(scene,{},ground,(...args)=>collisions.push(args),{ambient(){}})
const [id,w,points]=require(root+'/web/iceland/map.json').roads.find(([id])=>id===372165159)
const trail=footpath(id,points,w)
fs.writeFileSync(path.join(out,'station.json'),JSON.stringify({collisions,trail}))
for(const [name,geo] of [['road',road.geometry()],['deck',platform.geometry]]){
  const {position:p,pattern:q}=geo.attributes
  const faces=[]
  for(let i=0;i<geo.index.count;i+=3){
    const k=geo.index.getX(i)
    const e=-p.getX(k),n=p.getZ(k)
    if(name==='road'&&(e< -14||e>39||n< -59||n> -14))continue
    for(let j=0;j<3;j++){
      const z=geo.index.getX(i+j)
      faces.push(-p.getX(z),p.getZ(z),p.getY(z),q.getX(z),q.getY(z),q.getZ(z))
    }
  }
  dump(name+'.bin',new Float32Array(faces))
  const styles={}
  for(let i=5;i<faces.length;i+=18)styles[faces[i].toFixed(3)]=(styles[faces[i].toFixed(3)]||0)+1
  console.log(name,styles)
}

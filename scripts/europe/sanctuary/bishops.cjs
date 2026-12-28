// Emit the two isolated, indexed meshes used for the held-out silhouettes.
const {buildSync}=require('esbuild'),path=require('node:path')
const assert=require('node:assert/strict'),T=require('three')
const root=path.resolve(__dirname,'../../../web/europe/inside')
const code=buildSync({stdin:{contents:`
  export {altarBishop} from './altar-bishops.js'
  export {workshop} from './stone.js'
  export {ciboriumX} from './ciborium.js'
`,resolveDir:root},bundle:true,loader:{'.bin':'binary'},target:'node18',
  platform:'node',format:'cjs',external:['three'],write:false}).outputFiles[0].text
const local={exports:{}}
new Function('module','exports','require',code)(local,local.exports,require)
const {workshop,altarBishop,ciboriumX}=local.exports
const mat=new T.MeshBasicMaterial({side:T.DoubleSide})
const rows=[]
for(const z of [-4.12,4.12]){
  const group=new T.Group(),k=workshop(new Proxy({},{get:()=>mat}),'bishop')
  altarBishop(k,ciboriumX,z)
  k.finish(group)
  const p=[],tri=[],foot=new T.Box3(),bounds=new T.Box3()
  for(const o of group.children){
    const g=o.geometry,offset=p.length/3
    for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite))
    const position=g.attributes.position
    for(let i=0;i<position.count;i++){
      const v=new T.Vector3().fromBufferAttribute(position,i)
      p.push(v.x,v.y,v.z)
      bounds.expandByPoint(v)
      if(Math.abs(v.y-3.787)<1e-5)foot.expandByPoint(v)
    }
    for(const index of g.index.array)tri.push(index+offset)
  }
  // The silver foot must fit the wooden pedestal at y = 3.71 + .077.
  const size=foot.getSize(new T.Vector3())
  assert(Math.abs(bounds.min.y-3.787)<1e-5&&Math.abs(bounds.max.y-5.985)<1e-5)
  assert(foot.getCenter(new T.Vector3()).distanceTo(new T.Vector3(ciboriumX,3.787,z))<1e-5)
  assert(size.x<.97&&size.z<.826&&Math.abs(size.z-60*2.198/(z<0?222:231))<1e-5)
  rows.push({p,tri})
}
console.log(JSON.stringify(rows))

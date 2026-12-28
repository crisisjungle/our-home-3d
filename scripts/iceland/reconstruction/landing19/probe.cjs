// Inspect the indexed runtime geometry before displacement by the GPU.
// The Python caller provides a temporary output directory.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const base=process.env.LANDING_ROOT||path.resolve(__dirname,'../../../..')
const out=process.argv[2]
assert(out&&fs.statSync(out).isDirectory())
const {buildSync}=require('node:module').createRequire(base+'/bundle.cjs')('esbuild')
const source=`
  export {createGround} from './ground.js'
  export {riverHeight,makeFalls} from './falls.js'
  export {batch} from '../outside-art.js'
  export {lowBridge} from './footbridge.js'
  export {bridgeSlopes,landingFloor} from './landing.js'
  export {Scene} from 'three'
  export {returnGrid} from './alcove.js'
  export {scatterGeometry} from './terrace.js'
  export {default as light} from './overlook-shade.json'`
const bundle=buildSync({stdin:{contents:source,resolveDir:base+'/web/iceland'},
  format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,riverHeight,makeFalls,Scene,batch,lowBridge,bridgeSlopes,landingFloor}=mod.exports
const ground=createGround(),g=[]
const dump=(name,v)=>fs.writeFileSync(path.join(out,name),Buffer.from(v.buffer,v.byteOffset,v.byteLength))
for(let j=0;j<=60;j++)for(let i=0;i<=72;i++)g.push(ground.elevation(-26+.5*i,10-.5*j))
dump('ground.bin',Float32Array.from(g))
const scene=new Scene(),flow=makeFalls(scene,{},ground)
bridgeSlopes(scene,{})
const find=part=>scene.children.find(mesh=>mesh.name.includes(part))
function record(m,name){
  const geom=m.geometry,P=geom.attributes.position,I=geom.index,tri=[]
  for(let i=0;i<(I?I.count:P.count);i+=3){
    const a=I?I.getX(i):i,x=-P.getX(a),z=P.getZ(a),y=P.getY(a)
    if(name!=='bridge'&&(x<=-18||x>=5||z<=-19||z>=10||y<=17))continue
    for(let j=0;j<3;j++){
      const k=I?I.getX(i+j):i+j
      tri.push(-P.getX(k),P.getZ(k),P.getY(k))
    }
  }
  dump(name+'.bin',Float32Array.from(tri))
}
record(find('河床'),'bed')
for(const stage of [0,1,2]){
  flow.setStage(stage)
  record(find('回流'),'W'+stage)
  record(find('两级'),'J'+stage)
}
const b=batch()
lowBridge(b,{ambient(){}},()=>{})
const bridge=b.geometry()
record({geometry:bridge},'bridge')
// Include the overlapping return for the old sprays along the near edge.
record({geometry:mod.exports.returnGrid(ground)},'return')
const raw=require('node:zlib').unzipSync(Buffer.from(mod.exports.light.seeds,'base64'))
const seeds=new Int16Array(raw.buffer,raw.byteOffset,raw.byteLength/2)
const {root,geometry}=mod.exports.scatterGeometry(seeds)
const shoots=[],p=geometry.attributes.position,style=geometry.attributes.style
for(let i=0;i<root.length;i++){
  const k=7*root[i],e=-seeds[k]*.001,n=seeds[k+2]*.001
  if(style.getX(i)!==2||style.getY(i)!==0)continue
  if(e<=2.35||e>=4.75||n>=-12.3||n<=-17.61||seeds[k+1]<=19300)continue
  shoots.push(-p.getX(i),p.getZ(i),p.getY(i),root[i])
}
dump('shoots.bin',Float32Array.from(shoots))
const land=find('旧桥'),P=land.geometry.attributes.position,S=land.geometry.attributes.soil,I=land.geometry.index
dump('land.bin',P.array)
dump('soil.attr',S.array)
dump('faces.bin',new Uint32Array(I.array))
let lowest=100,count=0
function clear(x,y,z){
  const margin=Math.max(ground.elevation(x,z),riverHeight(x,z))-y
  assert(Number.isFinite(margin)&&margin>=0,`missing clearance at ${x},${z}`)
  lowest=Math.min(lowest,margin)
  count++
}
for(let i=0;i<I.count;i+=3){
  const a=I.getX(i),b=I.getX(i+1),c=I.getX(i+2)
  assert.equal(S.getW(a),S.getW(b))
  assert.equal(S.getW(a),S.getW(c))
  for(let j=0;j<=3;j++)for(let k=0;k<=3-j;k++){
    const u=j/3,v=k/3
    const f=fn=>P[fn](a)*(1-u-v)+P[fn](b)*u+P[fn](c)*v
    clear(-f('getX'),f('getY'),f('getZ'))
  }
}
const positions=bridge.attributes.position
for(let i=0;i<positions.count;i++){
  const e=-positions.getX(i),n=positions.getZ(i)
  assert(landingFloor(e,n)>=positions.getY(i))
}
console.log('clearance probes',count,'lowest',lowest.toFixed(4),'bridge vertices',positions.count)

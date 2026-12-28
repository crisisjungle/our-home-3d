// From the repo root: node scripts/europe/prague/mala_light.cjs /tmp/ai-runs/home/europe/<date>/station 48
// No network or running application needed. The bare ground is queried
// at each texel, and the stone floor and each bay share one world frame.
const {buildSync}=require('esbuild')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const destination=path.resolve(__dirname,'../../../web/europe/prague/mala')
const base=path.resolve(process.argv[2]||'')
if(!process.argv[2]||!base.startsWith('/tmp/ai-runs/'))throw Error('Use a dated scratch directory under /tmp/ai-runs')
fs.mkdirSync(base,{recursive:true})
const script=`
 import {stationGeometry,maskMala} from './hall.js'
 import {decode,survey} from '../survey.js'
 import {fingerprint} from '../../milan/fingerprint.js'
 import data from '../data/city.bin'
 const {meshes,header}=decode(data)
 maskMala(meshes,header)
 const query=survey(meshes,header,[],{pavingMask:false})
 const fake=new Proxy({},{get(){return {}}})
 const {masonryGroup}=stationGeometry(header,query.walk,fake)
 export {masonryGroup,query,fingerprint}
`
const tmp=fs.mkdtempSync(path.join(base,'bake-'))
const write=(name,source)=>fs.writeFileSync(path.join(tmp,name),source)
const resolve=f=>path.join(tmp,f)
function main(){
  const loader=resolve('assembly.cjs')
  buildSync({stdin:{contents:script,resolveDir:destination},outfile:loader,
    platform:'node',target:'es2022',bundle:true,loader:{'.bin':'binary','.webp':'empty','.jpg':'empty'}})
  const {masonryGroup,query,fingerprint}=require(loader)
  // Include both doors north of the hotel and the shared No. 6/8 entrance.
  const n=1300,m=1776,x=-551,z=-310,step=.08
  const points=new Float32Array(n*m*3)
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const u=x+(i+.5)*step,w=z+(j+.5)*step,h=query.walk(u,w)
    if(!Number.isFinite(h))throw Error('Invalid street altitude')
    points.set([u,h,w],(j*n+i)*3)
  }
  const parts=masonryGroup.children
  const total=parts.reduce((t,o)=>t+o.geometry.attributes.position.count,0)
  const file=fs.openSync(resolve('geometry'),'w')
  const put=data=>fs.writeFileSync(file,data)
  put(new Uint32Array([parts.length,n,m,total,0]))
  const keys=[]
  let offset=0
  for(const mesh of parts){
    const g=mesh.geometry,p=g.attributes.position
    keys.push([mesh.name,fingerprint(g),offset,p.count])
    put(new Uint32Array([p.count,g.index.count]));put(p.array)
    put(g.attributes.normal.array);put(new Uint32Array(g.index.array))
    offset+=p.count
  }
  put(points);fs.closeSync(file)
  const exe=resolve('light')
  execFileSync('c++',['-O3','-ffast-math','-std=c++17',path.join(__dirname,'mala_light.cpp'),'-o',exe])
  execFileSync(exe,[resolve('geometry'),resolve('visibility'),process.argv[3]||'48'],{stdio:'inherit'})
  const b=fs.readFileSync(resolve('visibility'))
  if(b.length!==total+n*m)throw Error('Incomplete visibility')
  // Quantize only the scalar irradiance. No source colour, shadow
  // direction, camera-dependent mask or facade texture is baked in.
  const field=Buffer.alloc(m*n)
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const k=n*j+i,a=total+k
    const v=(i*j===0||i===n-1||j===m-1)?b[a]:(b[a]*5+b[a+n]+b[a-n]+b[a+1]+b[a-1])/9
    field[k]=Math.round(v/4)*4>255?255:Math.round(v/4)*4
  }
  const header=Buffer.from(JSON.stringify({keys,n,m,x,z,step,total}))
  const length=Buffer.alloc(4);length.writeUInt32LE(header.length)
  const output=zlib.deflateSync(Buffer.concat([length,header,b.subarray(0,total),field]),{level:9})
  fs.writeFileSync(path.join(destination,'sky.bin'),output)
  console.log('Light bytes',output.length)
}
try{main()}finally{fs.rmSync(tmp,{recursive:true,force:true})}

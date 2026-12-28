// Bake occlusion and window access from this room's actual panes.
// The shared C++ sampler and mesh fingerprint are also used for Týn.
const {buildSync}=require('esbuild')
const {execFileSync}=require('node:child_process')
const {deflateSync}=require('node:zlib')
const fs=require('node:fs'),path=require('node:path')
const tmp=process.env.SALVATOR_OUT||'/tmp/ai-runs/home/europe/domes/salvator/nave'
fs.mkdirSync(tmp,{recursive:true})
const scratch=fs.mkdtempSync(path.join(tmp,'bake-'))
const root=path.resolve(__dirname,'../../../..')
const step=process.argv.find(x=>/^\d+$/.test(x))||'96'
const sample=`
import * as T from 'three'
import {build} from './web/europe/salvator/interior/room.js'
import {fingerprint} from './web/europe/prague/vitus/occlusion.js'
export function geometry(){
 const materials={}
 for(const key of ['plaster','lime','wood','high','glass','acrylic']){
   const m=new T.MeshBasicMaterial()
   m.name=key
   materials[key]=m
 }
 const {group,emitters}=build(materials)
 const parts=group.children.map(({geometry,material})=>{
   const g=geometry.attributes
   const xyz=g.position.array,normal=g.normal.array
   for(let i=0;i<xyz.length;i+=3){
     const x=xyz[i],y=xyz[i+1],z=xyz[i+2]
     if(y<.025&&normal[i+1]<-.755||y>15.47&&normal[i+1]>.234||
         Math.abs(z)>10.63&&normal[i+2]*z>4.662){
       for(let j=i;j<i+3;j++)normal[j]*=-1
     }
   }
   return {xyz,normal,index:new Uint32Array(geometry.index.array),
     glass:material.name==='glass'||material.name==='acrylic'}
 })
 return {hash:fingerprint(group),parts,emitters}
}`
try{
 const file=p=>path.join(scratch,p)
 const loader=file('geometry.cjs'),exe=file('light')
 const input=file('triangles.bin'),output=file('result.bin')
 buildSync({stdin:{contents:sample,resolveDir:root},bundle:true,platform:'node',
    target:'es2022',outfile:loader,loader:{'.webp':'empty','.jpg':'empty','.bin':'empty'}})
 const {hash,parts,emitters}=require(loader).geometry()
 const data=fs.openSync(input,'w')
 try{
   const write=a=>fs.writeSync(data,a)
   write(new Uint32Array([hash,parts.length]))
   for(const {xyz,normal,index,glass}of parts){
     write(new Uint32Array([xyz.length/3,index.length,+glass,0,0]))
     write(xyz);write(normal);write(index)
   }
 }finally{fs.closeSync(data)}
 const body=fs.readFileSync(path.resolve(__dirname,'../../prague/light.cpp'),'utf8')
 const start=body.indexOf('void apertures(){')
 const end=body.indexOf('float exposure(',start)
 if(start<0||end<0||emitters.length<24)throw Error('Lighting export is inconsistent')
 const f=x=>Number(x).toFixed(5)+'f'
 const lights=emitters.map(([x,y,z,a,b,w])=>
   '  windows.push_back({{'+[x,y,z].map(f).join(',')+'},{'+[a,0,b].map(f).join(',')+'},'+f(w)+'});')
 const cxx=body.slice(0,start)+'void apertures(){\n'+lights.join('\n')+'\n}\n'+body.slice(end)
 fs.writeFileSync(file('light.cpp'),cxx)
 execFileSync('c++',['-O3','-ffast-math','-std=c++17','-I',path.resolve(__dirname,'../../prague'),file('light.cpp'),'-o',exe],{stdio:'inherit'})
 execFileSync(exe,[input,output,step],{stdio:'inherit'})
 const raw=fs.readFileSync(output)
 if(raw.readUInt32LE(0)!==hash||raw.readUInt32LE(4)!==raw.length-8)throw Error('Lighting hash mismatch')
 const stream=deflateSync(raw,{level:9})
 fs.writeFileSync(path.join(root,'web/europe/salvator/interior/indirect.bin'),stream)
 console.log({hash,apertures:emitters.length,bytes:stream.length})
}finally{
 fs.rmSync(scratch,{recursive:true,force:true})
}

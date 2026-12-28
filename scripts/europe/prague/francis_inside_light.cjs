// Generate the occlusion/access stream using the Prague interior baker.
// Keep the shared C++ implementation unchanged, substitute the measured
// locations of this church's openings in a disposable translation unit.
const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const {buildSync}=require('esbuild')

const base=path.resolve(__dirname,'../../../web/europe/prague/francis')
const tmp='/tmp/ai-runs/home/europe/prague/fri/hall'
const source=path.join(tmp,'francis-light.cpp')
const program=path.join(tmp,'francis-light')
const loader=path.join(tmp,'parts.cjs')
const input=path.join(tmp,'vertices.dat')
const output=path.join(tmp,'occlusion.dat')
const target=path.join(base,'inside/indirect.bin')

function apertures(){
  const d=Math.PI/180
  const ends=[23.2,70.5,110.5,156.5,205,246.2,291.2,335.5,383.2]
  const windows=[]
  for(let k=0;k<8;k++){
    const a=(ends[k]+ends[k+1])*.5*d,c=Math.cos(a),s=Math.sin(a)
    const bulge=1+.028*Math.sin(2*a)**2+.004*Math.cos(6*a)
    windows.push([[13.495+(7.315*bulge-.067)*c,22.632,-.034+(6.073*bulge-.067)*s],[-c,0,-s],8.71])
  }
  for(const t of [-1,1]){
    windows.push([[13.495,12.764,-.034+t*10.41],[0,0,-t],9.61])
    windows.push([[25.447,11.798,-.034+t*5.371],[0,0,-t],10.71])
    windows.push([[25.447,8.144,-.034+t*5.187],[0,0,-t],5.34])
  }
  windows.push([[2.189,12.679,-.034],[1,0,0],9.7])
  const vec=a=>'{'+a.map(n=>n.toFixed(6)+'f').join(',')+'}'
  const rows=windows.map(([p,n,w])=>'    windows.push_back({'+vec(p)+','+vec(n)+','+w+'f});')
  return 'void apertures(){\n'+rows.join('\n')+'\n}\n'
}

function bake(){
  fs.mkdirSync(tmp,{recursive:true})
  if(!fs.existsSync(target))fs.writeFileSync(target,'')
  try{
    buildSync({stdin:{resolveDir:base,contents:
      'export {structure} from "./interior.js"; export {fingerprint} from "../vitus/occlusion.js"'},
      bundle:true,platform:'node',outfile:loader,target:'es2022',loader:{'.webp':'empty','.bin':'binary'}})
    const {structure,fingerprint}=require(loader)
    const group=structure(new Proxy({},{get:(o,key)=>({name:key})}))
    const hash=fingerprint(group)
    const parts=group.children.map(m=>{
      const g=m.geometry,key=m.material.name
      return {key,xyz:g.attributes.position.array,normal:g.attributes.normal.array,
        index:new Uint32Array(g.index.array),glass:key==='flame',floor:key==='tiles',
        vault:key==='judgement'}
    })
    const dst=fs.openSync(input,'w')
    try{
      const write=a=>fs.writeSync(dst,a)
      write(new Uint32Array([hash,parts.length]))
      for(const {xyz,normal,index,glass,floor,vault} of parts){
        write(new Uint32Array([xyz.length/3,index.length,+glass,+floor,+vault]))
        write(xyz);write(normal);write(index)
      }
    }finally{fs.closeSync(dst)}
    const code=fs.readFileSync(path.join(__dirname,'light.cpp'),'utf8')
    const start=code.indexOf('void apertures(){'),end=code.indexOf('float exposure(')
    if(start<0||end<=start)throw Error('Shared light.cpp entry changed')
    // Textured arm vaults have viewer-facing UVs on both sides.
    // Read the brighter hemisphere where the winding is reversed.
    const solver=code.slice(0,start)+apertures()+code.slice(end)
      .replace('if(ao<.245f)','if(ao<.413f)')
      .replace('.8f*sample(v.point,v.normal*(-1))','.84f*sample(v.point,v.normal*(-1))')
    fs.writeFileSync(source,solver)
    execFileSync('c++',['-O3','-ffast-math','-std=c++17',source,'-o',program],{stdio:'inherit'})
    execFileSync(program,[input,output,process.argv[2]||'64'],{stdio:'inherit'})
    const bytes=fs.readFileSync(output)
    let pos=8
    for(const p of parts){
      const factor={tiles:.51,panels:.22,wood:.71,slivenec:.51,grey:.57,statues:.247,
        inscription:.08,judgement:.11,cornice:.09,wall:.55,cream:.46,plaster:.42}[p.key]??.58
      for(let j=0;j<p.xyz.length/3;j++,pos+=2){
        bytes[pos]=Math.max(1,Math.min(255,Math.round(128+(bytes[pos]-128)*factor)))
      }
    }
    if(bytes.length!==pos||bytes.readUInt32LE(0)!==hash)throw Error('Unmatched mesh')
    console.log(hash+' / '+bytes.length+' bytes')
    fs.writeFileSync(target,bytes)
  }finally{
    for(const p of [source,program,loader,input,output])fs.rmSync(p,{force:true})
  }
}
bake()

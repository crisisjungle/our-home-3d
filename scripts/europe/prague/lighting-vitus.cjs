const fs = require('node:fs')
const path = require('node:path')
const {buildSync} = require('esbuild')
const {execFileSync} = require('node:child_process')
function bake(){
  const nicholas=process.argv.includes('--nicholas')
  const room=nicholas?'nicholas':'vitus'
  const tmp='/tmp/ai-runs/home/europe/prague/'+(nicholas?'nicholas':'room')
  fs.mkdirSync(tmp,{recursive:true})
  const loader=path.resolve(tmp,'geometry.cjs'),exe=path.resolve(tmp,'illuminate')
  const input=path.join(tmp,'geometry.dat')
  const target=path.resolve(__dirname,'../../../web/europe/prague/'+room+'/data/indirect.bin')
  const out=target+'.tmp'
  try{
    buildSync({entryPoints:[path.resolve(__dirname,'lighting-'+room+'.js')],bundle:true,platform:'node',target:'es2022',outfile:loader,loader:{'.webp':'empty','.bin':'binary'}})
    const {parts,hash}=require(loader).geometry()
    const dst=fs.openSync(input,'w')
    const write=a=>fs.writeSync(dst,a)
    write(new Uint32Array([hash,parts.length]))
    for(const {xyz,normal,index,glass,floor,vault} of parts){
      write(new Uint32Array([xyz.length/3,index.length,+glass,+floor,+vault]))
      write(xyz)
      write(normal)
      write(index)
    }
    fs.closeSync(dst)
    execFileSync('c++',['-O3',...(nicholas?['-DNICHOLAS']:[]),'-ffast-math','-std=c++17',path.join(__dirname,'light.cpp'),'-o',exe],{stdio:'inherit'})
    execFileSync(exe,[input,out,process.argv.slice(2).find(x=>/^\d+$/.test(x))||'40'],{stdio:'inherit'})
    fs.renameSync(out,target)
  } finally{
    for(const f of [loader,exe,input,out])fs.rmSync(f,{force:true})
  }
}
bake()

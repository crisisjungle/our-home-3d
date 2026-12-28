// Node generates precisely the batches used in the browser. No renderer
// or live site is needed. Give the same sky solver an all-height volume.
const {buildSync}=require('esbuild')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const out=path.resolve(__dirname,'../../../../web/europe/prague/cupola')
const run=path.resolve(process.argv[2]||'')
if(!run.startsWith('/tmp/ai-runs/'))throw Error('Use an external dated /tmp/ai-runs folder')
fs.mkdirSync(run,{recursive:true})
const temp=fs.mkdtempSync(path.join(run,'daylight-'))
const tmp=f=>path.join(temp,f)
try{
  const column=process.argv[4]==='trinity'
  const palace=process.argv[4]==='precinct'
  const code=palace?`export {precinctParts as crownParts} from './precinct.js'
              export {fingerprint} from '../../milan/fingerprint.js'`:
            column?`export {columnParts as crownParts} from './trinity.js'
              export {fingerprint} from '../../milan/fingerprint.js'`:
            `export {crownParts} from './index.js'
              export {fingerprint} from '../../milan/fingerprint.js'`
  buildSync({stdin:{resolveDir:out,contents:code},bundle:true,platform:'node',target:'es2022',
    loader:{'.webp':'empty','.bin':'binary'},format:'cjs',outfile:tmp('parts.cjs')})
  const {crownParts,fingerprint}=require(tmp('parts.cjs')),parts=crownParts()
  const stream=fs.openSync(tmp('geo'),'w')
  const write=a=>fs.writeFileSync(stream,a)
  const n=parts.reduce((t,p)=>t+p.g.attributes.position.count,0)
  const meta={}
  write(new Uint32Array([parts.length,0,0,n,1]))
  let offset=0
  for(const {g,id,key} of parts){
    const a=g.attributes,count=a.position.count
    meta[id+'/'+key]=[fingerprint(g),offset,count]
    write(new Uint32Array([count,g.index.count]))
    write(a.position.array);write(a.normal.array);write(new Uint32Array(g.index.array))
    offset+=count
  }
  fs.closeSync(stream)
  execFileSync('c++',['-O3','-std=c++17','-ffast-math',path.join(__dirname,'../mala_light.cpp'),'-o',tmp('sky')])
  execFileSync(tmp('sky'),[tmp('geo'),tmp('light'),process.argv[3]||'128'],{stdio:'inherit'})
  const field=fs.readFileSync(tmp('light'))
  if(field.length!==n)throw Error('Bad visibility field')
  const header=Buffer.from(JSON.stringify({n,meta})),bytes=Buffer.alloc(4)
  bytes.writeUInt32LE(header.length)
  const packed=zlib.deflateSync(Buffer.concat([bytes,header,field]),{level:9})
  fs.writeFileSync(path.join(out,palace?'precinct.bin':column?'column.bin':'sky.bin'),packed)
  console.log('Sky visibility',packed.length,'bytes',n,'vertices')
}finally{fs.rmSync(temp,{recursive:true,force:true})}

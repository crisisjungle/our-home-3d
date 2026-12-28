// Bake visibility in the same metric coordinate system as cupola's field.
// Regenerate after changing *any* of the facade geometry or its indices.
const {execFileSync}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const {root,load,make}=require('./model.cjs')
const run=path.resolve(process.argv[2]||'')
if(!run.startsWith('/tmp/ai-runs/'))throw Error('Pass a dated /tmp/ai-runs/... folder')
fs.mkdirSync(run,{recursive:true})
const dir=fs.mkdtempSync(path.join(run,'wall-sky-'))
const tmp=f=>path.join(dir,f)
const destination=path.join(root,'web/europe/prague/svSouth/sky.bin')
try{
  const api=load(),group=make(api)
  const parts=group.children
  const n=parts.reduce((t,{geometry:g})=>t+g.attributes.position.count,0)
  const arrays=[new Uint32Array([parts.length,0,0,n,1])]
  const meta={}
  let offset=0
  for(const {material,geometry:g} of parts){
    const a=g.attributes,count=a.position.count
    meta[material.name]=[api.fingerprint(g),offset,count]
    arrays.push(new Uint32Array([count,g.index.count]),a.position.array,a.normal.array,new Uint32Array(g.index.array))
    offset+=count
  }
  fs.writeFileSync(tmp('geo'),Buffer.concat(arrays.map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))))
  execFileSync('c++',['-O3','-std=c++17','-ffast-math',path.join(__dirname,'../mala_light.cpp'),'-o',tmp('sky')])
  execFileSync(tmp('sky'),[tmp('geo'),tmp('field'),'144'],{stdio:'inherit'})
  const field=fs.readFileSync(tmp('field'))
  if(field.length!==n)throw Error('Incomplete sky field')
  const head=Buffer.from(JSON.stringify(meta)),len=Buffer.alloc(4)
  len.writeUInt32LE(head.length)
  const packed=zlib.deflateSync(Buffer.concat([len,head,field]),{level:9})
  fs.writeFileSync(destination,packed)
  console.log(JSON.stringify({packed:packed.length,meta}))
}finally{fs.rmSync(dir,{recursive:true,force:true})}
